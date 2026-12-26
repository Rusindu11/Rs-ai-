import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:provider/provider.dart';

import '../core/app_state.dart';
import '../core/app_theme.dart';
import '../core/models.dart';
import '../data/llm_engine_service.dart';
import '../data/model_catalog.dart';

class ModelManagerScreen extends StatefulWidget {
  const ModelManagerScreen({super.key});

  @override
  State<ModelManagerScreen> createState() => _ModelManagerScreenState();
}

class _ModelManagerScreenState extends State<ModelManagerScreen> {
  final Set<String> _busy = <String>{};
  final Map<String, double> _progress = <String, double>{};

  void _snack(String msg, {bool error = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        backgroundColor: error ? Theme.of(context).colorScheme.error : null,
      ),
    );
  }

  Future<void> _download(CatalogModel m) async {
    final app = context.read<AppState>();
    final t = app.strings;
    setState(() {
      _busy.add(m.id);
      _progress[m.id] = 0.0;
    });
    try {
      await LlmEngineService.instance.loadModel(
        m.source,
        contextSize: app.settings.contextSize,
        onProgress: (f) {
          if (mounted) setState(() => _progress[m.id] = f ?? 0.0);
        },
      );
      await LlmEngineService.instance.unload();
      app.markDownloaded(m.id);
      app.setDefaultModelId(m.id);
      _snack(t.downloadDone);
    } catch (e) {
      _snack('${t.downloadFailed}: $e', error: true);
    } finally {
      if (mounted) setState(() => _busy.remove(m.id));
    }
  }

  Future<void> _delete(CatalogModel m) async {
    final app = context.read<AppState>();
    final t = app.strings;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(t.delete),
        content: Text(t.deleteModelConfirm),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(t.cancel)),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: Text(t.delete)),
        ],
      ),
    );
    if (ok != true) return;
    int freed = 0;
    try {
      final cache = await getTemporaryDirectory();
      final fileBase = m.source.split('/').last.toLowerCase();
      for (final e in cache.listSync(recursive: true, followLinks: false)) {
        if (e is File) {
          final name = e.path.split(Platform.pathSeparator).last.toLowerCase();
          if (fileBase.isNotEmpty && name.contains(fileBase)) {
            try {
              freed += e.lengthSync();
              await e.delete();
            } catch (_) {}
          }
        }
      }
    } catch (_) {}
    app.removeDownloaded(m.id);
    _snack(freed > 0 ? t.cacheCleared : t.cachedFilesNotFound);
  }

  Future<void> _import() async {
    final app = context.read<AppState>();
    final t = app.strings;
    try {
      final files = await FilePicker.pickFiles();
      final picked = files.isNotEmpty ? files.first : null;
      final path = picked?.path;
      if (path == null || path.isEmpty) {
        _snack(t.importFailed, error: true);
        return;
      }
      final pickedName = picked?.name ?? '';
      final name = pickedName.isNotEmpty
          ? pickedName
          : path.split(Platform.pathSeparator).last;
      final m = ImportedModel(
        id: 'm${DateTime.now().millisecondsSinceEpoch}',
        name: name,
        path: path,
      );
      app.addImportedModel(m);
      app.setDefaultModelId('imp:${m.id}');
    } catch (e) {
      _snack('${t.importFailed}: $e', error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    final t = app.strings;
    final downloaded = app.settings.downloadedModels;

    return Scaffold(
      appBar: AppBar(title: Text(t.modelManager)),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 24),
        children: [
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Text(t.importGgufHint, style: Theme.of(context).textTheme.bodySmall),
          ),
          for (final m in kModelCatalog) _catalogTile(m, downloaded.contains(m.id)),
          const Divider(height: 32),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(t.imported, style: Theme.of(context).textTheme.titleSmall),
                FilledButton.tonalIcon(
                  onPressed: _import,
                  icon: const Icon(Icons.upload_file, size: 18),
                  label: Text(t.importGguf, style: const TextStyle(fontSize: 13)),
                ),
              ],
            ),
          ),
          for (final im in app.settings.importedModels) _importedTile(im),
          const Divider(height: 32),
          ListTile(
            leading: const Icon(Icons.toys_outlined),
            title: Text(t.demoNoModel),
            trailing: app.settings.defaultModelId.isEmpty
                ? Chip(label: Text(t.inUse), visualDensity: VisualDensity.compact)
                : TextButton(
                    onPressed: () => app.setDefaultModelId(''),
                    child: Text(t.useThisModel),
                  ),
          ),
        ],
      ),
    );
  }

  Widget _catalogTile(CatalogModel m, bool isDownloaded) {
    final app = context.watch<AppState>();
    final t = app.strings;
    final isBusy = _busy.contains(m.id);
    final isDefault = app.settings.defaultModelId == m.id;
    final name = app.settings.localeCode == 'si' ? m.nameSi : m.nameEn;

    return Card(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    name,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                  ),
                ),
                if (m.recommended)
                  Padding(
                    padding: const EdgeInsets.only(left: 8),
                    child: Icon(Icons.thumb_up_alt, size: 16, color: kSeedColor),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 4,
              children: [
                _chip(m.sizeLabel),
                _chip('${t.contextSize}: ${m.ramLabel} RAM'),
                _chip(m.license),
                if (isDownloaded) _chip(t.downloaded, highlight: true),
                if (isDefault) _chip(t.inUse, highlight: true),
              ],
            ),
            if (isBusy) ...[
              const SizedBox(height: 12),
              Text('${t.downloading} ${((_progress[m.id] ?? 0) * 100).toStringAsFixed(1)}%'),
              const SizedBox(height: 6),
              LinearProgressIndicator(value: _progress[m.id]),
            ] else ...[
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  TextButton.icon(
                    onPressed: () => _delete(m),
                    icon: const Icon(Icons.delete_outline, size: 18),
                    label: Text(t.delete),
                  ),
                  const SizedBox(width: 8),
                  if (isDownloaded && !isDefault)
                    FilledButton.tonalIcon(
                      onPressed: () => context.read<AppState>().setDefaultModelId(m.id),
                      icon: const Icon(Icons.check_circle_outline, size: 18),
                      label: Text(t.useThisModel),
                    ),
                  if (!isDownloaded)
                    FilledButton.icon(
                      onPressed: () => _download(m),
                      icon: const Icon(Icons.download, size: 18),
                      label: Text(t.download),
                    ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _importedTile(ImportedModel m) {
    final app = context.watch<AppState>();
    final t = app.strings;
    final isDefault = app.settings.defaultModelId == 'imp:${m.id}';
    return ListTile(
      leading: const Icon(Icons.insert_drive_file_outlined),
      title: Text(m.name, maxLines: 1, overflow: TextOverflow.ellipsis),
      trailing: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (isDefault)
            Chip(label: Text(t.inUse), visualDensity: VisualDensity.compact)
          else
            TextButton(
              onPressed: () => app.setDefaultModelId('imp:${m.id}'),
              child: Text(t.useThisModel),
            ),
          IconButton(
            icon: const Icon(Icons.delete_outline),
            onPressed: () => app.removeImportedModel(m.id),
          ),
        ],
      ),
    );
  }

  Widget _chip(String label, {bool highlight = false}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: highlight
            ? kSeedColor.withValues(alpha: 0.15)
            : Theme.of(context).colorScheme.surfaceContainerHighest.withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 12,
          color: highlight ? kSeedColor : Theme.of(context).colorScheme.onSurfaceVariant,
        ),
      ),
    );
  }
}
