/// Tiny hand-rolled localization (no codegen). Every string has English,
/// Sinhala and Tamil versions; `S(code)` picks the right one.

class S {
  final String code;
  const S(this.code);

  String _pick(String en, String si, String ta) {
    switch (code) {
      case 'si':
        return si;
      case 'ta':
        return ta;
      default:
        return en;
    }
  }

  // General
  String get appName => _pick('AI Arena Chat', 'AI Arena Chat', 'AI Arena Chat');
  String get ok => _pick('OK', 'හරි', 'சரி');
  String get cancel => _pick('Cancel', 'අවලංගු කරන්න', 'ரத்து செய்');
  String get delete => _pick('Delete', 'මකන්න', 'நீக்கு');
  String get close => _pick('Close', 'වසන්න', 'மூடு');
  String get you => _pick('You', 'ඔබ', 'நீங்கள்');

  // Model status
  String get demoMode => _pick('DEMO MODE', 'ඩිමෝ මෝඩ්', 'டெமோ மோட்');
  String get demoModeHint => _pick(
      'No model selected — scripted demo agents are chatting. Download a real model for real AI!',
      'Model එකක් select කරලා නෑ — දැන් තියෙන්නේ scripted demo agents. ඇත්ත AI වලට model එකක් download කරන්න!',
      'Model தேர்வு செய்யப்படவில்லை — இப்போது scripted demo agents. உண்மையான AIக்கு model பதிவிறக்குங்கள்!');
  String get loadingModel => _pick('Loading model…', 'Model එක load වෙනවා…', 'Model ஏற்றப்படுகிறது…');
  String get modelReady => _pick('Model ready', 'Model එක ready', 'Model தயார்');

  // Chat controls
  String get startChat => _pick('Start chat', 'කතාව පටන් ගන්න', 'உரையாடலை தொடங்கு');
  String get pause => _pick('Pause', 'නවත්වන්න', 'இடைநிறுத்து');
  String get resume => _pick('Resume', 'ආරම්භ කරන්න', 'தொடர்');
  String get stop => _pick('Stop', 'නවත්වන්න', 'நிறுத்து');
  String get skipTurn => _pick('Skip turn', 'Turn එක මග අරින්න', 'Turn தாண்டிக்க');
  String get typeMessage => _pick('Type a message…', 'පණිවිඩයක් ලියන්න…', 'செய்தி எழுதுங்கள்…');
  String get send => _pick('Send', 'යවන්න', 'அனுப்பு');
  String get thinking => _pick('is thinking…', 'හිතනවා…', 'சிந்திக்கிறது…');
  String get turnsLeft => _pick('turns left', 'turns ඉතුරු', 'turns மீதி');
  String get limitReached => _pick(
      'Turn limit reached — chat stopped. You can raise the limit in Settings.',
      'Turn සීමාව අවසන් — කතාව නවතිලා. Settings එකෙන් සීමාව වැඩි කරන්න පුළුවන්.',
      'Turn வரம்பு முடிந்தது — உரையாடல் நிறுத்தப்பட்டது. Settings-ல் வரம்பை உயர்த்தலாம்.');
  String get exportChat => _pick('Export chat', 'කතාව export කරන්න', 'உரையாடலை export செய்');
  String get deleteRoom => _pick('Delete room', 'Room එක මකන්න', 'Room நீக்கு');
  String get deleteRoomConfirm => _pick(
      'Delete this room and its history?',
      'මේ room එක සහ ඉතිහාසය මකන්නද?',
      'இந்த room-ஐயும் வரலாற்றையும் நீக்கவா?');
  String get emptyRoomHint => _pick(
      'Press Start to let the agents talk, or send the first message yourself.',
      'Agents ලාව කතා කරන්න Start ඔබන්න, නැත්නම් ඔබම පළවෙනි පණිවිඩය යවන්න.',
      'Agents பேச Start அழுத்துங்க, அல்லது முதல் செய்தியை நீங்களே அனுப்புங்க.');

  // Voice
  String get voiceOn => _pick('Read replies aloud', 'Replies හඬින් කියවන්න', 'பதில்களை ஒலிக்க வாசி');
  String get voiceOff => _pick('Mute replies', 'Replies නිශ්ශබ්ද කරන්න', 'பதில்களை மவுன் செய்');
  String get voice => _pick('Voice', 'හඬ', 'குரல்');
  String get ttsHint => _pick(
      'When enabled, finished agent replies are spoken aloud using the on-device voice.',
      'Enable කළොත් agent replies අවසන් වූ පසු device එකේ voice එකෙන් කියවනවා.',
      'இயக்கினால் agent பதில்கள் முடிந்ததும் device குரலில் வாசிக்கப்படும்.');
  String get micInput => _pick('Voice input', 'හඬින් input', 'குரல் உள்ளீடு');
  String get listening => _pick('Listening… speak now', 'සවන් දෙනවා… දැන් කතා කරන්න', 'கேட்கிறது… இப்போது பேசுங்கள்');
  String get micNotAvailable => _pick(
      'Speech recognition not available on this device',
      'මේ device එකේ speech recognition නෑ',
      'இந்த device-ல் speech recognition இல்லை');
  String get micDenied => _pick(
      'Microphone permission is needed for voice input',
      'Voice input වලට mic permission ඕනේ',
      'குரல் உள்ளீட்டுக்கு mic அனுமதி தேவை');

  // Long-chat memory / backup / search
  String get memoryTitle => _pick('Long-chat memory', 'දිගු කතාවල මතකය', 'நீள அரட்டை நினைவு');
  String get memoryHint => _pick(
      'Every 10 turns, older messages are folded into a short summary so agents remember key facts in long chats.',
      'හැම turns 10කදීම පරණ පණිවිඩ කෙටි සාරාංශයකට හකුළනවා — දිග කතාවලදීවත් agents ලාට වැදගත් දේවල් මතක තියෙනවා.',
      'ஒவ்வொரு 10 turns-லும் பழைய செய்திகள் சுருக்கமாக மாற்றப்படும் — நீள அரட்டைகளிலும் agents-க்கு முக்கிய தகவல்கள் நினைவிருக்கும்.');
  String get memoryNote => _pick(
      '📝 Memory updated — older turns summarized',
      '📝 මතකය යාවත්කාලීන — පරණ turns සාරාංශ කළා',
      '📝 நினைவு புதுப்பிக்கப்பட்டது — பழைய turns சுருக்கப்பட்டன');
  String get dataSection => _pick('Backup & restore', 'Backup සහ Restore', 'Backup & Restore');
  String get backupChats => _pick('Backup chats (JSON file)', 'Chats backup කරන්න (JSON file)', 'அரட்டைகளை backup செய் (JSON)');
  String get restoreChats => _pick('Restore from a backup file', 'Backup file එකකින් restore කරන්න', 'Backup file-இல் இருந்து restore செய்');
  String get backupDone => _pick(
      'Backup file ready — share it somewhere safe!',
      'Backup file එක ready — ආරක්ෂිත තැනක share කරගන්න!',
      'Backup file தயார் — பாதுகாப்பான இடத்தில் share செய்யுங்கள்!');
  String restoreDone(int n) => _pick(
      'Restored $n room(s) from the backup',
      'Rooms $nක් backup එකෙන් restore කළා',
      '$n rooms backup-இல் இருந்து restore செய்யப்பட்டன');
  String get restoreFailed => _pick(
      'Restore failed — is that a valid backup file?',
      'Restore අසාර්ථකයි — ඒ වලංගු backup file එකක්ද?',
      'Restore தோல்வி — அது சரியான backup file-ஆ?');
  String get searchRooms => _pick('Search rooms…', 'Rooms හොයන්න…', 'Rooms தேடு…');
  String get noResults => _pick('No matching rooms', 'ගැලපෙන rooms නෑ', 'பொருந்தும் rooms இல்லை');

  // Moderator / story / topics
  String get moderator => _pick('Moderator', 'විනිශ්චයකාර', 'மத்தியஸ்தர்');
  String get moderatorHint => _pick(
      'A referee agent reviews the debate every few turns and announces the current winner.',
      'Referee agent කෙනෙක් හැම turns කිහිපයකදීම වාදය පරීක්ෂා කරලා දැනට ජයග්‍රාහී කෙනා නිවේදනය කරනවා.',
      'ஒரு referee agent சில turns ஒன்றுக்கு வாதத்தை மதிப்பிட்டு தற்போதைய வெற்றியாளரை அறிவிக்கும்.');
  String get mode => _pick('Room mode', 'Room mode එක', 'Room mode');
  String get modeChat => _pick('Debate chat', 'වාද කතාව', 'விவாத அரட்டை');
  String get modeStory => _pick('Story mode', 'කතා mode එක', 'கதை mode');
  String get modeStoryHint => _pick(
      'Agents write a collaborative story together instead of debating.',
      'Agents ලා වාද කරනවා වෙනුවට එකතුවෙන් කතාවක් ලියනවා.',
      'Agents விவாதிப்பதற்கு பதிலாக இணைந்து ஒரு கதை எழுதும்.');
  String get surpriseTopic => _pick('Surprise topic', 'හදිසි topic එක', 'சடுதி topic');
  String get topics => _pick('Topic ideas', 'Topic අදහස්', 'Topic யோசனைகள்');
  String get topicTitle => _pick('Room title / topic', 'Room title / topic', 'Room title / topic');

  // Home / rooms
  String get newRoom => _pick('New room', 'අලුත් room එකක්', 'புதிய room');
  String get noRoomsYet => _pick('No rooms yet', 'තාම rooms නෑ', 'இன்னும் rooms இல்லை');
  String get noRoomsHint => _pick(
      'Create a room, pick two AI agents and watch them talk to each other.',
      'Room එකක් හදලා AI agents දෙදෙනෙක් තෝරලා එයාලා කතා කරනවා බලන්න.',
      'Room உருவாக்கி இரண்டு AI agents தேர்வு செய்து அவர்கள் பேசுவதை பாருங்கள்.');

  // Agent setup
  String get agentSetup => _pick('Agent setup', 'Agent setup එක', 'Agent setup');
  String get roomTopicHint => _pick(
      'e.g. Cricket or pineapple pizza?',
      'උදා: ක්‍රිකට් ද pineapple pizza ද?',
      'உதா: கிரிக்கெட்டா pineapple pizza-வா?');
  String get agentName => _pick('Agent name', 'Agent නම', 'Agent பெயர்');
  String get persona => _pick('Persona', 'පර්සෝනාව', 'பர்சோனா');
  String get custom => _pick('Custom', 'Custom', 'Custom');
  String get systemPrompt => _pick('System prompt (personality)', 'System prompt (පෞරුෂය)', 'System prompt (ஆளுமை)');
  String get removeAgent => _pick('Remove agent', 'Agent අයින් කරන්න', 'Agent அகற்று');
  String get addAgent => _pick('Add agent', 'Agent එකත් කරන්න', 'Agent சேர்');
  String get createRoomStart => _pick('Create room & start', 'Room හදලා පටන් ගන්න', 'Room உருவாக்கி தொடங்கு');
  String get needTwoAgents => _pick(
      'Add at least two agents to create a room.',
      'Room එකක් හදන්න agents දෙදෙනෙක්වත් ඕනේ.',
      'Room உருவாக்க குறைந்தது இரண்டு agents தேவை.');

  // Model manager
  String get modelManager => _pick('Model manager', 'Model manager එක', 'Model manager');
  String get models => _pick('Models', 'Models', 'Models');
  String get download => _pick('Download', 'Download කරන්න', 'பதிவிறக்கு');
  String get downloading => _pick('Downloading…', 'Download වෙනවා…', 'பதிவிறக்குகிறது…');
  String get downloaded => _pick('Downloaded', 'Download කරලා', 'பதிவிறக்கியது');
  String get useThisModel => _pick('Use this model', 'මේ model එක පාවිච්චි කරන්න', 'இந்த model-ஐ பயன்படுத்து');
  String get inUse => _pick('In use', 'දැන් පාවිච්චි වෙනවා', 'பயன்பாட்டில்');
  String get importGguf => _pick('Import my own .gguf file', 'මගේම .gguf file එකක් import කරන්න', 'எனது .gguf file import செய்');
  String get importGgufHint => _pick(
      'Pick any llama.cpp-compatible GGUF file from your device storage.',
      'ඔබේ device එකේ තියෙන ඕනම llama.cpp-compatible GGUF file එකක් තෝරන්න.',
      'உங்கள் device storage-ல் உள்ள எந்த llama.cpp-compatible GGUF file-ஐயும் தேர்வு செய்யுங்கள்.');
  String get importFailed => _pick('Could not pick a file', 'File එකක් තෝරන්න බැරි වුණා', 'File தேர்வு செய்ய முடியவில்லை');
  String get imported => _pick('Imported models', 'Import කරපු models', 'Import செய்த models');
  String get deleteModelConfirm => _pick(
      'Remove this model from the list? Cached files will be cleared if found.',
      'මේ model එක list එකෙන් අයින් කරන්නද? හම්බවුනොත් cached files මකනවා.',
      'இந்த model-ஐ பட்டியலில் இருந்து நீக்கவா? cache files கிடைத்தால் அழிக்கப்படும்.');
  String get demoNoModel => _pick(
      'No model — the app runs in demo mode',
      'Model එකක් නෑ — app එක demo mode එකේ',
      'Model இல்லை — app டெமோ mode-ல் இயங்குகிறது');
  String get downloadDone => _pick('Model downloaded and ready!', 'Model එක download කරලා ready!', 'Model பதிவிறக்கம் ஆனது!');
  String get downloadFailed => _pick('Download failed', 'Download එක අසාර්ථකයි', 'பதிவிறக்கம் தோல்வி');

  // Settings
  String get settings => _pick('Settings', 'Settings', 'Settings');
  String get language => _pick('Language', 'භාෂාව', 'மொழி');
  String get english => _pick('English', 'English', 'English');
  String get sinhala => _pick('Sinhala (සිංහල)', 'සිංහල', 'சிங்களம்');
  String get tamil => _pick('Tamil (தமிழ்)', 'දෙමළ', 'தமிழ்');
  String get theme => _pick('Theme', 'තේමාව', 'தீம்');
  String get themeSystem => _pick('System', 'System', 'System');
  String get themeLight => _pick('Light', 'Light', 'Light');
  String get themeDark => _pick('Dark', 'Dark', 'Dark');
  String get generation => _pick('Generation', 'Generation සැකසුම්', 'Generation அமைப்புகள்');
  String get contextSize => _pick('Context size', 'Context size', 'Context size');
  String get maxTokens => _pick('Max tokens per reply', 'Reply එකකට උපරිම tokens', 'பதிலுக்கு அதிகபட்ச tokens');
  String get temperature => _pick('Temperature (creativity)', 'Temperature (නිර්මාණශීලීත්වය)', 'Temperature (படைப்பாற்றல்)');
  String get replyDelay => _pick('Delay between replies', 'Replies අතරේ ප්‍රමාදය', 'பதில்களுக்கு இடையில் தாமதம்');
  String get maxTurnsSetting => _pick('Max chat turns', 'උපරිම chat turns', 'அதிகபட்ச chat turns');
  String get about => _pick('About', 'About එක', 'About');
  String get privacyPolicy => _pick('Privacy policy', 'පෞද්ගලිකත්ව ප්‍රතිපත්තිය', 'தனியுரிமைக் கொள்கை');
  String get privacySummary => _pick(
      'No data leaves your phone — see the full policy',
      'ඔබේ දත්ත ෆෝන් එකෙන් පිටතට යන්නේ නෑ — සම්පූර්ණ policy එක බලන්න',
      'உங்கள் தரவு போனில் இருந்து வெளியே செல்லாது — முழு கொள்கையை பாருங்கள்');
  String get aboutText => _pick(
      'Two AI agents chat with each other fully on your device. No API keys, no cloud, no tracking. MIT licensed.',
      'AI agents දෙදෙනෙක් ඔබේ device එකේම එකිනෙකා සමඟ කතා කරනවා. API keys නෑ, cloud නෑ, tracking නෑ. MIT license.',
      'இரண்டு AI agents உங்கள் device-லேயே ஒருவருடனொருவர் பேசுகிறார்கள். API keys இல்லை, cloud இல்லை, tracking இல்லை. MIT license.');
  String get defaultModel => _pick('Default model', 'Default model', 'Default model');
  String get seconds => _pick('s', 's', 's');

  // Onboarding
  String get onboarding1Title => _pick('Watch AI talk to AI', 'AI ↔ AI කතා බලන්න', 'AI ↔ AI பேச்சை பாருங்கள்');
  String get onboarding1Body => _pick(
      'Create a room with two AI agents. Pick their personalities and press start — they chat with each other, and you can join anytime.',
      'AI agents දෙදෙනෙක් එක්ක room එකක් හදන්න. පර්සෝනාවල් තෝරලා start ඔබන්න — එයාලා එකිනෙකා සමඟ කතා කරනවා, ඔබත් ඕනෙත්තම් එකත් වෙන්න පුළුවන්.',
      'இரண்டு AI agents உடன் room உருவாக்குங்கள். பர்சோனாக்களை தேர்வு செய்து start அழுத்துங்கள் — அவர்கள் ஒருவருடனொருவர் பேசுவார்கள், நீங்களும் எப்போது வேண்டுமானாலும் சேரலாம்.');
  String get onboarding2Title => _pick('Runs on your phone', 'ඔබේ ෆෝන් එකේම run වෙනවා', 'உங்கள் போனிலேயே இயங்குகிறது');
  String get onboarding2Body => _pick(
      'Download a free open-source model once (Wi-Fi recommended, 0.1–1 GB). After that everything works offline — no API keys, no internet, no tracking.',
      'Free open-source model එකක් එක සැරයක් download කරගන්න (Wi-Fi එකේ — 0.1–1 GB). ඊට පස්සේ ඔක්කොම offline වැඩ — API keys නෑ, internet නෑ, tracking නෑ.',
      'ஒரு முறை free open-source model பதிவிறக்குங்கள் (Wi-Fi பரிந்துரைக்கப்படுகிறது — 0.1–1 GB). அதன் பிறகு எல்லாம் offline — API keys இல்லை, internet இல்லை, tracking இல்லை.');
  String get onboarding3Title => _pick('Try demo mode first', 'මුලින්ම demo mode බලන්න', 'முதலில் டெமோ mode பாருங்கள்');
  String get onboarding3Body => _pick(
      'Without a model the app still runs scripted demo agents so you can explore everything instantly.',
      'Model එකක් නැතුවත් app එක වැඩ කරනවා — scripted demo agents ලා ඉන්නවා, දැන්ම ඔක්කොම explore කරන්න පුළුවන්.',
      'Model இல்லாமலேயே app இயங்குகிறது — scripted demo agents உள்ளனர், இப்போதே எல்லாம் ஆராயலாம்.');
  String get getStarted => _pick('Get started', 'පටන් ගමු', 'தொடங்கலாம்');
  String get next => _pick('Next', 'ඊළඟට', 'அடுத்து');

  // Errors
  String get modelLoadFailed => _pick('Could not load the model', 'Model එක load කරන්න බැරි වුණා', 'Model-ஐ ஏற்ற முடியவில்லை');
  String get suggestModelManager => _pick(
      'Check the Model manager and try again.',
      'Model manager එක check කරලා ආයෙත් try කරන්න.',
      'Model manager-ஐ சரிபார்த்து மீண்டும் முயற்சிக்கவும்.');
  String get cacheCleared => _pick('Cached files cleared', 'Cached files මකලා දැම්මා', 'Cache files அழிக்கப்பட்டன');
  String get cachedFilesNotFound => _pick('No cached files found', 'Cached files හම්බුණේ නෑ', 'Cache files கிடைக்கவில்லை');
}
