import 'package:flutter/material.dart';

import '../core/app_theme.dart';

/// In-app privacy policy, localized. Rendered as simple scrollable sections.

class _Section {
  final String title;
  final String body;
  const _Section(this.title, this.body);
}

const String _lastUpdatedEn = 'Last updated: December 26, 2026';
const String _lastUpdatedSi = 'යාවත්කාලීන: 2026-12-26';
const String _lastUpdatedTa = 'புதுப்பிக்கப்பட்டது: 2026-12-26';

const List<_Section> _sectionsEn = [
  _Section(
    'Summary (TL;DR)',
    'AI Arena Chat does not collect, transmit, sell or analyze any of your personal data — there is no server of ours to send it to. Your chats, rooms, personas and settings live only in app-private storage on your phone. The network is used for one thing only: downloading AI model files from Hugging Face when you tap Download. No ads. No analytics. No tracking. No account.',
  ),
  _Section(
    'What stays on your device',
    'Chat rooms and full transcripts (including rolling memory summaries), agent profiles, app settings, downloaded .gguf model files and your imported model references are stored locally and never uploaded. Uninstalling the app deletes all of it (except backup files you exported yourself).',
  ),
  _Section(
    'Network use',
    'The app makes network requests only when you explicitly download a model in the Model manager — files come from huggingface.co, are checksum-verified and cached locally. Chat generation, streaming, summaries and the AI↔AI loop run entirely on-device through llama.cpp. Airplane mode breaks nothing except new downloads.',
  ),
  _Section(
    'Voice features',
    'Read-aloud (TTS) uses the speech engine built into your device and speaks locally. Voice input (STT) uses Android\u2019s system speech recognizer; on some devices that service is provided by the vendor and may process audio with the vendor\u2019s speech service (controlled by your device settings, not this app). If you prefer to avoid it, simply don\u2019t use the microphone button — typing always works. The mic is active only while the \u201cListening\u2026\u201d indicator is visible; recording never happens in the background.',
  ),
  _Section(
    'Permissions',
    'INTERNET — only to download model files from Hugging Face, during a download. RECORD_AUDIO — only while you are actively using the microphone button. No other permissions are requested: no storage-wide access, contacts, location or camera.',
  ),
  _Section(
    'Backups',
    'A backup file is created only when you tap Backup chats in Settings, and it is handed to the Android share sheet — you choose where it goes. The app never uploads backups by itself. Anyone with the file can read your chats, so keep it safe.',
  ),
  _Section(
    'Third-party services',
    'Hugging Face serves the model files you choose to download; those requests are subject to Hugging Face\u2019s own terms. After download the models run offline — prompts are never sent to any server.',
  ),
  _Section(
    'Changes and contact',
    'Changes to this policy are published in the repository (PRIVACY_POLICY.md) and inside this screen with an updated date. This is an open-source project — open an issue in the repo for any privacy question.',
  ),
];

const List<_Section> _sectionsSi = [
  _Section(
    'සාරාංශය',
    'AI Arena Chat ඔබේ පෞද්ගලික දත්ත එකතු කරන්නේ, යැව්වන්නේ හෝ විකුණන්නේ නැත — ඒකට අපේ server එකක්වත් නැත. කතා, rooms, personas සහ settings ඔක්කොම ඔබේ ෆෝන් එකේ app-private storage එකේ විතරයි තියෙන්නේ. Internet පාවිච්චි වෙන්නේ එකම දෙයකට: ඔබ Download ඔබපු විට model files Hugging Face එකෙන් ගන්න. Ads නෑ, analytics නෑ, tracking නෑ, account එකක් ඕන නෑ.',
  ),
  _Section(
    'ඔබේ device එකේ තියෙන දේවල්',
    'Chat rooms සහ සම්පූර්ණ transcripts (memory summaries ඇතුළුව), agent profiles, app settings, download කරපු .gguf files සහ import කරපු models ඔක්කොම locally store වෙනවා — කිසිදා upload වෙන්නේ නෑ. App එක uninstall කළොත් ඒ ඔක්කොම මකාපානවා (ඔබ export කරපු backup files හැර).',
  ),
  _Section(
    'Network පාවිච්චිය',
    'App එක network එකට යන්නේ Model manager එකේ ඔබ model එකක් download කරන විට පමණයි — files එන්නේ huggingface.co එකෙන්, verify කරලා locally cache වෙනවා. Chat generation, summaries සහ AI↔AI loop එක වැඩ කරන්නේ සම්පූර්ණයෙන්ම ෆෝන් ඇතුළේ. Airplane mode එකේ දැම්මත් අලුත් downloads හැර කිසිම දෙයක් කැඩෙන්නේ නෑ.',
  ),
  _Section(
    'Voice features',
    'Read-aloud (TTS) වැඩ කරන්නේ ෆෝන් එකේම speech engine එකෙන්. Voice input (STT) වලට Android එකේ system speech recognizer එක පාවිච්චි වෙනවා — සමහර devices වල ඒ service එක vendor (උදා: Google) විසින් ලබා දෙන නිසා ඒ පැත්තෙන් process වෙන්න පුළුවන් (ඒක device settings වලින් control වෙනවා, මේ app එකෙන් නෙමෙයි). ඒක ප්‍රශ්නයක් නම් mic බොත්තම පාවිච්චි නොකරන්න — typing එකෙන් හැමවිටම වැඩ. Mic එක active වෙන්නේ \u201cසවන් දෙනවා\u2026\u201d පෙනෙන අතරතුර විතරයි; background එකේ recording කිසිසේත් වෙන්නේ නෑ.',
  ),
  _Section(
    'Permissions',
    'INTERNET — Hugging Face එකෙන් model files ගන්න විතරයි (download එකක් අතරතුර). RECORD_AUDIO — mic බොත්තම ඔබ පාවිච්චි කරන අතරතුර විතරයි. වෙන permission එකක් ඉල්ලන්නේ නෑ — storage, contacts, location, camera වලට access නෑ.',
  ),
  _Section(
    'Backups',
    'Backup file එකක් හැදෙන්නේ Settings එකේ Backup chats ඔබපු විට පමණයි — ඒ ගමන් Android share sheet එකෙන් ඔබ කැමති තැනක සුරකින්න පුළුවන්. App එක තනියම backup upload කරන්නේ නෑ. Backup file එක තියෙන කෙනෙක්ට කතා කියවන්න පුළුවන් නිසා ආරක්ෂිතව තියාගන්න.',
  ),
  _Section(
    'වෙනත් services',
    'Model files ලැබෙන්නේ Hugging Face එකෙන් — ඒ requests වලට Hugging Face එකේම terms යොදා ගන්නවා. Download කරලා ඉවර වුණාම models run වෙන්නේ offline — ඔබේ prompts කිසිදා server එකකට යන්නේ නෑ.',
  ),
  _Section(
    'වෙනස්කම් සහ සම්බන්ධතාවය',
    'මේ policy එකේ වෙනස්කම් repo එකේ (PRIVACY_POLICY.md) සහ මෙම screen එකේම යාවත්කාලීන දිනය සමඟ publish වෙනවා. මේක open-source project එකක් — privacy ප්‍රශ්නයක් නම් repo එකේ issue එකක් අරින්න.',
  ),
];

const List<_Section> _sectionsTa = [
  _Section(
    'சுருக்கம்',
    'AI Arena Chat உங்கள் தனிப்பட்ட தரவை சேகரிப்பதில்லை, அனுப்புவதில்லை, விற்பதில்லை — எங்களிடம் server-இல்லை. அரட்டைகள், rooms, personas, settings அனைத்தும் உங்கள் போனின் app-private storage-இல் மட்டுமே இருக்கும். Internet ஒரே ஒரு காரணத்துக்கு மட்டும்: நீங்கள் Download அழுத்தும்போது Hugging Face-இல் இருந்து model files பதிவிறக்குவதற்கு. Ads இல்லை, analytics இல்லை, tracking இல்லை, account தேவையில்லை.',
  ),
  _Section(
    'உங்கள் device-இல் இருப்பவை',
    'அரட்டைகள் மற்றும் transcripts (memory summaries உட்பட), agent profiles, app settings, பதிவிறக்கிய .gguf files, import செய்த models — அனைத்தும் locally சேமிக்கப்படும், ஒருபோதும் upload ஆகாது. App-ஐ uninstall செய்தால் அனைத்தும் நீக்கப்படும் (நீங்கள் export செய்த backup files தவிர).',
  ),
  _Section(
    'Network பயன்பாடு',
    'App network-க்கு செல்வது Model manager-இல் நீங்கள் model பதிவிறக்கும்போது மட்டுமே — files huggingface.co-இல் இருந்து வந்து verify செய்யப்பட்டு locally cache ஆகும். Chat generation, summaries, AI↔AI loop அனைத்தும் முற்றிலும் போனுக்குள்ளேயே இயங்கும். Airplane mode-ல் புதிய downloads தவிர எதுவும் பாதிக்கப்படாது.',
  ),
  _Section(
    'குரல் features',
    'Read-aloud (TTS) போனின் சொந்த speech engine-இல் இயங்குகிறது. Voice input (STT) Android-இன் system speech recognizer-ஐ பயன்படுத்துகிறது — சில devices-இல் அந்த service vendor (உதா: Google) வழங்குவதால் அவர்கள் பக்கம் process ஆகலாம் (அது device settings-இல் control — இந்த app-இல் அல்ல). விரும்பவில்லை என்றால் mic பட்டனை பயன்படுத்தாதீர்கள் — typing எப்போதும் வேலை செய்யும். Mic \u201cகேட்கிறது\u2026\u201d indicator தெரியும்போது மட்டுமே active; background-இல் recording எதுவும் நடைபெறாது.',
  ),
  _Section(
    'Permissions',
    'INTERNET — Hugging Face-இல் இருந்து model files பதிவிறக்க மட்டும். RECORD_AUDIO — mic பட்டனை பயன்படுத்தும்போது மட்டும். வேறு permission எதுவும் கேட்கப்படாது — storage, contacts, location, camera அணுகல் இல்லை.',
  ),
  _Section(
    'Backups',
    'Backup file Settings-இல் Backup chats அழுத்தும்போது மட்டுமே உருவாகும் — Android share sheet மூலம் நீங்கள் விரும்பும் இடத்தில் சேமிக்கலாம். App தானாக backup upload செய்யாது. Backup file உள்ளவர்களால் அரட்டைகளை படிக்கமுடியும் — பாதுகாப்பாக வையுங்கள்.',
  ),
  _Section(
    'மூன்றாம் தரப்பு services',
    'Model files Hugging Face-இல் இருந்து வருகின்றன — அந்த requests-க்கு Hugging Face-இன் சொந்த terms பொருந்தும். Download முடிந்ததும் models offline-இல் இயங்கும் — உங்கள் prompts எந்த server-க்கும் அனுப்பப்படாது.',
  ),
  _Section(
    'மாற்றங்கள் மற்றும் தொடர்பு',
    'இந்த policy-இன் மாற்றங்கள் repo-வில் (PRIVACY_POLICY.md) மற்றும் இந்த screen-இல் புதுப்பிக்கப்பட்ட தேதியுடன் publish ஆகும். இது open-source project — privacy கேள்விக்கு repo-வில் issue திறங்கள்.',
  ),
];

class PrivacyScreen extends StatelessWidget {
  final String localeCode;

  const PrivacyScreen({super.key, required this.localeCode});

  @override
  Widget build(BuildContext context) {
    final sections = switch (localeCode) {
      'si' => _sectionsSi,
      'ta' => _sectionsTa,
      _ => _sectionsEn,
    };
    final updated = switch (localeCode) {
      'si' => _lastUpdatedSi,
      'ta' => _lastUpdatedTa,
      _ => _lastUpdatedEn,
    };
    final title = switch (localeCode) {
      'si' => 'පෞද්ගලිකත්ව ප්‍රතිපත්තිය',
      'ta' => 'தனியுரிமைக் கொள்கை',
      _ => 'Privacy policy',
    };

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            const Icon(Icons.shield_outlined, size: 20, color: kSeedColor),
            const SizedBox(width: 8),
            Text(title),
          ],
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(updated, style: Theme.of(context).textTheme.bodySmall),
          const SizedBox(height: 16),
          for (final s in sections) ...[
            Text(
              s.title,
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
            ),
            const SizedBox(height: 6),
            Text(s.body, style: Theme.of(context).textTheme.bodyMedium),
            const SizedBox(height: 18),
          ],
          const Icon(Icons.lock_outline, size: 32, color: kSeedColor),
          const SizedBox(height: 8),
        ],
      ),
    );
  }
}
