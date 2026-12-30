# Engine selection

| Criterion | Unity | Unreal | Godot 4 | **Three.js + Vite (chosen for this build)** |
| --- | --- | --- | --- | --- |
| Android build | Yes (needs Android SDK) | Yes (heavy) | Yes (export templates) | Browser / wrapper (Capacitor, TWA) |
| Windows build | Yes | Yes | Yes | Browser, or Electron/Tauri wrapper |
| Graphics quality ceiling | High | Highest | Medium-high | Medium (WebGL) |
| Mobile performance | Good with tuning | Demanding | Good | Good with LOD/quality tiers |
| Dev speed here | Needs editor | Needs editor | Needs editor | Code-only, testable in CI |
| Works in this sandbox | No (no engine download) | No | No (binary host blocked) | **Yes** (npm + headless Chromium) |

**Decision.** Godot 4 is the best long-term fit for a shared Android + PC open-world game. In this
environment the Godot binary cannot be downloaded (GitHub release hosts are blocked), so an engine
could not be compiled or tested. This prototype therefore uses Three.js with Vite: it is
verifiable here (unit tests plus a headless-browser run), it runs on Windows and Android browsers
today, and its simulation layer is engine-independent so it can be ported to Godot later.

Trade-offs accepted: lower graphics ceiling, no native APK/EXE yet, and no editor-driven
animation or asset pipeline.
