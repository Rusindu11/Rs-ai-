/// Plain data models with JSON (de)serialization. Kept dependency-free.

class ImportedModel {
  final String id;
  final String name;
  final String path;

  const ImportedModel({
    required this.id,
    required this.name,
    required this.path,
  });

  Map<String, dynamic> toJson() => {'id': id, 'name': name, 'path': path};

  factory ImportedModel.fromJson(Map<String, dynamic> j) => ImportedModel(
        id: (j['id'] ?? '') as String,
        name: (j['name'] ?? '') as String,
        path: (j['path'] ?? '') as String,
      );
}

class AgentProfile {
  final String id;
  String name;
  int colorValue;
  String personaKey; // preset key or 'custom'
  String systemPrompt;
  String modelId; // '' = use the app default model

  AgentProfile({
    required this.id,
    required this.name,
    required this.colorValue,
    required this.personaKey,
    required this.systemPrompt,
    this.modelId = '',
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'colorValue': colorValue,
        'personaKey': personaKey,
        'systemPrompt': systemPrompt,
        'modelId': modelId,
      };

  factory AgentProfile.fromJson(Map<String, dynamic> j) => AgentProfile(
        id: (j['id'] ?? '') as String,
        name: (j['name'] ?? '') as String,
        colorValue: (j['colorValue'] ?? 0xFF7C4DFF) as int,
        personaKey: (j['personaKey'] ?? 'custom') as String,
        systemPrompt: (j['systemPrompt'] ?? '') as String,
        modelId: (j['modelId'] ?? '') as String,
      );
}

class ChatMessage {
  final String id;
  final String senderId; // agent id, or 'user'
  final String senderName;
  final int colorValue;
  String text;
  final int createdAtMs;
  final bool isUser;
  final bool isDemo;
  final bool isNote; // system note (e.g. memory-updated marker), not part of the transcript

  ChatMessage({
    required this.id,
    required this.senderId,
    required this.senderName,
    required this.colorValue,
    required this.text,
    required this.createdAtMs,
    this.isUser = false,
    this.isDemo = false,
    this.isNote = false,
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'senderId': senderId,
        'senderName': senderName,
        'colorValue': colorValue,
        'text': text,
        'createdAtMs': createdAtMs,
        'isUser': isUser,
        'isDemo': isDemo,
        'isNote': isNote,
      };

  factory ChatMessage.fromJson(Map<String, dynamic> j) => ChatMessage(
        id: (j['id'] ?? '') as String,
        senderId: (j['senderId'] ?? '') as String,
        senderName: (j['senderName'] ?? '') as String,
        colorValue: (j['colorValue'] ?? 0xFF7C4DFF) as int,
        text: (j['text'] ?? '') as String,
        createdAtMs: (j['createdAtMs'] ?? 0) as int,
        isUser: (j['isUser'] ?? false) as bool,
        isDemo: (j['isDemo'] ?? false) as bool,
        isNote: (j['isNote'] ?? false) as bool,
      );
}

class ChatRoom {
  final String id;
  String title;
  List<AgentProfile> agents;
  final List<ChatMessage> messages;
  int updatedAtMs;
  String mode; // 'chat' | 'story'
  bool moderatorEnabled;
  String memorySummary; // rolling summary of older turns (long-chat memory)

  ChatRoom({
    required this.id,
    required this.title,
    required this.agents,
    required this.messages,
    required this.updatedAtMs,
    this.mode = 'chat',
    this.moderatorEnabled = false,
    this.memorySummary = '',
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'updatedAtMs': updatedAtMs,
        'mode': mode,
        'moderatorEnabled': moderatorEnabled,
        'memorySummary': memorySummary,
        'agents': agents.map((a) => a.toJson()).toList(),
        'messages': messages.map((m) => m.toJson()).toList(),
      };

  factory ChatRoom.fromJson(Map<String, dynamic> j) => ChatRoom(
        id: (j['id'] ?? '') as String,
        title: (j['title'] ?? '') as String,
        updatedAtMs: (j['updatedAtMs'] ?? 0) as int,
        mode: (j['mode'] ?? 'chat') as String,
        moderatorEnabled: (j['moderatorEnabled'] ?? false) as bool,
        memorySummary: (j['memorySummary'] ?? '') as String,
        agents: ((j['agents'] ?? []) as List<dynamic>)
            .map((e) => AgentProfile.fromJson(Map<String, dynamic>.from(e as Map<dynamic, dynamic>)))
            .toList(),
        messages: ((j['messages'] ?? []) as List<dynamic>)
            .map((e) => ChatMessage.fromJson(Map<String, dynamic>.from(e as Map<dynamic, dynamic>)))
            .toList(),
      );
}

class AppSettings {
  String localeCode; // 'en' | 'si'
  int themeModeIndex; // 0 system, 1 light, 2 dark
  String defaultModelId; // '' = demo mode; catalog id; or 'imp:<id>'
  List<ImportedModel> importedModels;
  int contextSize;
  int maxTokensPerReply;
  double temperature;
  int replyDelayMs;
  int maxTurns;
  bool onboardingDone;
  bool ttsEnabled; // read agent replies aloud
  bool summarizeEnabled; // fold older turns into a rolling summary
  List<String> downloadedModels; // catalog ids confirmed present in cache

  AppSettings({
    this.localeCode = 'en',
    this.themeModeIndex = 0,
    this.defaultModelId = '',
    List<ImportedModel>? importedModels,
    this.contextSize = 2048,
    this.maxTokensPerReply = 220,
    this.temperature = 0.8,
    this.replyDelayMs = 600,
    this.maxTurns = 50,
    this.onboardingDone = false,
    this.ttsEnabled = false,
    this.summarizeEnabled = true,
    List<String>? downloadedModels,
  })  : importedModels = importedModels ?? <ImportedModel>[],
        downloadedModels = downloadedModels ?? <String>[];

  Map<String, dynamic> toJson() => {
        'localeCode': localeCode,
        'themeModeIndex': themeModeIndex,
        'defaultModelId': defaultModelId,
        'importedModels': importedModels.map((m) => m.toJson()).toList(),
        'contextSize': contextSize,
        'maxTokensPerReply': maxTokensPerReply,
        'temperature': temperature,
        'replyDelayMs': replyDelayMs,
        'maxTurns': maxTurns,
        'onboardingDone': onboardingDone,
        'ttsEnabled': ttsEnabled,
        'summarizeEnabled': summarizeEnabled,
        'downloadedModels': downloadedModels,
      };

  factory AppSettings.fromJson(Map<String, dynamic> j) => AppSettings(
        localeCode: (j['localeCode'] ?? 'en') as String,
        themeModeIndex: (j['themeModeIndex'] ?? 0) as int,
        defaultModelId: (j['defaultModelId'] ?? '') as String,
        importedModels: ((j['importedModels'] ?? []) as List<dynamic>)
            .map((e) => ImportedModel.fromJson(Map<String, dynamic>.from(e as Map<dynamic, dynamic>)))
            .toList(),
        contextSize: (j['contextSize'] ?? 2048) as int,
        maxTokensPerReply: (j['maxTokensPerReply'] ?? 220) as int,
        temperature: ((j['temperature'] ?? 0.8) as num).toDouble(),
        replyDelayMs: (j['replyDelayMs'] ?? 600) as int,
        maxTurns: (j['maxTurns'] ?? 50) as int,
        onboardingDone: (j['onboardingDone'] ?? false) as bool,
        ttsEnabled: (j['ttsEnabled'] ?? false) as bool,
        summarizeEnabled: (j['summarizeEnabled'] ?? true) as bool,
        downloadedModels: ((j['downloadedModels'] ?? []) as List<dynamic>)
            .map((e) => e.toString())
            .toList(),
      );
}
