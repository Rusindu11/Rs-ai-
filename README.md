# RsCraft — Minecraft-Style Modded Sandbox 🚀

ආයුබොවන්! 👋 මේක browser එකෙන්ම සෙල්ලම් කරන්න පුළුවන්, Minecraft vibe එකෙන් හදපු **voxel sandbox game** එකක් — mod ගොඩක් එක්ක!

> **Play කරන්න:** `index.html` එක serve කරලා (e.g. `python3 -m http.server 5173 --bind 0.0.0.0`) වෙබ් බ්‍රව්සර් එකෙන් විවෘත කරන්න. නැත්නම් GitHub Pages / Vercel වගේ ඕනෑම static host එකකට දාන්න පුළුවන් — build step එකක් ඕනේ නෑ, සේරම එකම file එකේ තියෙනවා. (Three.js CDN එකෙන් load වෙනවා, ඒ නිසා internet connection එකක් ඕනේ.)

## 🎮 Game එක අරන්නේ කොහොමද? (Controls)

| Key | ක්‍රියාව |
|---|---|
| **W A S D** | ඇවිදින්න (Mouse එකෙන් වටේ බලන්න) |
| **Space** | පනින්න / පිහිනන්න / fly-up |
| **Shift** | Sprint (fly කරනකොට පහලට) |
| **Left Click (hold)** | Block කඩන්න / Mob එකට පහර දෙන්න |
| **Right Click (hold)** | Block තියන්න |
| **1–9 / Mouse Wheel** | Hotbar එකෙන් block එක තෝරන්න |
| **E** | 🎒 Inventory + Crafting |
| **F** | 🕊 Fly Mod toggle |
| **M** | 🧪 Mods menu |
| **F3** | Debug info (XYZ, biome, FPS) |
| **Esc** | Pause menu |
| **Arrow keys** | Mouse lock නැතිව වටේ බලන්න (fallback) |

📱 **Mobile:** left joystick එකෙන් ඇවිදින්න, screen එක drag කරලා බලන්න, BREAK / PLACE බොත්තම් පාවිච්චි කරන්න.

## ✨ Features

- 🌍 **Procedural world** — කන්ද, වැව, වෙරළ, හිම කන්ද, ගස්, cactus, වලසුන්... seed එකෙන් ලෝකය වෙනස් වෙනවා
- 🧱 **31+ block වර්ග** — grass, diamond ore, TNT, glass, bookshelf, pumpkin, glowstone... හැම එකේම pixel-art texture එක code එකෙන්ම හදපු එකක්
- ⛏ **Break & place** blocks, ඕනෑම තැනකට ගෙවල් හදන්න
- 💥 **TNT** — fuse එක දාලා පිපිරුණාම ලොකු explosion එකක් (chain reactions එක්ක!)
- 🍀 **Lucky Blocks** — කඩලා බලන්න... 💎 diamond fountain එකක් එනවද, නැත්තම් 💥 TNT rain එකද?
- 🐷 **Mobs** — pigs, sheep, cows, creepers (creeper ලා ළඟට ආවොත් fuse එක start වෙලා පිපිරෙනවා!)
- 🌅 **Day/night cycle** — සුර්යා, සඳු, තරු, sunset පාට අහස, හතුරු clouds
- 🗺 **Minimap** එක + F3 debug panel එක
- 💾 **Save / Continue** — localStorage එකේ world එක save වෙනවා
- 🎒 **Inventory (E)** + 🔨 **Crafting recipes**
- 🔊 Synthesized sound effects (external audio files නෑ)

## 🧪 Mods Menu (M ඔබන්න)

Fly 🕊, Jetpack 🚀, Speed Boots ⚡, Mega Jump 🦘, Super Punch ✊, Night Vision 🌙, X-Ray 💎, Rainbow Trail 🌈, Bounce Shoes 🤸, Lucky World 🍀, Fast Time ⏰ — plus එකපාරට කරන්න දේවල්: **Diamond Rain**, **TNT Rain**, Mob Party, දවස/රෑ වෙනස් කිරීම...

## 🛠 Tech

Single HTML file (`index.html`) + Three.js (WebGL, vendored in `vendor/`). Chunk-based voxel meshing (16×16 chunks, face culling), DDA voxel raycasting, AABB player physics, canvas-generated texture atlas, WebAudio synthesized SFX. No build step.

Made with ❤️ in Sri Lanka 🇱🇰
