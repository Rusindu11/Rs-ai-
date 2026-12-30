# 🌴 GRAND CITY VI — Leonida Mod

A **fan-made, browser-playable open-world game** inspired by Grand Theft Auto VI
(welcome to Leonida / Vila do Sol). Built from scratch with Three.js — no downloads,
no installs. Just open it and play.

> **v2.0 — "10-Day Expansion" update.** This second pass massively grows the game:
> dual protagonists, flyable helicopter + boats, swimming & islands, weapon wheel,
> gun/clothing/food/custom shops, buyable businesses, store robberies, taxi fares,
> a working phone, photo mode, 30 hidden packages, achievements and full save/continue.

> Fan-made tribute made for fun. Not affiliated with Rockstar Games or Take-Two Interactive.

## 🆕 v3.0 — "5-Day Sprint" update

Story chapters 5–8: **Hot Wheels** (steal the port van), **Business War** (timed
3-business cash run), **Skyline** (Maverick delivery to Isla Seca) and **Rival
Racer** (beat Vex's purple Comet AI over 6 checkpoints), then endless freelance.

Driving feel: **nitro** boost with flame exhausts, **drift scoring** with skid
marks + tire smoke, and a speedo nitro gauge. World events: **cash drops** with
gold beams, **LSPD roadblocks** at 3+ stars, and **stunt rings** to smash for
cash. Store cars in your **Pay 'n Spray garage** (Customs menu, max 4) and
retrieve them later. Sky polish: **stars, sun & moon sprites**, pedestrians
head home at night, and a **map zoom** (`Z`). Lucia/Jason gain perks
(**+10% cash** / **−15% damage**), plus a persistent **score** with a local
leaderboard in the phone (`P`). Optional **Supabase cloud leaderboard**:
see `supabase/gc6_leaderboard.sql`.

> Sprint managed in Linear (project "Grand City VI — Leonida Mod", issues
> RSP-5/6/7). V2 saves auto-migrate (old free-roam → new chapter 9).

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
| `W A S D` / Arrows | Move / drive (boat: throttle+steer · heli: W climb, S descend) |
| `Shift` | Sprint / boost (cars burn nitro ⚡ — grab blue canisters!) |
| `Space` + steer (driving) | Handbrake drift — bank points & cash 🌀 |
| `Z` | Minimap zoom toggle 🗺️ |
| `F` | Enter / exit vehicle (steal traffic cars, boats & the Maverick!) |
| `E` | Shop / interact (pads on the ground) |
| `TAB` | Switch between **Lucia & Jason** 👥 |
| `P` | Phone 📱 (taxi, bribes, deliveries, business income, stats) |
| `1–5` / `Q` | Weapons: fists · pistol · SMG · shotgun · sniper |
| `Space` | Jump (on foot) · Handbrake · heli brake |
| Mouse drag / wheel | Camera orbit / zoom |
| Click | Attack / fire current weapon (mind the wanted stars ⭐) |
| `H` | Horn 📯 |
| `R` | Cycle radio station |
| `C` | Photo mode 📸 (save PNG screenshots!) |
| `M` | **MOD MENU** 🛠️ |
| `Esc` | Pause / close panels |

Touch devices get a virtual joystick + action buttons automatically.

## 🗺️ The world

- **Procedural neon city** — Downtown, Ocean Beach, Port Leonida with container cranes,
  **Vila do Sol Intl Airport** (runway + tower + flyable Maverick 🛠️ landing pad),
  **Leonida Stadium**, and a park with fountain
- **Islands offshore** — *Isla Seca* & *Cayo Perla*: swim out or take a boat 🚤,
  each hiding a treasure package worth $100
- **Day/night cycle** starting at golden-hour sunset (17:40), random rainy mornings,
  sunrises and neon nights — street lamps, searchlights and signs glow after dark
- Traffic AI carving the blocks, pedestrians (who run from gunfire 🚨), and **Jason** —
  your partner who follows you everywhere until you TAB-switch into him
- **Pay 'n Spray** garage — $400 washes your wanted level; customs shop does custom
  resprays, neon kits and engine upgrades
- Rotating GTA-style **circular minimap** with shop icons, packages, police and taxi markers

## ⭐ Missions (story opening)

1. **Meet Malik** at Ocean Beach
2. **Package delivery** downtown
3. **Street race** — 6 checkpoints against the clock ($900)
4. **Grand Theft Auto** — steal Ricky's yellow Comet RS, deliver to Pay 'n Spray
5. **Lay low** at the safehouse — then **free-roam freelance deliveries** forever

Plus side work everywhere: **taxi fares** (🚕 rank), **store robberies** (🏪 24/7),
**30 hidden packages** 📦 scattered city-wide, stunt jumps off the beach ramp ($250),
and swimming to the islands.

## 👥 Two protagonists

**Lucia** and **Jason** are both in the world at all times. The partner follows you on
foot, rides shotgun in your car, and waits by the boat. Press `TAB` to switch and play
as the other one — GTA VI style. Each can visit the clothing shop for fresh outfits.

## 🔫 Weapons & shops

Walk (or drive) onto a glowing pad and press `E`:

- **🔫 Ammu-Nation** — Micro SMG ($1,200), Pump Shotgun ($1,800), Sniper ($3,500),
  ammo restocks, body armor. Keys `1–5`/`Q` swap weapons. Fists count too 👊
- **👗 Canvas & Co.** — outfits for the whole crew
- **🍔 Burger Shot** — burgers, medkits, vests
- **🎨 Pay 'n Spray Customs** — repairs, resprays, neon underglow kits, engine upgrades
- **🏠 Businesses** — Beach Motel ($4k), Downtown Garage ($7.5k), Port Warehouse ($12k)
  earn passive income; collect via phone or on-site, sleep till sunrise, or sell

## 🚓 Wanted system

Crimes (carjacking, hit & runs, gunfire, robberies…) earn ⭐ stars.
LSPD cruisers chase you — and at **4+ stars a police helicopter** with searchlight
tracks you from above 🚁. Break line of sight to cool down, bribe a cop by phone
($600/star), use Pay 'n Spray, or get **BUSTED**. Don't get **WASTED** either.

## 📱 Phone, photo mode & saves

- **Phone (`P`)** — call a taxi ($60), bribe the law ($600★), get a Comet ($750) or a
  Maverick helicopter ($1,000) delivered, collect business income, read the chaos you've caused
- **Photo mode (`C`)** — freeze time, orbit/zoom for the perfect Leonida sunset shot, save PNG
- **Save/Continue** — progress autosaves every 20s (money, missions, weapons, packages,
  businesses, outfits…). Use **CONTINUE SAVE** on the start screen to jump back in
- **Achievements** 🏆 — 12 unlocks from *Grand Theft Auto* to *Package King*, tracked in the phone

## 🛠️ MOD MENU (`M`)

Because it wouldn't be a GTA mod without one:

- 💵 +$10,000 · ❤️ heal/armor · ⭐ clear wanted · 😇 **God Mode**
- 🏎️ Spawn Comet RS · 🚁 Maverick · 🚤 Speedboat · 🔫 all weapons · 🔧 repair
- ✨ neon underglow · 🤪 big-head mode (both heroes!)
- 🌅☀️🌇🌙 time presets · 🌧️ rain · ⏩ fast time
- 🚦 traffic density slider · game-speed slider
- 📍 teleports: Beach, Downtown, Airport, Island

## 🚗 Vehicles

Comet RS, Banshee Venom, Sabre Muscle, Surano Sedan, Patriot SUV, Rumpo Van,
Phantom Truck, Taxi — plus the **Speeder Boat** (moored at Ocean Beach) and the
flyable **Maverick helicopter** (airport pad, phone delivery, or mod menu).
Damage smokes, burns, and can explode. Watch the landing… and the rotor wash.

## 📻 Radio & sound

All audio is synthesized live with WebAudio — engines, rotor wash via engine pitch,
sirens, horns, gunfire per-weapon, the police chopper warning, cash-register
*cha-ching*, and 3 stations (synthwave Leonida FM, Beach 98.5 chill, Rock 103.9).
Press `R` to cycle.

## 🧱 Tech

- Three.js (vendored locally in `js/vendor/`, ES modules) — 3D low-poly city, shadows,
  fog, procedural canvas textures. No CDN dependency; works fully offline once served
- Vanilla JS + CSS — no build step, no framework
- Procedural everything: buildings, cars, boats, helicopters, people, palms, ocean, radio music
- `localStorage` save games (v2 schema)

## File map

```
index.html      UI: start splash, HUD, minimap, mod menu, phone, shops, photo mode, mobile controls
css/style.css   GTA-VI-style sunset UI + HUD / panel styling
js/main.js      The whole game engine (world, physics, missions, police, shops, phone, saves)
js/vendor/      Vendored Three.js r160 (no network needed)
```
