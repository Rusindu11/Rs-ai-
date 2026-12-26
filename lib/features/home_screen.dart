import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../core/app_state.dart';
import '../core/models.dart';
import '../data/model_catalog.dart';
import 'agent_setup_screen.dart';
import 'chat_screen.dart';
import 'model_manager_screen.dart';
import 'settings_screen.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    final t = app.strings;
    final modelName = resolveModelName(
      app.settings.defaultModelId,
      app.settings.importedModels,
      app.settings.localeCode,
    );
    final isDemo = app.settings.defaultModelId.isEmpty;

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(t.appName, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            Text(
              isDemo ? t.demoNoModel : '${t.defaultModel}: $modelName',
              style: TextStyle(
                fontSize: 12,
                color: isDemo ? Theme.of(context).colorScheme.tertiary : Theme.of(context).colorScheme.primary,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: t.modelManager,
            icon: const Icon(Icons.memory),
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const ModelManagerScreen()),
            ),
          ),
          IconButton(
            tooltip: t.settings,
            icon: const Icon(Icons.settings_outlined),
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const SettingsScreen()),
            ),
          ),
        ],
      ),
      body: app.rooms.isEmpty
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(32),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.chat_bubble_outline,
                        size: 72, color: Theme.of(context).colorScheme.primary.withValues(alpha: 0.4)),
                    const SizedBox(height: 16),
                    Text(t.noRoomsYet, style: Theme.of(context).textTheme.titleMedium),
                    const SizedBox(height: 8),
                    Text(
                      t.noRoomsHint,
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                ),
              ),
            )
          : ListView.builder(
              padding: const EdgeInsets.only(top: 8, bottom: 96),
              itemCount: app.rooms.length,
              itemBuilder: (context, i) {
                final room = app.rooms[i];
                return _RoomTile(room: room);
              },
            ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => const AgentSetupScreen()),
        ),
        icon: const Icon(Icons.add),
        label: Text(t.newRoom),
      ),
    );
  }
}

class _RoomTile extends StatelessWidget {
  final ChatRoom room;

  const _RoomTile({required this.room});

  @override
  Widget build(BuildContext context) {
    final t = context.watch<AppState>().strings;
    final last = room.messages.isEmpty ? null : room.messages.last;
    final preview = last == null
        ? t.emptyRoomHint
        : '${last.senderName}: ${last.text.isEmpty ? '…' : (last.text.length > 80 ? '${last.text.substring(0, 80)}…' : last.text)}';

    return Card(
      child: ListTile(
        leading: SizedBox(
          width: 44,
          height: 44,
          child: Stack(
            children: [
              for (var i = 0; i < room.agents.length && i < 2; i++)
                Positioned(
                  left: i * 14.0,
                  child: CircleAvatar(
                    radius: 14,
                    backgroundColor: Color(room.agents[i].colorValue),
                    child: Text(
                      room.agents[i].name.isNotEmpty ? room.agents[i].name[0].toUpperCase() : '?',
                      style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.bold),
                    ),
                  ),
                ),
            ],
          ),
        ),
        title: Text(room.title, maxLines: 1, overflow: TextOverflow.ellipsis),
        subtitle: Text(preview, maxLines: 2, overflow: TextOverflow.ellipsis),
        trailing: PopupMenuButton<String>(
          onSelected: (value) async {
            if (value == 'delete') {
              final ok = await showDialog<bool>(
                context: context,
                builder: (ctx) => AlertDialog(
                  title: Text(t.deleteRoom),
                  content: Text(t.deleteRoomConfirm),
                  actions: [
                    TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(t.cancel)),
                    TextButton(onPressed: () => Navigator.pop(ctx, true), child: Text(t.delete)),
                  ],
                ),
              );
              if (ok == true) {
                if (context.mounted) {
                  context.read<AppState>().deleteRoom(room.id);
                }
              }
            }
          },
          itemBuilder: (ctx) => [
            PopupMenuItem(value: 'delete', child: Text(t.deleteRoom)),
          ],
        ),
        onTap: () => Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => ChatScreen(room: room)),
        ),
      ),
    );
  }
}
