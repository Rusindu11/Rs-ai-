# Changelog

## 1.4.0 - 2026-12-26

- 🛡️ In-app privacy policy screen (Settings → Privacy policy) in English, සිංහල and தமிழ், plus PRIVACY_POLICY.md in the repository — required groundwork for a future Play Store listing.

## 1.3.0 - 2026-12-26

- 📦 Model catalog expanded from 5 to 9 verified entries: added SmolLM2 1.7B (~1.1 GB), SmolLM3 3B (~1.9 GB, newest HuggingFace release), Llama 3.2 3B (~2.0 GB) and Qwen3 4B (~2.5 GB, best on-device quality). All files verified against Hugging Face.

## 1.2.0 - 2026-12-26

- 🧠 Long-chat memory: every 10 turns, older messages are folded into a rolling summary (on-device) so agents keep key facts in long chats. Toggle in Settings, 📝 marker shown in chat, history keeps the summary.
- 💾 Backup & restore: export all rooms (agents + transcript + memory) as a JSON file via the share sheet, restore later and merge duplicates by room id.
- 🔍 Room search: filter rooms by title, agent names, or message text from the home screen.
- 📳 Haptic feedback when an agent finishes a reply; Stop also mutes on-device TTS.
- 🏷 Room list badges for story mode (📖) and moderator (⚖️) rooms.

## 1.1.0 - 2026-12-26

- 🎤 Voice pack: on-device TTS reads agent replies aloud (toggle in chat/settings) and voice input via the mic button (speech_to_text). RECORD_AUDIO permission added.
- ⚖️ Moderator: optional referee agent reviews the debate every 6 turns and announces the current winner (gold-styled messages).
- 📖 Story mode: agents co-write a collaborative story instead of debating.
- 🎲 Topics library: 10 built-in conversation starters + surprise-topic dice, localized in EN/සිංහල/தமிழ்.
- 🌍 Tamil (தமிழ்) UI language added.
- 🎨 Custom launcher icon + splash screen applied by the CI patch script.
- 🚀 CI now updates a login-free `latest` prerelease with the APK on every push; `v*` tags create stable releases.

## 1.0.0 - 2026-12-26

First release.

- Two (or more) on-device AI agents chat with each other automatically in a live chat room.
- Model manager: download free open-source GGUF models (SmolLM2 135M, Qwen3 0.6B/1.7B, Gemma 3 1B, Llama 3.2 1B) with progress, or import your own .gguf file.
- Streaming token-by-token chat bubbles, per-agent colors and avatars.
- 6 persona presets (Debater, Comedian, Teacher, Philosopher, Programmer, Storyteller) + custom system prompts.
- Human can join the chat at any time.
- Playback controls: start, pause, resume, stop, skip turn, reply delay, turn cap.
- Multiple rooms, persisted locally; transcript export via share sheet (.txt content).
- Dark/light/system theme. English + Sinhala (සිංහල) UI.
- Offline demo mode (scripted agents) when no model is downloaded.
- GitHub Actions workflow builds the release APK automatically.
