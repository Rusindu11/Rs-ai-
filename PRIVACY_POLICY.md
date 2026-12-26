# Privacy Policy — AI Arena Chat

**Last updated: December 26, 2026**

AI Arena Chat is an offline-first, open-source app (MIT licensed). This policy explains, in plain language, exactly what happens with your data. Short version: **it stays on your phone.**

## 1. Summary (TL;DR)

- We do **not** collect, transmit, sell, or analyze any of your personal data. There is no server of ours to send it to.
- Your chats, rooms, agent personas and settings live **only in app-private storage on your device**.
- The app uses the network for **one thing only**: downloading AI model files from Hugging Face, when you tap Download.
- No ads. No analytics. No tracking. No account. No third-party SDKs.

## 2. What stays on your device

The following data is stored locally in the app's private storage and is never uploaded anywhere:

- Chat rooms and full conversation transcripts (including rolling memory summaries)
- Agent profiles (names, personas, colors)
- App settings (language, theme, generation parameters)
- Downloaded AI model files (large `.gguf` files kept in the app cache)
- Your imported `.gguf` model references

Uninstalling the app deletes all of the above (except backup files you exported yourself).

## 3. Network use

The app makes network requests **only** for:

1. **Model downloads** — when you explicitly tap *Download* in the Model manager, model files are fetched from `huggingface.co` (with resume support). Downloaded files are checksum-verified and cached locally.
2. Nothing else. Chat generation, streaming, summaries, and the AI↔AI conversation loop run **entirely on-device** through llama.cpp. Airplane mode breaks nothing except new downloads.

## 4. Voice features

- **Read-aloud (TTS)** uses the speech synthesis engine built into your device. The text is spoken locally.
- **Voice input (STT)** uses Android's system speech recognizer (`android.speech.SpeechRecognizer`). On some devices this service is provided by the device vendor and **may process audio using the vendor's speech service** (e.g., Google's on Pixel devices). This is controlled by your device's own settings, not by this app. If you prefer to avoid it, simply don't use the 🎙 microphone button — typing always works.
- The microphone is accessed **only** while the mic button is active (you see the "Listening…" indicator). Recording never happens in the background.

## 5. Permissions

| Permission | Why | When |
|---|---|---|
| `INTERNET` | Downloading model files from Hugging Face | Only during a download |
| `RECORD_AUDIO` | Voice input via the mic button | Only while you are actively using the mic |

The app requests no other permissions. No storage-wide access, no contacts, no location, no camera.

## 6. Backups

A backup file is created **only when you tap** *Backup chats* in Settings. The app then hands the JSON file to the Android share sheet — you choose where it goes (Drive, email, etc.). The app never uploads backups anywhere by itself. Anyone with the backup file can read your chats, so store it somewhere safe.

## 7. Third-party services

- **Hugging Face** (`huggingface.co`) — serves the model files you choose to download. Your requests to them are subject to Hugging Face's own terms and privacy policy. The app sends no identifiers to Hugging Face beyond the standard HTTP request for the file.
- The AI models themselves run offline on your device after download; prompts are never sent back to any server.

## 8. Children

The app is not directed at children under 13 and contains no age-gated content, ads, or data collection.

## 9. Changes to this policy

Changes will be published in this repository (`PRIVACY_POLICY.md`) and inside the app (Settings → Privacy policy) with an updated date.

## 10. Contact

This is an open-source project. Open an issue at the project repository for any privacy question.

---

## 🇱🇰 සිංහල සාරාංශය

AI Arena Chat **ඔබේ පෞද්ගලික දත්ත එකදුවක්වත් එකතු කරන්නේ නැත** — අපේ කිසිම server එකක් නැත. කතා, rooms, settings සහ models ඔක්කොම **ඔබේ ෆෝන් එකේම** app-private storage එකේ තියෙනවා. Internet එක පාවිච්චි වෙන්නේ **එකම දෙයකට**: ඔබ Download ඔබපු වෙලාවේ model file එක Hugging Face එකෙන් ගන්න. ඒ නිසා airplane mode එකේවත් කතා කරන්න පුළුවන්. දැන්න්වීම්/ads/tracking නෑ. Voice input වලට Android එකේ system speech service එක පාවිච්චි වෙනවා (device එකේ settings අනුව) — mic බොත්තම පාවිච්චි නොකරන්නම් නම් recording කිසිසේත් වෙන්නේ නෑ. Backup file එකක් හැදෙන්නේ **ඔබ Backup ඔබන විට පමණයි** — ඒක කොහෙද තියෙන්නේ කියන්නෙත් ඔබ තෝරනවා.

## 🇮🇳 தமிழ் சுருக்கம்

AI Arena Chat **உங்கள் தனிப்பட்ட தரவை எதுவும் சேகரிக்கவோ அனுப்பவோ செய்யாது** — எங்களிடம் server-இல்லை. அரட்டைகள், rooms, settings, models அனைத்தும் **உங்கள் போனின் app-private storage**-இல் மட்டுமே இருக்கும். Internet **ஒரே ஒரு காரணத்துக்கு** மட்டும்: நீங்கள் Download அழுத்தும்போது Hugging Face-இல் இருந்து model file பதிவிறக்குவதற்கு. எனவே airplane mode-லும் அரட்டை வேலை செய்யும். Ads/tracking இல்லை. Voice input Android-இன் system speech service-ஐ பயன்படுத்துகிறது (device அமைப்புகளைப் பொறுத்து) — mic பட்டனை பயன்படுத்தாவிட்டால் recording எதுவும் நடைபெறாது. Backup file **நீங்கள் Backup அழுத்தும்போது மட்டுமே** உருவாகும் — அது எங்கே சேமிக்கப்படும் என்பதையும் நீங்களே தேர்வு செய்வீர்கள்.
