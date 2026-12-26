import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../core/app_state.dart';
import '../core/app_theme.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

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
                    'v1.0.0 · Flutter + llama.cpp · MIT',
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
