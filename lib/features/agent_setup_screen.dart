import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../core/app_state.dart';
import '../core/app_strings.dart';
import '../core/app_theme.dart';
import '../core/models.dart';
import '../core/persona_presets.dart';
import '../data/model_catalog.dart';
import 'chat_screen.dart';

class _AgentDraft {
  final TextEditingController name = TextEditingController();
  final TextEditingController prompt = TextEditingController();
  String personaKey;
  int colorIndex;

  _AgentDraft(this.personaKey, this.colorIndex, String suggestedName) {
    name.text = suggestedName;
    prompt.text = personaPrompt(personaKey);
  }

  AgentProfile toProfile() => AgentProfile(
        id: 'agent_${DateTime.now().millisecondsSinceEpoch}_${name.text.hashCode}',
        name: name.text.trim().isEmpty ? 'Agent' : name.text.trim(),
        colorValue: kAgentColors[colorIndex % kAgentColors.length],
        personaKey: personaKey,
        systemPrompt: prompt.text.trim().isEmpty ? personaPrompt(personaKey) : prompt.text.trim(),
      );
}

class AgentSetupScreen extends StatefulWidget {
  const AgentSetupScreen({super.key});

  @override
  State<AgentSetupScreen> createState() => _AgentSetupScreenState();
}

class _AgentSetupScreenState extends State<AgentSetupScreen> {
  final TextEditingController _topic = TextEditingController();
  final List<_AgentDraft> _drafts = [
    _AgentDraft('debater', 0, 'Nova'),
    _AgentDraft('comedian', 1, 'Pixel'),
  ];

  @override
  void dispose() {
    _topic.dispose();
    for (final d in _drafts) {
      d.name.dispose();
      d.prompt.dispose();
    }
    super.dispose();
  }

  void _setPersona(_AgentDraft d, String key) {
    setState(() {
      d.personaKey = key;
      d.prompt.text = personaPrompt(key);
    });
  }

  void _createRoom() {
    if (_drafts.length < 2) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t.needTwoAgents)));
      return;
    }
    final app = context.read<AppState>();
    final room = app.createRoom(
      _topic.text.trim().isEmpty ? t.appName : _topic.text.trim(),
      _drafts.map((d) => d.toProfile()).toList(),
    );
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(builder: (_) => ChatScreen(room: room)),
    );
  }

  S get t => context.read<AppState>().strings;

  @override
  Widget build(BuildContext context) {
    final t = context.watch<AppState>().strings;
    final modelOptions = <(String, String)>[
      ('', t.demoNoModel),
      for (final m in kModelCatalog)
        (
          m.id,
          context.watch<AppState>().settings.localeCode == 'si' ? m.nameSi : m.nameEn,
        ),
      for (final im in context.watch<AppState>().settings.importedModels) ('imp:${im.id}', im.name),
    ];
    final defaultId = context.watch<AppState>().settings.defaultModelId;

    return Scaffold(
      appBar: AppBar(title: Text(t.agentSetup)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(t.roomTopic, style: Theme.of(context).textTheme.titleSmall),
          const SizedBox(height: 8),
          TextField(
            controller: _topic,
            decoration: InputDecoration(hintText: t.roomTopicHint),
          ),
          const SizedBox(height: 16),
          Text(t.defaultModel, style: Theme.of(context).textTheme.titleSmall),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(
            value: defaultId,
            items: [
              for (final (id, label) in modelOptions)
                DropdownMenuItem(value: id, child: Text(label, overflow: TextOverflow.ellipsis)),
            ],
            onChanged: (v) {
              if (v != null) context.read<AppState>().setDefaultModelId(v);
            },
            decoration: const InputDecoration(),
          ),
          const SizedBox(height: 24),
          for (var i = 0; i < _drafts.length; i++) _agentCard(i),
          const SizedBox(height: 8),
          if (_drafts.length < 4)
            OutlinedButton.icon(
              onPressed: () => setState(() => _drafts.add(
                    _AgentDraft(
                      kPersonaPresets[_drafts.length % kPersonaPresets.length].key,
                      _drafts.length,
                      'Agent ${_drafts.length + 1}',
                    ),
                  )),
              icon: const Icon(Icons.person_add_alt),
              label: Text(t.addAgent),
            ),
          const SizedBox(height: 24),
          FilledButton.icon(
            onPressed: _createRoom,
            style: FilledButton.styleFrom(minimumSize: const Size(double.infinity, 52)),
            icon: const Icon(Icons.play_arrow),
            label: Text(t.createRoomStart),
          ),
        ],
      ),
    );
  }

  Widget _agentCard(int index) {
    final d = _drafts[index];
    final t = context.watch<AppState>().strings;
    final localeCode = context.watch<AppState>().settings.localeCode;
    final color = Color(kAgentColors[d.colorIndex % kAgentColors.length]);

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                CircleAvatar(backgroundColor: color, child: const Icon(Icons.smart_toy, color: Colors.white, size: 20)),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    '${t.agentName} ${index + 1}',
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                ),
                if (_drafts.length > 2)
                  IconButton(
                    tooltip: t.removeAgent,
                    icon: const Icon(Icons.delete_outline),
                    onPressed: () => setState(() => _drafts.removeAt(index)),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            TextField(
              controller: d.name,
              decoration: InputDecoration(hintText: t.agentName, prefixIcon: const Icon(Icons.abc)),
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              value: d.personaKey,
              decoration: InputDecoration(labelText: t.persona),
              items: [
                for (final p in kPersonaPresets)
                  DropdownMenuItem(
                    value: p.key,
                    child: Text(localeCode == 'si' ? p.nameSi : p.nameEn),
                  ),
                DropdownMenuItem(value: 'custom', child: Text(t.custom)),
              ],
              onChanged: (v) {
                if (v != null) _setPersona(d, v);
              },
            ),
            const SizedBox(height: 12),
            TextField(
              controller: d.prompt,
              maxLines: 3,
              decoration: InputDecoration(labelText: t.systemPrompt),
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 10,
              children: [
                for (var c = 0; c < kAgentColors.length; c++)
                  GestureDetector(
                    onTap: () => setState(() => d.colorIndex = c),
                    child: Container(
                      width: 26,
                      height: 26,
                      decoration: BoxDecoration(
                        color: Color(kAgentColors[c]),
                        shape: BoxShape.circle,
                        border: Border.all(
                          width: d.colorIndex == c ? 3 : 0,
                          color: Theme.of(context).colorScheme.onSurface,
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
