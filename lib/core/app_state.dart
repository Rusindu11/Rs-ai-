import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

import 'app_strings.dart';
import 'models.dart';

/// Global app state: settings + rooms, persisted as JSON files in the
/// app documents directory (no external storage permissions needed).
class AppState extends ChangeNotifier {
  AppSettings settings = AppSettings();
  final List<ChatRoom> rooms = <ChatRoom>[];
  bool loaded = false;

  File? _roomsFile;
  File? _settingsFile;

  S get strings => S(settings.localeCode);

  Future<void> load() async {
    try {
      final dir = await getApplicationDocumentsDirectory();
      _roomsFile = File('${dir.path}${Platform.pathSeparator}ai_arena_rooms.json');
      _settingsFile = File('${dir.path}${Platform.pathSeparator}ai_arena_settings.json');
      if (await _roomsFile!.exists()) {
        final raw = await _roomsFile!.readAsString();
        final data = jsonDecode(raw) as List<dynamic>;
        rooms
          ..clear()
          ..addAll(data.map((e) => ChatRoom.fromJson(Map<String, dynamic>.from(e as Map<dynamic, dynamic>))));
      }
      if (await _settingsFile!.exists()) {
        final raw = await _settingsFile!.readAsString();
        settings = AppSettings.fromJson(Map<String, dynamic>.from(jsonDecode(raw) as Map<dynamic, dynamic>));
      }
    } catch (_) {
      // Corrupt or missing storage: start fresh instead of crashing.
    }
    loaded = true;
    notifyListeners();
  }

  Future<void> saveRooms() async {
    try {
      await _roomsFile?.writeAsString(jsonEncode(rooms.map((r) => r.toJson()).toList()));
    } catch (_) {}
  }

  Future<void> saveSettings() async {
    try {
      await _settingsFile?.writeAsString(jsonEncode(settings.toJson()));
    } catch (_) {}
  }

  // ---- Settings mutators ----
  void setLocale(String code) {
    settings.localeCode = code;
    notifyListeners();
    saveSettings();
  }

  void setThemeModeIndex(int i) {
    settings.themeModeIndex = i;
    notifyListeners();
    saveSettings();
  }

  void setDefaultModelId(String id) {
    settings.defaultModelId = id;
    notifyListeners();
    saveSettings();
  }

  void updateGeneration({
    int? contextSize,
    int? maxTokensPerReply,
    double? temperature,
    int? replyDelayMs,
    int? maxTurns,
  }) {
    if (contextSize != null) settings.contextSize = contextSize;
    if (maxTokensPerReply != null) settings.maxTokensPerReply = maxTokensPerReply;
    if (temperature != null) settings.temperature = temperature;
    if (replyDelayMs != null) settings.replyDelayMs = replyDelayMs;
    if (maxTurns != null) settings.maxTurns = maxTurns;
    notifyListeners();
    saveSettings();
  }

  void finishOnboarding() {
    settings.onboardingDone = true;
    notifyListeners();
    saveSettings();
  }

  void setTtsEnabled(bool on) {
    settings.ttsEnabled = on;
    notifyListeners();
    saveSettings();
  }

  void setSummarizeEnabled(bool on) {
    settings.summarizeEnabled = on;
    notifyListeners();
    saveSettings();
  }

  void markDownloaded(String catalogId) {
    if (!settings.downloadedModels.contains(catalogId)) {
      settings.downloadedModels.add(catalogId);
      notifyListeners();
      saveSettings();
    }
  }

  void removeDownloaded(String catalogId) {
    settings.downloadedModels.remove(catalogId);
    notifyListeners();
    saveSettings();
  }

  void addImportedModel(ImportedModel m) {
    settings.importedModels.add(m);
    notifyListeners();
    saveSettings();
  }

  void removeImportedModel(String id) {
    settings.importedModels.removeWhere((m) => m.id == id);
    if (settings.defaultModelId == 'imp:$id') {
      settings.defaultModelId = '';
    }
    notifyListeners();
    saveSettings();
  }

  // ---- Room ops ----
  ChatRoom createRoom(
    String title,
    List<AgentProfile> agents, {
    String mode = 'chat',
    bool moderatorEnabled = false,
  }) {
    final room = ChatRoom(
      id: 'room_${DateTime.now().millisecondsSinceEpoch}',
      title: title,
      agents: agents,
      messages: <ChatMessage>[],
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
      mode: mode,
      moderatorEnabled: moderatorEnabled,
    );
    rooms.insert(0, room);
    notifyListeners();
    saveRooms();
    return room;
  }

  void touchRoom(ChatRoom room) {
    room.updatedAtMs = DateTime.now().millisecondsSinceEpoch;
    saveRooms();
    notifyListeners();
  }

  void deleteRoom(String id) {
    rooms.removeWhere((r) => r.id == id);
    notifyListeners();
    saveRooms();
  }
}
