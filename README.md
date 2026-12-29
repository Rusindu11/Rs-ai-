# 🌴 GRAND CITY VI — Leonida Mod

A **fan-made, browser-playable open-world game** inspired by Grand Theft Auto VI
(welcome to Leonida / Vila do Sol). Built from scratch with Three.js — no downloads,
no installs. Just open it and play.

> Fan-made tribute made for fun. Not affiliated with Rockstar Games or Take-Two Interactive.

## ▶️ How to play

Serve the folder with any static server and open the page:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

(Or use your platform's live preview.)

## 🎮 Controls

| Key | Action |
|---|---|
| `W A S D` / Arrows | Move / drive |
| `Shift` | Sprint / boost |
| `F` | Enter / exit vehicle (steal traffic cars too!) |
| `Space` | Jump (on foot) · Handbrake (in car) |
| Mouse drag / wheel | Camera orbit / zoom |
| Click | Fire pistol (mind the wanted stars ⭐) |
| `H` | Horn 📯 |
| `R` | Cycle radio station |
| `M` | **MOD MENU** 🛠️ |
| `Esc` | Pause |

Touch devices get a virtual joystick + action buttons automatically.

## 🗺️ The world

- **Procedural neon city** — Downtown, Ocean Beach, Port Leonida, a park with fountain
- **Day/night cycle** starting at golden-hour sunset (17:40), sunrises, neon nights
- Beach with animated ocean, palms, umbrellas, and a **stunt jump ramp** 🏖️
- Traffic AI looping the blocks, pedestrians strolling the sidewalks
- **Pay 'n Spray** garage — $400 washes your wanted level and repairs the car
- Rotating GTA-style **circular minimap**

## ⭐ Missions (story opening)

1. **Meet Malik** at Ocean Beach
2. **Package delivery** downtown
3. **Street race** — 6 checkpoints against the clock ($900)
4. **Grand Theft Auto** — steal Ricky's yellow Comet RS, deliver to Pay 'n Spray
5. **Lay low** at the safehouse — then **free-roam freelance deliveries** forever

## 🚓 Wanted system

Crimes (carjacking, hit & runs, gunfire, stealing the Comet…) earn ⭐ stars.
LSPD cruisers spawn and chase you. Break line of sight to cool down, use the
Pay 'n Spray, or get **BUSTED** if they pin you at low speed. Don't get **WASTED** either.

## 🛠️ MOD MENU (`M`)

Because it wouldn't be a GTA mod without one:

- 💵 +$10,000 · ❤️ heal/armor · ⭐ clear wanted · 😇 **God Mode**
- 🏎️ Spawn Comet RS · 🔧 repair · ✨ neon underglow · 🤪 big-head mode
- 🌅☀️🌇🌙 time presets · 🌧️ rain · ⏩ fast time
- 🚦 traffic density slider · game-speed slider · teleports

## 📻 Radio & sound

All audio is synthesized live with WebAudio — engine growl, sirens, horns,
cash-register *cha-ching*, and 3 stations (synthwave Leonida FM, Beach 98.5 chill,
Rock 103.9). Press `R` to cycle.

## 🧱 Tech

- Three.js (vendored locally in `js/vendor/`, ES modules) — 3D low-poly city, shadows, fog, procedural canvas textures. No CDN dependency, works fully offline once served.
- Vanilla JS + CSS — single `js/main.js`, no build step
- Procedural everything: buildings, cars, people, palms, ocean, radio music

## File map

```
index.html      UI: start splash, HUD, minimap, mod menu, mobile controls
css/style.css   GTA-VI-style sunset UI + HUD styling
js/main.js      The whole game engine
```
