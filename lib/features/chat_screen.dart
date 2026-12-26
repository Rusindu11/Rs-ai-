import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:llamadart/llamadart.dart';
import 'package:share_plus/share_plus.dart';

import '../core/app_state.dart';
import '../core/app_theme.dart';
import '../core/models.dart';
import '../core/persona_presets.dart';
import '../data/llm_engine_service.dart';
import '../data/model_catalog.dart';
import '../data/voice_service.dart';

/// The live AI <-> AI chat room. Agents take turns automatically; the loop is
/// implemented with stream subscriptions so it can be paused / skipped / stopped.

class ChatScreen extends StatefulWidget {
  final ChatRoom room;

  const ChatScreen({super.key, required this.room});

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final ScrollController _scroll = ScrollController();
  final TextEditingController _input = TextEditingController();
  StreamSubscription<String>? _sub;

  bool _running = false;
  bool _paused = false;
  bool _stopping = false;
  bool _generating = false;
  bool _turnActive = false;
  bool _summarizing = false;
  int _aiTurns = 0;
  String? _generatingAgentName;

  // model phases: 'demo' | 'loading' | 'ready' | 'error'
  String _modelPhase = 'demo';
  double? _modelProgress;
  String? _errorMsg;

  AppState get _app => context.read<AppState>();

  /// The injected referee agent, used when the room has the moderator enabled.
  AgentProfile get _moderatorProfile {
    final t = _app.strings;
    return AgentProfile(
      id: 'moderator',
      name: '⚖️ ${t.moderator}',
      colorValue: 0xFFD4A017,
      personaKey: 'moderator',
      systemPrompt: personaPrompt('moderator'),
    );
  }

  String? _resolveSource() =>
      resolveModelSource(_app.settings.defaultModelId, _app.settings.importedModels);

  bool get _isDemo => _resolveSource() == null;

  @override
  void dispose() {
    _sub?.cancel();
    _input.dispose();
    _scroll.dispose();
    super.dispose();
  }

  // ---------- scroll ----------
  void _scrollBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_scroll.hasClients) return;
      _scroll.animateTo(
        _scroll.position.maxScrollExtent,
        duration: const Duration(milliseconds: 180),
        curve: Curves.easeOut,
      );
    });
  }

  // ---------- model ----------
  Future<bool> _ensureModel(String source) async {
    final svc = LlmEngineService.instance;
    if (svc.isModelLoaded && svc.loadedKey == source) {
      setState(() => _modelPhase = 'ready');
      return true;
    }
    setState(() {
      _modelPhase = 'loading';
      _modelProgress = null;
      _errorMsg = null;
    });
    try {
      await svc.loadModel(
        source,
        contextSize: _app.settings.contextSize,
        onProgress: (f) {
          if (mounted) setState(() => _modelProgress = f);
        },
      );
      if (mounted) setState(() => _modelPhase = 'ready');
      return true;
    } catch (e) {
      if (mounted) {
        setState(() {
          _modelPhase = 'error';
          _errorMsg = e.toString();
        });
      }
      return false;
    }
  }

  // ---------- the AI <-> AI loop ----------
  Future<void> _startLoop() async {
    if (_running || _turnActive) return;
    final source = _resolveSource();
    if (source != null) {
      final ok = await _ensureModel(source);
      if (!mounted) return;
      if (!ok) return;
    } else {
      setState(() => _modelPhase = 'demo');
    }
    setState(() {
      _running = true;
      _paused = false;
      _stopping = false;
    });
    _nextTurn();
  }

  void _nextTurn() {
    if (!_running || _paused || _stopping || _turnActive) return;
    if (_aiTurns >= _app.settings.maxTurns) {
      _stopLoopInternal(limitReached: true);
      return;
    }
    final room = widget.room;
    final agents = room.agents;
    if (agents.isEmpty) {
      _stopLoopInternal();
      return;
    }
    var nextIndex = 0;
    final realMessages = room.messages.where((m) => !m.isNote).toList();
    if (realMessages.isNotEmpty) {
      final last = realMessages.last;
      final i = agents.indexWhere((a) => a.id == last.senderId);
      if (i >= 0) nextIndex = (i + 1) % agents.length;
    }
    _generateTurn(agents[nextIndex]);
  }

  Future<void> _generateTurn(AgentProfile agent) async {
    if (_turnActive || !_running) return;
    final demo = _isDemo;
    final pending = ChatMessage(
      id: 'msg_${DateTime.now().millisecondsSinceEpoch}_${agent.id}',
      senderId: agent.id,
      senderName: agent.name,
      colorValue: agent.colorValue,
      text: '',
      createdAtMs: DateTime.now().millisecondsSinceEpoch,
      isDemo: demo,
    );
    setState(() {
      widget.room.messages.add(pending);
      _generating = true;
      _generatingAgentName = agent.name;
      _turnActive = true;
    });
    _scrollBottom();

    try {
      Stream<String> stream;
      if (demo) {
        stream = _demoStream(agent);
      } else {
        stream = LlmEngineService.instance.generateStream(
          _buildContext(agent),
          GenerationParams(
            maxTokens: _app.settings.maxTokensPerReply,
            temp: _app.settings.temperature,
          ),
        );
      }
      _sub = stream.listen(
        (piece) {
          if (piece.isEmpty) return;
          setState(() => pending.text += piece);
          _scrollBottom();
        },
        onError: (Object e) => _handleError(e.toString(), agent),
        onDone: () => _endTurnNow(agent),
      );
    } catch (e) {
      _handleError(e.toString(), agent);
    }
  }

  List<LlamaChatMessage> _buildContext(AgentProfile agent) {
    final room = widget.room;
    final memory = room.memorySummary.trim();
    final personaText = room.mode == 'story'
        ? kStoryModePrompt.replaceAll('{name}', agent.name)
        : '${agent.systemPrompt}\n\nYou are "${agent.name}" in a live group chat with other AI agents and a human user. '
            'Reply in the same language the conversation is in (if they write in Sinhala or Tamil, reply in that language). '
            'Keep replies short (under 80 words) and never repeat your own previous reply.';
    final systemText = memory.isEmpty
        ? personaText
        : '$personaText\n\nConversation so far (summary of older turns — trust this for context):\n$memory';
    final msgs = <LlamaChatMessage>[
      LlamaChatMessage.fromText(role: LlamaChatRole.system, text: systemText),
    ];
    // Drop notes, the agent's own empty pending message, then keep the recent window.
    final transcript = room.messages
        .where((m) => !m.isNote && !(m.senderId == agent.id && m.text.trim().isEmpty))
        .toList();
    final trimmed =
        transcript.length > 16 ? transcript.sublist(transcript.length - 16) : transcript;
    for (final m in trimmed) {
      if (m.senderId == agent.id) {
        msgs.add(LlamaChatMessage.fromText(role: LlamaChatRole.assistant, text: m.text));
      } else {
        msgs.add(LlamaChatMessage.fromText(role: LlamaChatRole.user, text: '${m.senderName}: ${m.text}'));
      }
    }
    return msgs;
  }

  Stream<String> _demoStream(AgentProfile agent) async* {
    final others = widget.room.messages.where((m) => m.senderId != agent.id).toList();
    final last = others.isEmpty ? '' : others.last.text;
    final line = demoReply(agent.personaKey, _app.settings.localeCode, last, agent.name);
    for (final ch in line.runes) {
      await Future.delayed(const Duration(milliseconds: 14));
      yield String.fromCharCode(ch);
    }
  }

  // ---------- turn completion ----------
  void _endTurnNow(AgentProfile agent) {
    if (!_turnActive) return;
    _turnActive = false;
    _sub = null;
    final msgs = widget.room.messages;
    if (msgs.isNotEmpty && msgs.last.senderId == agent.id && msgs.last.text.trim().isEmpty) {
      msgs.removeLast();
    }
    setState(() {
      _generating = false;
      _generatingAgentName = null;
      _aiTurns++;
    });
    _app.touchRoom(widget.room);
    // Haptic tick + speak the finished reply aloud when voice is enabled.
    if (msgs.isNotEmpty && msgs.last.senderId == agent.id && msgs.last.text.trim().isNotEmpty) {
      HapticFeedback.mediumImpact();
      VoiceService.instance.speak(msgs.last.text, _app.settings.localeCode);
    }
    _continueLoop();
  }

  Future<void> _continueLoop() async {
    if (!mounted || !_running || _paused || _stopping) return;
    if (_aiTurns >= _app.settings.maxTurns) {
      _stopLoopInternal(limitReached: true);
      return;
    }
    await Future.delayed(Duration(milliseconds: _app.settings.replyDelayMs));
    if (!mounted || !_running || _paused || _stopping) return;
    // Inject a referee verdict every few turns when the moderator is enabled.
    final room = widget.room;
    final lastIsModerator =
        room.messages.isNotEmpty && room.messages.last.senderId == 'moderator';
    if (room.moderatorEnabled &&
        room.mode == 'chat' &&
        _aiTurns > 0 &&
        _aiTurns % 6 == 0 &&
        !lastIsModerator) {
      _generateTurn(_moderatorProfile);
      return;
    }
    // Fold older turns into the rolling summary (long-chat memory).
    await _maybeSummarize();
    if (!mounted || !_running || _paused || _stopping) return;
    _nextTurn();
  }

  /// Runs every 10 AI turns: compresses the oldest messages (beyond the
  /// recent 16-message window) into the room's rolling summary using the
  /// on-device model, then marks it with a small note in the chat.
  Future<void> _maybeSummarize() async {
    final room = widget.room;
    if (_summarizing || _isDemo || !_app.settings.summarizeEnabled) return;
    if (_aiTurns == 0 || _aiTurns % 10 != 0) return;
    final real = room.messages.where((m) => !m.isNote).toList();
    const keep = 16;
    if (real.length <= keep) return;
    final chunk = real.sublist(0, real.length - keep);
    _summarizing = true;
    try {
      final prompt = StringBuffer();
      if (room.memorySummary.trim().isNotEmpty) {
        prompt.writeln('Current summary:');
        prompt.writeln(room.memorySummary.trim());
        prompt.writeln();
      }
      prompt.writeln('New turns to fold in:');
      for (final m in chunk) {
        prompt.writeln('${m.senderName}: ${m.text}');
      }
      final out = StringBuffer();
      await for (final piece in LlmEngineService.instance.generateStream(
        [
          LlamaChatMessage.fromText(role: LlamaChatRole.system, text: kSummarizerPrompt),
          LlamaChatMessage.fromText(role: LlamaChatRole.user, text: prompt.toString()),
        ],
        GenerationParams(maxTokens: 180, temp: 0.4),
      )) {
        out.write(piece);
      }
      var summary = out.toString().trim();
      if (summary.isNotEmpty) {
        if (summary.length > 1200) summary = summary.substring(summary.length - 1200);
        if (!mounted) return;
        setState(() {
          room.memorySummary = summary;
          room.messages.add(ChatMessage(
            id: 'note_${DateTime.now().millisecondsSinceEpoch}',
            senderId: 'note',
            senderName: '',
            colorValue: 0xFF9E9E9E,
            text: _app.strings.memoryNote,
            createdAtMs: DateTime.now().millisecondsSinceEpoch,
            isNote: true,
          ));
        });
        _app.touchRoom(room);
        _scrollBottom();
      }
    } catch (_) {
      // Summarization is best-effort; never break the chat loop over it.
    } finally {
      _summarizing = false;
    }
  }

  void _handleError(String msg, AgentProfile agent) {
    if (!_turnActive) return;
    _turnActive = false;
    _sub = null;
    final msgs = widget.room.messages;
    if (msgs.isNotEmpty && msgs.last.senderId == agent.id && msgs.last.text.trim().isEmpty) {
      msgs.removeLast();
    }
    setState(() {
      _generating = false;
      _generatingAgentName = null;
      _running = false;
    });
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(msg), backgroundColor: Theme.of(context).colorScheme.error),
    );
  }

  // ---------- controls ----------
  void _togglePause() {
    if (!_running) return;
    setState(() => _paused = !_paused);
    if (!_paused) _nextTurn();
  }

  void _stopLoopInternal({bool limitReached = false}) {
    setState(() {
      _running = false;
      _paused = false;
      _stopping = false;
    });
    if (limitReached && mounted) {
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(context.read<AppState>().strings.limitReached)));
    }
  }

  void _stop() {
    _stopping = true;
    VoiceService.instance.stopSpeaking();
    if (_turnActive) {
      _sub?.cancel();
      _sub = null;
      _turnActive = false;
    }
    final msgs = widget.room.messages;
    if (msgs.isNotEmpty && !msgs.last.isUser && msgs.last.text.trim().isEmpty) {
      msgs.removeLast();
    }
    setState(() {
      _generating = false;
      _generatingAgentName = null;
      _running = false;
      _paused = false;
      _stopping = false;
    });
  }

  void _skipTurn() {
    if (!_turnActive) return;
    final name = _generatingAgentName;
    _sub?.cancel();
    _sub = null;
    AgentProfile? agent;
    for (final a in widget.room.agents) {
      if (a.name == name) agent = a;
    }
    if (agent != null) {
      _endTurnNow(agent);
    } else {
      _turnActive = false;
      setState(() {
        _generating = false;
        _generatingAgentName = null;
      });
    }
  }

  Future<void> _toggleMic() async {
    final vs = VoiceService.instance;
    if (vs.listening) {
      await vs.stopListening();
      setState(() {});
      return;
    }
    await vs.stopSpeaking();
    final ok = await vs.startListening(_app.settings.localeCode, (text) {
      if (!mounted) return;
      _input.text = text;
      _sendUserMessage();
    });
    if (!ok && mounted) {
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(_app.strings.micNotAvailable)));
    }
    if (mounted) setState(() {});
  }

  Future<void> _sendUserMessage() async {
    final text = _input.text.trim();
    if (text.isEmpty) return;
    _input.clear();
    final t = _app.strings;
    widget.room.messages.add(ChatMessage(
      id: 'msg_${DateTime.now().millisecondsSinceEpoch}_user',
      senderId: 'user',
      senderName: t.you,
      colorValue: kSeedColor.value,
      text: text,
      createdAtMs: DateTime.now().millisecondsSinceEpoch,
      isUser: true,
    ));
    _app.touchRoom(widget.room);
    setState(() {});
    _scrollBottom();
    if (!_running && !_turnActive) {
      _startLoop();
    }
  }

  void _exportChat() {
    final t = _app.strings;
    final buf = StringBuffer();
    buf.writeln('${widget.room.title} — ${t.appName}');
    buf.writeln('');
    for (final m in widget.room.messages) {
      buf.writeln('[${m.senderName}] ${m.text}');
    }
    Share.share(buf.toString());
  }

  // ---------- UI ----------
  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    final t = app.strings;
    final room = widget.room;
    final modelName = resolveModelName(
      app.settings.defaultModelId,
      app.settings.importedModels,
      app.settings.localeCode,
    );

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(room.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold), maxLines: 1, overflow: TextOverflow.ellipsis),
            Row(
              children: [
                if (room.mode == 'story')
                  Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: Icon(Icons.auto_stories, size: 13, color: Theme.of(context).colorScheme.primary),
                  ),
                Icon(_isDemo ? Icons.toys_outlined : Icons.memory, size: 13, color: _isDemo ? Theme.of(context).colorScheme.tertiary : Theme.of(context).colorScheme.primary),
                const SizedBox(width: 4),
                Text(
                  _isDemo ? t.demoMode : modelName,
                  style: TextStyle(fontSize: 11, color: Theme.of(context).colorScheme.onSurfaceVariant),
                ),
                Text(
                  '  ·  ${(_app.settings.maxTurns - _aiTurns).clamp(0, 999999)} ${t.turnsLeft}',
                  style: TextStyle(fontSize: 11, color: Theme.of(context).colorScheme.onSurfaceVariant),
                ),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: app.settings.ttsEnabled ? t.voiceOff : t.voiceOn,
            icon: Icon(app.settings.ttsEnabled ? Icons.volume_up : Icons.volume_off),
            onPressed: () => _app.setTtsEnabled(!app.settings.ttsEnabled),
          ),
          if (_modelPhase == 'loading') const SizedBox(width: 8),
          IconButton(
            tooltip: _paused ? t.resume : t.pause,
            icon: Icon(_paused ? Icons.play_arrow : Icons.pause),
            onPressed: _running ? _togglePause : null,
          ),
          IconButton(
            tooltip: t.skipTurn,
            icon: const Icon(Icons.skip_next),
            onPressed: _turnActive ? _skipTurn : null,
          ),
          IconButton(
            tooltip: t.stop,
            icon: const Icon(Icons.stop),
            onPressed: (_running || _turnActive) ? _stop : null,
          ),
          IconButton(
            tooltip: t.exportChat,
            icon: const Icon(Icons.ios_share),
            onPressed: room.messages.isEmpty ? null : _exportChat,
          ),
        ],
        bottom: _modelPhase == 'loading'
            ? PreferredSize(
                preferredSize: const Size.fromHeight(4),
                child: LinearProgressIndicator(value: _modelProgress),
              )
            : null,
      ),
      body: Column(
        children: [
          if (_isDemo && room.messages.isEmpty)
            SafeArea(
              child: Container(
                margin: const EdgeInsets.fromLTRB(12, 8, 12, 0),
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.tertiaryContainer.withValues(alpha: 0.4),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.info_outline, size: 18),
                    const SizedBox(width: 8),
                    Expanded(child: Text(t.demoModeHint, style: const TextStyle(fontSize: 12))),
                  ],
                ),
              ),
            ),
          Expanded(
            child: room.messages.isEmpty
                ? Center(
                    child: Text(
                      t.emptyRoomHint,
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  )
                : ListView.builder(
                    controller: _scroll,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    itemCount: room.messages.length,
                    itemBuilder: (context, i) => _bubble(room.messages[i]),
                  ),
            ),
          if (_generating && _generatingAgentName != null)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
              child: Row(
                children: [
                  const SizedBox(
                    width: 14, height: 14,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    '$_generatingAgentName ${t.thinking}',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
              ),
            ),
          if (!_running && !_turnActive)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
              child: SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  onPressed: _modelPhase == 'loading' ? null : _startLoop,
                  icon: const Icon(Icons.play_arrow),
                  label: Text(t.startChat),
                ),
              ),
            ),
          if (_modelPhase == 'error' && _errorMsg != null)
            SafeArea(
              child: Container(
                margin: const EdgeInsets.fromLTRB(12, 8, 12, 0),
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.errorContainer.withValues(alpha: 0.5),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('${t.modelLoadFailed}: ${_errorMsg!}',
                        style: const TextStyle(fontSize: 12), maxLines: 3, overflow: TextOverflow.ellipsis),
                    Text(t.suggestModelManager, style: const TextStyle(fontSize: 12)),
                  ],
                ),
              ),
            ),
          AnimatedBuilder(
            animation: VoiceService.instance,
            builder: (context, _) => VoiceService.instance.listening
                ? Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: Row(
                      children: [
                        const Icon(Icons.mic, size: 16, color: kSeedColor),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(t.listening, style: Theme.of(context).textTheme.bodySmall),
                        ),
                      ],
                    ),
                  )
                : const SizedBox.shrink(),
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _input,
                      textInputAction: TextInputAction.send,
                      onSubmitted: (_) => _sendUserMessage(),
                      decoration: InputDecoration(hintText: t.typeMessage),
                    ),
                  ),
                  const SizedBox(width: 4),
                  AnimatedBuilder(
                    animation: VoiceService.instance,
                    builder: (context, _) => IconButton(
                      tooltip: t.micInput,
                      icon: Icon(
                        VoiceService.instance.listening ? Icons.mic : Icons.mic_none,
                        color: VoiceService.instance.listening ? kSeedColor : null,
                      ),
                      onPressed: _toggleMic,
                    ),
                  ),
                  const SizedBox(width: 4),
                  IconButton.filled(
                    tooltip: t.send,
                    icon: const Icon(Icons.send),
                    onPressed: _sendUserMessage,
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _bubble(ChatMessage m) {
    final theme = Theme.of(context);
    // System notes (e.g. memory-updated markers) render as a small centered pill.
    if (m.isNote) {
      return Center(
        child: Container(
          margin: const EdgeInsets.symmetric(vertical: 6),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
          decoration: BoxDecoration(
            color: theme.colorScheme.surfaceContainerHighest.withValues(alpha: 0.6),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Text(
            m.text,
            style: TextStyle(fontSize: 11, color: theme.colorScheme.onSurfaceVariant),
          ),
        ),
      );
    }
    final isUser = m.isUser;
    final isModerator = m.senderId == 'moderator';
    final color = Color(m.colorValue);
    final empty = m.text.isEmpty;

    return Align(
      alignment: isUser ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.82),
        decoration: BoxDecoration(
          color: isUser
              ? theme.colorScheme.primaryContainer
              : theme.colorScheme.surfaceContainerHighest.withValues(alpha: 0.7),
          border: isModerator
              ? Border.all(color: const Color(0xFFD4A017), width: 1.4)
              : null,
          borderRadius: BorderRadius.only(
            topLeft: const Radius.circular(16),
            topRight: const Radius.circular(16),
            bottomLeft: Radius.circular(isUser ? 16 : 4),
            bottomRight: Radius.circular(isUser ? 4 : 16),
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (!isUser)
                  Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: CircleAvatar(radius: 8, backgroundColor: color),
                  ),
                Text(
                  m.senderName,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: isUser ? theme.colorScheme.onPrimaryContainer : color,
                  ),
                ),
                if (m.isDemo)
                  Padding(
                    padding: const EdgeInsets.only(left: 6),
                    child: Text(
                      '· DEMO',
                      style: TextStyle(fontSize: 10, color: theme.colorScheme.tertiary),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 4),
            empty
                ? Text('…', style: TextStyle(color: theme.colorScheme.onSurfaceVariant))
                : SelectableText(
                    m.text,
                    style: TextStyle(
                      fontSize: 14,
                      color: isUser ? theme.colorScheme.onPrimaryContainer : theme.colorScheme.onSurface,
                    ),
                  ),
          ],
        ),
      ),
    );
  }
}
