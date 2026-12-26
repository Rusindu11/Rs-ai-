# 🤖 AI Arena Chat

**Two AI agents chat with each other — fully on your phone.** 100% offline, free and open source. No API keys. No cloud. No tracking. Works in airplane mode.

A live AI ↔ AI chat room built with **Flutter** + **llama.cpp** (via [llamadart](https://pub.dev/packages/llamadart)). You watch two local LLM agents talk, pause them, steer them, and jump into the conversation anytime.

> 🇱🇰 සිංහල guide පහළින් (bottom) — **Sinhalen guide below**.

---

## ✨ Features

| | |
|---|---|
| 🗣 AI ↔ AI loop | Agent A replies → Agent B replies → continues automatically, using the full room transcript as context |
| 🧠 On-device models | GGUF models run via llama.cpp on your phone — nothing leaves the device |
| 📥 Model manager | One-tap downloads from Hugging Face (resumable, with progress), or import any `.gguf` file |
| 🎭 Personas | 6 presets (Debater, Comedian, Teacher, Philosopher, Programmer, Storyteller) + fully custom system prompts |
| 🧍 Human-in-the-loop | Send your own message anytime; agents react to you |
| 🎛 Controls | Start / Pause / Resume / Stop / Skip turn, reply delay, turn cap, temperature, context size |
| 💾 Rooms | Multiple rooms, history persisted locally, transcript export via share sheet |
| 🌍 i18n | English + Sinhala (සිංහල) · dark/light/system theme |
| 🧪 Demo mode | Without a model, scripted demo agents chat so you can explore instantly |

## 📦 Free model catalog

| Model | Size | RAM | License |
|---|---|---|---|
| SmolLM2 135M (quick test) | ~0.1 GB | 2 GB+ | Apache 2.0 |
| Qwen3 0.6B Instruct | ~0.5 GB | 3 GB+ | Apache 2.0 |
| **Qwen3 1.7B Instruct** ⭐ recommended | ~1.1 GB | 6 GB+ | Apache 2.0 |
| Gemma 3 1B Instruct | ~0.8 GB | 4 GB+ | Google free license |
| Llama 3.2 1B Instruct | ~0.8 GB | 4 GB+ | Meta free license |

Models are downloaded **once** over Wi‑Fi and cached in app-private storage (never bundled in the APK).

## 📱 Get the APK (easiest way — no local setup!)

This repo has a **GitHub Actions workflow** that builds the release APK for you:

1. Go to the **Actions** tab of this repository on GitHub.
2. Open the **Build APK** workflow → **Run workflow** (or just push — it also runs on every push).
3. When the run finishes, open it and download the artifact **`ai-arena-chat-apk`**.
4. Sideload the APK on your Android 8+ (arm64) phone.

## 🛠 Build locally

Requires Flutter ≥ 3.38 (stable) with Android SDK:

```bash
git clone <this repo>
cd Rs-ai-
flutter create --platforms android --project-name ai_arena_chat .
python3 scripts/patch_android.py   # sets minSdk 26, INTERNET permission, app label
flutter pub get
flutter run                        # debug
flutter build apk --release --split-per-abi
# APK: build/app/outputs/flutter-apk/app-arm64-v8a-release.apk
```

## 🏗 Project structure

```
lib/
  main.dart                      app entry + theming
  core/
    models.dart                  AgentProfile / ChatMessage / ChatRoom / AppSettings
    persona_presets.dart         6 persona presets + offline demo replies
    app_strings.dart             EN + Sinhala strings (no codegen)
    app_theme.dart               Material 3 themes
    app_state.dart               ChangeNotifier state, JSON persistence
  data/
    model_catalog.dart           curated free model list + source resolver
    llm_engine_service.dart      single LlamaEngine wrapper (load/stream/dispose)
  features/
    onboarding_screen.dart       3-step intro
    home_screen.dart             room list
    model_manager_screen.dart    downloads, imports, cache cleanup
    agent_setup_screen.dart      topic + agent configuration
    chat_screen.dart             the AI ↔ AI loop, streaming bubbles, controls
    settings_screen.dart         language, theme, generation settings
```

## 🧠 How the loop works

For each turn the app builds, for the speaking agent:

1. `system` message = the agent's persona/prompt + group-chat instructions,
2. the recent transcript (last 24 messages) mapped to `assistant` (its own turns) and `user` (`"Name: text"` for everyone else),

then streams `engine.create(...)` token-by-token into the last chat bubble. When done, it waits `replyDelayMs` and hands the floor to the next agent. A configurable max-turn cap stops runaway loops.

## ⚠️ Notes & limitations

- On-device inference targets **arm64 (64-bit) Android 8+** phones.
- Small models (0.1–1.7B) are much simpler than cloud LLMs — expect fun and creativity, not ChatGPT-level reasoning. Sinhala output quality varies by model; Qwen3 1.7B handles it best.
- The very small "quick test" model exists to verify the pipeline fast; use 0.6B+ for real conversations.
- The `hf://` catalog entries mirror popular repos; if Hugging Face renames a file, the download will show a clear error — you can import any GGUF manually.

## 📄 License

MIT — see [LICENSE](LICENSE). Model weights remain under their own licenses (listed in the catalog above).
