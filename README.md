# RsCraft — Minecraft-Style Modded Sandbox 🚀 (v2.0)

ආයුබොවන්! 👋 මේක browser එකෙන්ම සෙල්ලම් කරන්න පුළුවන්, Minecraft vibe එකෙන් හදපු **voxel sandbox game** එකක් — mod ගොඩක් එක්ක!

> **Play කරන්න:** `index.html` එක serve කරලා (e.g. `python3 -m http.server 5173 --bind 0.0.0.0`) වෙබ් බ්‍රව්සර් එකෙන් විවෘත කරන්න. නැත්නම් GitHub Pages / Vercel වගේ ඕනෑම static host එකකට දාන්න පුළුවන් — build step එකක් ඕනේ නෑ. Game එකේ code එක `index.html` එකේ, Three.js library එක `vendor/` folder එකේ (local, internet ඕනේ නෑ).

## 🎮 Game එක අරන්නේ කොහොමද? (Controls)

| Key | ක්‍රියාව |
|---|---|
| **W A S D** | ඇවිදින්න (Mouse එකෙන් වටේ බලන්න) |
| **Space** | පනින්න / පිහිනන්න / fly-up |
| **Shift** | Sprint (fly කරනකොට පහලට) |
| **Left Click (hold)** | Block කඩන්න / Mob එකට පහර දෙන්න |
| **Right Click (hold)** | Block තියන්න / Bed නිදාගන්න / Chest loot / Furnace smelt UI / කෑම කන්න (අතේ තියෙන Melon/Cake) |
| **1–9 / Mouse Wheel** | Hotbar එකෙන් block එක තෝරන්න |
| **E** | 🎒 Inventory + Crafting + Achievements |
| **F** | 🕊 Fly Mod toggle |
| **M** | 🧪 Mods menu |
| **P** | 📸 Screenshot එකක් ගන්න |
| **F3** | Debug info (XYZ, biome, FPS) |
| **Esc** | Pause menu |

📱 **Mobile:** left joystick එකෙන් ඇවිදින්න, screen එක drag කරලා බලන්න, BREAK / PLACE බොත්තම් පාවිච්චි කරන්න.

## ✨ Features

- 🌍 **Procedural world** — කන්ද, වැව, වෙරළ, හිම කන්ද, ගස්, cactus, වලසුන්... seed එකෙන් ලෝකය වෙනස් වෙනවා
- 🕳 **Caves + underground lava pockets** — පොලොව යට ගුහා හාරලා diamonds හොයාගන්න 💎
- 🏠 **Generated structures** — ගෙයක්, stone tower එකක්, temple එකක්, ලිඳක්... ඇතුලේ chest වල **loot** තියෙනවා 📦
- 🧱 **44+ block වර්ග** — grass, diamond ore, TNT, glass, bookshelf, pumpkin, glowstone, ice, clay, hay bale, melon, bed, chest, cake, torch... හැම එකේම pixel-art texture එක code එකෙන්ම හදපු එකක්
- ⛏ **Break & place** blocks, ඕනෑම තැනකට ගෙවල් හදන්න
- 🏖 **Sand & gravel වැටෙනවා** — යටින් කැඩුවොත් උඩ තියෙන වැලිතිය නැති වෙනවා, පරිස්සමෙන්!
- 💥 **TNT** — fuse එක දාලා පිපිරුණාම ලොකු explosion එකක් (chain reactions එක්ක!)
- 🍀 **Lucky Blocks** — කඩලා බලන්න... 💎 diamond fountain එකක් එනවද, නැත්තම් 💥 TNT rain එකද?
- 🐷 **Mobs** — pigs, sheep, cows, spiders (දවල්ට neutral), creepers (ළඟට ආවොත් පිපිරෙනවා)
- 🧟 **Zombies** — රෑට spawn වෙලා ඔයාව hunt කරනවා (දවල්ට අවුරුස්සෙන් මැරෙනවා 😄). Difficulty: Peaceful/Easy/Normal/Hard
- 🌧 **Weather Mod** — වැස්ස සහ හිම වැස්ස (+ rain sound!) — snow biome වල snow වැටෙනවා ❄️
- 🌅 **Day/night cycle** — සුර්යා, සඳු, තරු, sunset පාට අහස, හතුරු clouds
- 🗺 **Minimap** එක + F3 debug panel එක
- 💾 **Save / Continue + Auto-save** — localStorage එකේ world එක save වෙනවා
- 🏆 **Achievements 17ක්** — diamond හම්බුණාද, ගෙයක් හැදුවද, zombie එකක් මැරුවද... බලන්න E ඔබලා!
- 🎒 **Inventory (E)** + 🔨 **Crafting recipes** (Survival එකේ costs එක්ක)
- ⚔️ **Survival Mode** — gather & craft: mined blocks inventory එකට, hunger system එක, Pickaxe/Sword/Axe tools, stone කඩන්න pickaxe ඕනේ
- 🔥 **Furnace Smelting** — Sand→Glass, Clay→Terracotta, Log→Coal... (fuel යනවා survival වල)
- 💧 **Liquid flow** — placed water/lava ගලා යනවා, waterfalls හැදෙනවා
- 🐉 **Ender Dragon boss** — summon කරලා fight කරන්න, මැරුවොත් +5 Diamond Blocks!
- 🦋 **Butterflies** + ambient life
- 🔊 Synthesized sound effects (external audio files නෑ)

## 🧪 Mods Menu (M ඔබන්න)

Fly 🕊, Jetpack 🚀, Speed Boots ⚡, Mega Jump 🦘, Super Punch ✊, Night Vision 🌙, X-Ray 💎, Rainbow Trail 🌈, Bounce Shoes 🤸, Lucky World 🍀, Weather 🌧, Fast Time ⏰ — plus එකපාරට කරන්න දේවල්: **Diamond Rain**, **TNT Rain**, **🐉 Summon Dragon**, Mob Party, වැස්ස, Screenshot, දවස/රෑ වෙනස් කිරීම...

## ⚔️ Game Modes

Pause menu එකේ **Game Mode** වෙනස් කරන්න පුළුවන්:
- 🎨 **Creative** (default) — unlimited blocks, fly mods... නිදහසේ හදන්න
- ⚔️ **Survival** — blocks කඩලා collect කරන්න, hunger එක manage කරන්න (Melon/Cake කන්න), Pickaxe/Sword/Axe craft කරන්න, Furnace වල smelt කරන්න (fuel යනවා), stone වර්ග කඩන්න pickaxe ඕනේ, hotbar එකේ counts පේනවා

## 🛠 Tech

Single HTML file (`index.html`) + Three.js (WebGL, vendored in `vendor/`). Chunk-based voxel meshing (16×16 chunks, face culling), DDA voxel raycasting, AABB player physics, 3D-noise caves, canvas-generated texture atlas, WebAudio synthesized SFX. No build step.

Made with ❤️ in Sri Lanka 🇱🇰
