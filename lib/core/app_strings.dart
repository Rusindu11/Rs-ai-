/// Tiny hand-rolled localization (no codegen). Every string has an English and
/// a Sinhala version; `S('si')` returns Sinhala, anything else English.

class S {
  final String code;
  const S(this.code);

  String _pick(String en, String si) => code == 'si' ? si : en;

  // General
  String get appName => _pick('AI Arena Chat', 'AI Arena Chat');
  String get ok => _pick('OK', 'හරි');
  String get cancel => _pick('Cancel', 'අවලංගු කරන්න');
  String get delete => _pick('Delete', 'මකන්න');
  String get close => _pick('Close', 'වසන්න');
  String get you => _pick('You', 'ඔබ');

  // Model status
  String get demoMode => _pick('DEMO MODE', 'ඩිමෝ මෝඩ්');
  String get demoModeHint => _pick(
      'No model selected — scripted demo agents are chatting. Download a real model for real AI!',
      'Model එකක් select කරලා නෑ — දැන් තියෙන්නේ scripted demo agents. ඇත්ත AI වලට model එකක් download කරන්න!');
  String get loadingModel => _pick('Loading model…', 'Model එක load වෙනවා…');
  String get modelReady => _pick('Model ready', 'Model එක ready');

  // Chat controls
  String get startChat => _pick('Start chat', 'කතාව පටන් ගන්න');
  String get pause => _pick('Pause', 'නවත්වන්න');
  String get resume => _pick('Resume', 'ආරම්භ කරන්න');
  String get stop => _pick('Stop', 'නවත්වන්න');
  String get skipTurn => _pick('Skip turn', 'Turn එක මග අරින්න');
  String get typeMessage => _pick('Type a message…', 'පණිවිඩයක් ලියන්න…');
  String get send => _pick('Send', 'යවන්න');
  String get thinking => _pick('is thinking…', 'හිතනවා…');
  String get turnsLeft => _pick('turns left', 'turns ඉතුරු');
  String get limitReached => _pick(
      'Turn limit reached — chat stopped. You can raise the limit in Settings.',
      'Turn සීමාව අවසන් — කතාව නවතිලා. Settings එකෙන් සීමාව වැඩි කරන්න පුළුවන්.');
  String get exportChat => _pick('Export chat', 'කතාව export කරන්න');
  String get deleteRoom => _pick('Delete room', 'Room එක මකන්න');
  String get deleteRoomConfirm =>
      _pick('Delete this room and its history?', 'මේ room එක සහ ඉතිහාසය මකන්නද?');
  String get emptyRoomHint => _pick(
      'Press Start to let the agents talk, or send the first message yourself.',
      'Agents ලාව කතා කරන්න Start ඔබන්න, නැත්නම් ඔබම පළවෙනි පණිවිඩය යවන්න.');

  // Home / rooms
  String get newRoom => _pick('New room', 'අලුත් room එකක්');
  String get noRoomsYet => _pick('No rooms yet', 'තාම rooms නෑ');
  String get noRoomsHint => _pick(
      'Create a room, pick two AI agents and watch them talk to each other.',
      'Room එකක් හදලා AI agents දෙදෙනෙක් තෝරලා එයාලා කතා කරනවා බලන්න.');

  // Agent setup
  String get agentSetup => _pick('Agent setup', 'Agent setup එක');
  String get roomTopic => _pick('Room title / topic', 'Room title / topic');
  String get roomTopicHint => _pick('e.g. Cricket or pineapple on pizza?', 'උදා: ක්‍රිකට් ද pineapple pizza ද?');
  String get agentName => _pick('Agent name', 'Agent නම');
  String get persona => _pick('Persona', 'පර්සෝනාව');
  String get custom => _pick('Custom', 'Custom');
  String get systemPrompt => _pick('System prompt (personality)', 'System prompt (පෞරුෂය)');
  String get removeAgent => _pick('Remove agent', 'Agent අයින් කරන්න');
  String get addAgent => _pick('Add agent', 'Agent එකත් කරන්න');
  String get createRoomStart => _pick('Create room & start', 'Room හදලා පටන් ගන්න');
  String get needTwoAgents =>
      _pick('Add at least two agents to create a room.', 'Room එකක් හදන්න agents දෙදෙනෙක්වත් ඕනේ.');

  // Model manager
  String get modelManager => _pick('Model manager', 'Model manager එක');
  String get models => _pick('Models', 'Models');
  String get download => _pick('Download', 'Download කරන්න');
  String get downloading => _pick('Downloading…', 'Download වෙනවා…');
  String get downloaded => _pick('Downloaded', 'Download කරලා');
  String get useThisModel => _pick('Use this model', 'මේ model එක පාවිච්චි කරන්න');
  String get inUse => _pick('In use', 'දැන් පාවිච්චි වෙනවා');
  String get importGguf => _pick('Import my own .gguf file', 'මගේම .gguf file එකක් import කරන්න');
  String get importGgufHint => _pick(
      'Pick any llama.cpp-compatible GGUF file from your device storage.',
      'ඔබේ device එකේ තියෙන ඕනම llama.cpp-compatible GGUF file එකක් තෝරන්න.');
  String get importFailed => _pick('Could not pick a file', 'File එකක් තෝරන්න බැරි වුණා');
  String get imported => _pick('Imported models', 'Import කරපු models');
  String get deleteModelConfirm => _pick(
      'Remove this model from the list? Cached files will be cleared if found.',
      'මේ model එක list එකෙන් අයින් කරන්නද? හම්බවුනොත් cached files මකනවා.');
  String get demoNoModel => _pick(
      'No model — the app runs in demo mode',
      'Model එකක් නෑ — app එක demo mode එකේ');
  String get downloadDone => _pick('Model downloaded and ready!', 'Model එක download කරලා ready!');
  String get downloadFailed => _pick('Download failed', 'Download එක අසාර්ථකයි');

  // Settings
  String get settings => _pick('Settings', 'Settings');
  String get language => _pick('Language', 'භාෂාව');
  String get english => _pick('English', 'English');
  String get sinhala => _pick('Sinhala (සිංහල)', 'සිංහල');
  String get theme => _pick('Theme', 'තේමාව');
  String get themeSystem => _pick('System', 'System');
  String get themeLight => _pick('Light', 'Light');
  String get themeDark => _pick('Dark', 'Dark');
  String get generation => _pick('Generation', 'Generation සැකසුම්');
  String get contextSize => _pick('Context size', 'Context size');
  String get maxTokens => _pick('Max tokens per reply', 'Reply එකකට උපරිම tokens');
  String get temperature => _pick('Temperature (creativity)', 'Temperature (නිර්මාණශීලීත්වය)');
  String get replyDelay => _pick('Delay between replies', 'Replies අතරේ ප්‍රමාදය');
  String get maxTurnsSetting => _pick('Max chat turns', 'උපරිම chat turns');
  String get about => _pick('About', 'About එක');
  String get aboutText => _pick(
      'Two AI agents chat with each other fully on your device. No API keys, no cloud, no tracking. MIT licensed.',
      'AI agents දෙදෙනෙක් ඔබේ device එකේම එකිනෙකා සමඟ කතා කරනවා. API keys නෑ, cloud නෑ, tracking නෑ. MIT license.');
  String get defaultModel => _pick('Default model', 'Default model');
  String get seconds => _pick('s', 's');

  // Onboarding
  String get onboarding1Title => _pick('Watch AI talk to AI', 'AI ↔ AI කතා බලන්න');
  String get onboarding1Body => _pick(
      'Create a room with two AI agents. Pick their personalities and press start — they chat with each other, and you can join anytime.',
      'AI agents දෙදෙනෙක් එක්ක room එකක් හදන්න. පර්සෝනාවල් තෝරලා start ඔබන්න — එයාලා එකිනෙකා සමඟ කතා කරනවා, ඔබත් ඕනෙත්තම් එකත් වෙන්න පුළුවන්.');
  String get onboarding2Title => _pick('Runs on your phone', 'ඔබේ ෆෝන් එකේම run වෙනවා');
  String get onboarding2Body => _pick(
      'Download a free open-source model once (Wi-Fi recommended, 0.1–1 GB). After that everything works offline — no API keys, no internet, no tracking.',
      'Free open-source model එකක් එක සැරයක් download කරගන්න (Wi-Fi එකේ — 0.1–1 GB). ඊට පස්සේ ඔක්කොම offline වැඩ — API keys නෑ, internet නෑ, tracking නෑ.');
  String get onboarding3Title => _pick('Try demo mode first', 'මුලින්ම demo mode බලන්න');
  String get onboarding3Body => _pick(
      'Without a model the app still runs scripted demo agents so you can explore everything instantly.',
      'Model එකක් නැතුවත් app එක වැඩ කරනවා — scripted demo agents ලා ඉන්නවා, දැන්ම ඔක්කොම explore කරන්න පුළුවන්.');
  String get getStarted => _pick('Get started', 'පටන් ගමු');
  String get next => _pick('Next', 'ඊළඟට');

  // Errors
  String get modelLoadFailed => _pick('Could not load the model', 'Model එක load කරන්න බැරි වුණා');
  String get suggestModelManager =>
      _pick('Check the Model manager and try again.', 'Model manager එක check කරලා ආයෙත් try කරන්න.');
  String get cacheCleared => _pick('Cached files cleared', 'Cached files මකලා දැම්මා');
  String get cachedFilesNotFound => _pick('No cached files found', 'Cached files හම්බුණේ නෑ');
}
