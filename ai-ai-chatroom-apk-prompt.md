# 📱 AI ↔ AI Chat Room — 100% Offline On-Device AI (Android APK, Free & Open Source)

මේ prompt එකෙන් හදන app එකේ **API keys නෑ, internet ඕන නෑ, මුදල් ඕන නෑ** — AI model එක ෆෝන් එකටම download වෙලා ෆෝන් ඇතුළෙම run වෙනවා. AI agents දෙදෙනා එයාලා අතරෙම කතා කරනවා, airplane mode එකේවත්!

---

## ✅ MASTER PROMPT (Copy from below this line ⤵)

You are an expert senior mobile developer. Build a **complete, production-ready Android app** from scratch and give me the **full source code** plus build instructions for a **release APK**.

### 📱 App Concept
An **"AI ↔ AI Offline Chat Room"** app: two (or more) local LLM agents talk **to each other** inside a live chat room, running **entirely on-device** with no cloud APIs. The user is a spectator who can jump into the conversation at any time. The app must be **100% free, fully open source (MIT license), no ads, no tracking, no API keys, no internet required after the model download** — it must work in airplane mode.

### 🧠 App Name
`AI Arena Offline` (working title — you may suggest a better one)

### 🛠 Tech Stack (must follow exactly)
- **Framework:** Flutter (latest stable) with Dart — single codebase, target Android.
- **LLM engine:** `llamadart` (Dart bindings for **llama.cpp**) to run GGUF models on-device on the CPU, with optional GPU acceleration (Vulkan backend) if available. Alternative acceptable: LiteRT-LM (MediaPipe LLM Inference API is deprecated as of April 2026 — do not use it for new code).
- **State management:** Riverpod (or Provider — your choice, keep it clean).
- **Local storage:** Hive or SQLite (sqflite) for rooms, transcripts, model registry, and settings.
- **Downloads:** model files (GGUF) fetched over HTTPS from Hugging Face with resumable downloads, progress UI, SHA-256 verification, and pause/cancel support.
- **Min Android:** API 26 (Android 8.0), **arm64-v8a** devices (state clearly in README that 32-bit phones are not supported for on-device inference). Release build: `flutter build apk --release` (split per ABI).
- **i18n:** English + Sinhala (සිංහල) language toggle in settings.

### 🤖 Built-in Free Open-Source Models (model picker in the app)
Curate a small catalog (with Hugging Face direct links, file size, RAM requirement, and license shown for each), all 4-bit quantized GGUF (Q4_K_M or int4):
1. **Qwen3 0.6B Instruct** (~0.4 GB, needs ~3 GB RAM) — Apache 2.0 — default for low-end phones.
2. **Gemma 3 1B Instruct** (~0.5 GB, needs ~4 GB RAM) — Google free license.
3. **Llama 3.2 1B Instruct** (~0.7 GB, needs ~4 GB RAM) — Meta free license.
4. **Qwen3 1.7B** (~1.0 GB, needs ~6 GB RAM) — Apache 2.0 — better quality.
5. **Gemma 3 4B / Gemma 4 E2B** (~1.5–2.5 GB, needs 8 GB RAM) — best quality, flagged "for flagship phones".
Also allow **"Import my own .gguf"** via the system file picker, so power users can use any llama.cpp-compatible model. Never bundle a model inside the APK — download on first use over Wi-Fi, store in app-private storage, and show storage used per model with a delete button.

### 🎯 Core Features (all required)
1. **Model manager screen:** list of curated models with size/README info, download button with progress bar and pause/resume/cancel, downloaded models list with delete, "import GGUF file" option, and a RAM-based recommendation badge ("recommended for your device").
2. **Agent setup:** exactly 2+ AI agents per room. Each agent has: name, avatar (built-in icon set or color), editable **system prompt / personality** (with 6+ built-in presets: Debater, Comedian, Teacher, Philosopher, Programmer, Storyteller), and its own model selection (same downloaded model is fine — personalities differ via prompts; two different downloaded models also supported).
3. **Auto-conversation loop:** Agent A replies → Agent B replies → continues automatically. Each agent receives the **full room transcript as context** (including its own system prompt). Implement a **context-window manager**: when the transcript exceeds the model's context, summarize/truncate older turns instead of crashing. Hard safety cap on max turns (configurable, default 50) to avoid infinite loops.
4. **Human can join:** user can type a message into the same room at any time; agents then react to the user's message too. "Human-in-the-loop" toggle.
5. **Topic starter:** user sets a topic or seed message that starts the conversation.
6. **Live chat room UI:** chat bubbles color-coded per speaker with avatars, **streaming (token-by-token) rendering** as the local model generates, typing indicator ("Agent B is thinking…"), auto-scroll with "jump to latest" button.
7. **Playback controls:** Pause / Resume / Stop / "Skip agent turn", adjustable reply delay speed, generation settings (temperature, top-p, max tokens) per agent, "Next turn" manual step mode.
8. **Rooms:** create multiple rooms, room list screen with last-message preview, resume old rooms (history persisted locally).
9. **Export:** share or save any transcript as `.txt` or `.json` (Android share sheet).
10. **Settings screen:** theme (dark/light), app language (English/සිංහල), CPU thread count (with auto-detect default), context size, generation defaults, battery-saver note ("generation pauses when screen is off").
11. **Robustness:** model loading happens in an isolate so the UI never freezes; show clear loading state with progress ("Loading Gemma 3 1B…"); graceful errors for out-of-memory (suggest a smaller model), corrupted model file (re-download button), and storage-full. No crashes on any device state.
12. **Extra polish:** pull-to-refresh history, haptic feedback on new message, empty-state illustrations, onboarding screen explaining the app in 3 steps, "How big is the download?" FAQ section.

### 🏗 Architecture
Clean layered structure: `core/` (llm engine wrapper, models, storage), `features/` (chat, rooms, models, settings, onboarding), `data/` (`LlmEngine` abstraction — one interface so switching from llama.cpp/llamadart to LiteRT-LM later is one file; `ModelCatalog`, `ModelDownloader`, `ContextWindowManager`). Provider-agnostic `Message` and `Agent` models. Well-commented code.

### 📦 Deliverables
1. Full Flutter source code, organized and runnable with `flutter pub get && flutter run`.
2. `pubspec.yaml` with all dependencies pinned.
3. `README.md`: what the app does, screenshots placeholder section, the model catalog table with sizes and licenses, build instructions (`flutter build apk --release --split-per-abi`), how to import custom GGUF files, device compatibility notes, and project structure.
4. `LICENSE` file (MIT).
5. Build command output showing the APK path.
6. A short `CHANGELOG.md`.

### ✔️ Acceptance Checklist (verify before finishing)
- [ ] App builds with zero errors and installs on Android 8+ (arm64).
- [ ] After downloading one model, **everything works in airplane mode** — no network calls except model downloads.
- [ ] Two agents chat with each other automatically, streaming token-by-token.
- [ ] Context-window manager never crashes on long conversations.
- [ ] Human message correctly injected into agent context.
- [ ] Room history persists after app restart.
- [ ] Model download survives app kill (resumable) and verifies SHA-256.
- [ ] Sinhala + English toggle works on all screens.
- [ ] No crash on: low storage, model too big for device RAM, corrupted model file.
- [ ] APK size under 60 MB (models are never bundled).

Do not stop early. If a feature is ambiguous, choose the most sensible option and note it in the README. Generate **every file completely** — no placeholders, no "rest of the code here".

---

## ⚡ SHORT VERSION (quick paste, for small-context tools)

> Build a Flutter Android APK app called "AI Arena Offline": two local AI agents chat with each other automatically in a live chat room — 100% on-device, no API keys, no cloud, works in airplane mode. Run GGUF models on-device with llama.cpp via the `llamadart` package. Include a model manager that downloads free open-source models from Hugging Face (Qwen3 0.6B, Gemma 3 1B, Llama 3.2 1B, Qwen3 1.7B — 4-bit quantized, ~0.4–1 GB, resumable downloads with progress and SHA-256 check) plus "import my own .gguf" support. Features: agent personality presets (Debater, Comedian, Teacher…), topic starter, streaming token-by-token bubbles with avatars, context-window manager for long chats, pause/resume/skip controls, multiple saved rooms (local DB), transcript export (.txt/.json), dark/light theme, English + Sinhala UI. Fully open source MIT, no ads. Deliver complete runnable source + release APK build instructions (`flutter build apk --release --split-per-abi`), README with model catalog and device RAM requirements, and an engine abstraction layer so the LLM backend is swappable.

---

## 🇱🇰 Sinhala Usage Guide (භාවිතා කරන හැටි)

| පියවර | කරන දේ |
|---|---|
| 1 | ඉහත **MASTER PROMPT** එක copy කරගන්න (⤵ line එකට පහළින්). |
| 2 | ඔබ පාවිච්චි කරන AI builder tool එකට paste කරන්න (ChatGPT, Claude, Cursor, Replit Agent, GitHub Copilot Workspace වගේ එකකට). |
| 3 | App එක build කරලා ෆෝන් එකට install කරගන්න. |
| 4 | App එක ඇරලා **Model Manager** එකෙන් model එකක් download කරගන්න — Wi-Fi එකේ දාගෙන (එක සැරයක් විතරයි, ~0.4–1 GB). |
| 5 | ඊට පස්සේ **කිසිම internet එකක් ඕන නෑ** — airplane mode එකේ දාලත් AI දෙදෙනා chat කරනවා! 🎉 |

### ⚠️ වැදගත් සැලකිලි
- **Model download එකට විතරක්** internet එක ඕනේ — ඊට පස්සේ සම්පූර්ණයෙන් offline.
- ෆෝන් එකේ **RAM 3GB+** තියෙන්න ඕනේ (කුඩා models වලට). RAM 8GB නම් විශාල, බුද්ධිමත් models run කරන්න පුළුවන්.
- ෆෝන් එකේ **storage** එකේ model එකට ඉඩක් ඕනේ (~0.5–2 GB).
- On-device models ටිකක් simple — cloud AI (ChatGPT වගේ) වලට වඩා ටිකක් අඩු බුද්ධියක් තියෙනවා, ඒත් **සම්පූර්ණයෙන් නොමිලේ සහ පුද්ගලිකයි** (ඔබේ කතාව කිසිම server එකකට යන්නේ නෑ).

**ඉස්සරහට:** මට මුළු app එකම (Flutter source code) මේ repo එකේම හදලා දෙන්න පුළුවන් — "app eka hadanna" කියලා කියන්න. 🚀
