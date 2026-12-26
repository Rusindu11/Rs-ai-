import 'dart:convert';
import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';

import '../core/app_state.dart';
import '../core/app_theme.dart';
import '../core/models.dart';
import 'privacy_screen.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  void _snack(BuildContext context, String msg, {bool error = false}) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: Text(msg),
      backgroundColor: error ? Theme.of(context).colorScheme.error : null,
    ));
  }

  /// Writes every room (agents + transcript + memory) to a JSON file and
  /// hands it to the Android share sheet so the user can save it anywhere.
  Future<void> _backupChats(BuildContext context) async {
    final app = context.read<AppState>();
    try {
      final dir = await getTemporaryDirectory();
      final stamp = DateTime.now().millisecondsSinceEpoch;
      final file = File('${dir.path}${Platform.pathSeparator}ai_arena_backup_$stamp.json');
      await file.writeAsString(jsonEncode(app.rooms.map((r) => r.toJson()).toList()));
      await SharePlus.instance.share(
        ShareParams(files: [XFile(file.path)], title: 'AI Arena Chat backup'),
      );
      if (context.mounted) _snack(context, app.strings.backupDone);
    } catch (e) {
      if (context.mounted) _snack(context, '${app.strings.restoreFailed}: $e', error: true);
    }
  }

  /// Reads a previously exported JSON backup and merges rooms that are not
  /// already on the device (matched by room id).
  Future<void> _restoreChats(BuildContext context) async {
    final app = context.read<AppState>();
    try {
      final picked = await FilePicker.pickFiles();
      final path = picked.isNotEmpty ? picked.first.path : null;
      if (path == null || path.isEmpty) return;
      final raw = await File(path).readAsString();
      final data = jsonDecode(raw) as List<dynamic>;
      int added = 0;
      for (final e in data) {
        final room =
            ChatRoom.fromJson(Map<String, dynamic>.from(e as Map<dynamic, dynamic>));
        if (!app.rooms.any((r) => r.id == room.id)) {
          app.rooms.add(room);
          added++;
        }
      }
      await app.saveRooms();
      if (context.mounted) _snack(context, app.strings.restoreDone(added));
    } catch (_) {
      if (context.mounted) _snack(context, app.strings.restoreFailed, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    final t = app.strings;
    final s = app.settings;

    return Scaffold(
      appBar: AppBar(title: Text(t.settings)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(t.language, style: Theme.of(context).textTheme.titleSmall),
          const SizedBox(height: 8),
          SegmentedButton<String>(
            segments: [
              ButtonSegment(value: 'en', label: Text(t.english)),
              ButtonSegment(value: 'si', label: Text(t.sinhala)),
              ButtonSegment(value: 'ta', label: Text(t.tamil)),
            ],
            selected: {s.localeCode},
            onSelectionChanged: (sel) => app.setLocale(sel.first),
          ),
          const SizedBox(height: 24),
          Text(t.voice, style: Theme.of(context).textTheme.titleSmall),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: Row(
              children: [
                const Icon(Icons.volume_up, size: 18),
                const SizedBox(width: 8),
                Text(t.voiceOn, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
              ],
            ),
            subtitle: Text(t.ttsHint, style: const TextStyle(fontSize: 11)),
            value: s.ttsEnabled,
            onChanged: (v) => app.setTtsEnabled(v),
          ),
          const SizedBox(height: 16),
          Text(t.theme, style: Theme.of(context).textTheme.titleSmall),
          const SizedBox(height: 8),
          SegmentedButton<int>(
            segments: [
              ButtonSegment(value: 0, label: Text(t.themeSystem), icon: const Icon(Icons.brightness_auto, size: 16)),
              ButtonSegment(value: 1, label: Text(t.themeLight), icon: const Icon(Icons.light_mode, size: 16)),
              ButtonSegment(value: 2, label: Text(t.themeDark), icon: const Icon(Icons.dark_mode, size: 16)),
            ],
            selected: {s.themeModeIndex},
            onSelectionChanged: (sel) => app.setThemeModeIndex(sel.first),
          ),
          const SizedBox(height: 24),
          Text(t.memoryTitle, style: Theme.of(context).textTheme.titleSmall),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: Row(
              children: [
                const Icon(Icons.psychology, size: 18, color: kSeedColor),
                const SizedBox(width: 8),
                Text(t.memoryTitle,
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
              ],
            ),
            subtitle: Text(t.memoryHint, style: const TextStyle(fontSize: 11)),
            value: s.summarizeEnabled,
            onChanged: (v) => app.setSummarizeEnabled(v),
          ),
          const SizedBox(height: 16),
          Text(t.dataSection, style: Theme.of(context).textTheme.titleSmall),
          const SizedBox(height: 8),
          Card(
            margin: EdgeInsets.zero,
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.save_alt),
                  title: Text(t.backupChats, style: const TextStyle(fontSize: 14)),
                  onTap: () => _backupChats(context),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.restore),
                  title: Text(t.restoreChats, style: const TextStyle(fontSize: 14)),
                  onTap: () => _restoreChats(context),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          Text(t.generation, style: Theme.of(context).textTheme.titleSmall),
          const SizedBox(height: 4),
          _sliderTile(
            context,
            label: '${t.contextSize}: ${s.contextSize}',
            value: s.contextSize.toDouble(),
            min: 512,
            max: 8192,
            divisions: 15,
            onChanged: (v) => app.updateGeneration(contextSize: v.round()),
          ),
          _sliderTile(
            context,
            label: '${t.maxTokens}: ${s.maxTokensPerReply}',
            value: s.maxTokensPerReply.toDouble(),
            min: 64,
            max: 512,
            divisions: 14,
            onChanged: (v) => app.updateGeneration(maxTokensPerReply: v.round()),
          ),
          _sliderTile(
            context,
            label: '${t.temperature}: ${s.temperature.toStringAsFixed(2)}',
            value: s.temperature,
            min: 0.1,
            max: 1.5,
            divisions: 28,
            onChanged: (v) => app.updateGeneration(temperature: v),
          ),
          _sliderTile(
            context,
            label:
                '${t.replyDelay}: ${(s.replyDelayMs / 1000).toStringAsFixed(1)} ${t.seconds}',
            value: s.replyDelayMs.toDouble(),
            min: 0,
            max: 3000,
            divisions: 30,
            onChanged: (v) => app.updateGeneration(replyDelayMs: v.round()),
          ),
          _sliderTile(
            context,
            label: '${t.maxTurnsSetting}: ${s.maxTurns}',
            value: s.maxTurns.toDouble(),
            min: 10,
            max: 200,
            divisions: 19,
            onChanged: (v) => app.updateGeneration(maxTurns: v.round()),
          ),
          const SizedBox(height: 24),
          Card(
            margin: EdgeInsets.zero,
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.shield_outlined, color: kSeedColor),
                  title: Text(t.privacyPolicy, style: const TextStyle(fontSize: 14)),
                  subtitle: Text(t.privacySummary, style: const TextStyle(fontSize: 11)),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => PrivacyScreen(localeCode: s.localeCode),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.favorite, color: kSeedColor, size: 18),
                      const SizedBox(width: 8),
                      Text(t.about, style: const TextStyle(fontWeight: FontWeight.bold)),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(t.aboutText, style: Theme.of(context).textTheme.bodySmall),
                  const SizedBox(height: 8),
                  Text(
                    'v1.4.0 · Flutter + llama.cpp · MIT',
                    style: TextStyle(fontSize: 11, color: Theme.of(context).colorScheme.onSurfaceVariant),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _sliderTile(
    BuildContext context, {
    required String label,
    required double value,
    required double min,
    required double max,
    required int divisions,
    required ValueChanged<double> onChanged,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: Theme.of(context).textTheme.bodySmall),
        Slider(value: value, min: min, max: max, divisions: divisions, onChanged: onChanged),
      ],
    );
  }
}
