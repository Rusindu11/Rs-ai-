# Architecture

Simulation is pure JavaScript (no rendering imports) so it can be unit-tested and ported.

| Module (src/) | Responsibility |
| --- | --- |
| `sim/layout.js` | Procedural city: road graph (directed, left-hand lanes), buildings, POIs |
| `sim/world.js` | Ground height, building collision, roof mantle |
| `sim/carPhysics.js` | Kinematic bicycle model, lateral grip, fuel, speed limits |
| `sim/vehicles.js` | Five vehicle specs and paint options |
| `sim/traffic.js` | Traffic lights, lane-keeping, car following, junction turns |
| `sim/pedestrians.js` | Pavement walking, crossing at WALK, shop visits, pauses |
| `sim/police.js` | Pursuit steering and arrest range |
| `sim/missions.js` | Five main missions, side mission, time limits, checkpoints, progress |
| `sim/economy.js` | Fictional currency, clothing, vehicle purchase, repair and fuel costs |
| `sim/save.js` | Versioned save validation |
| `game.js` | Orchestrates player, vehicles, AI, missions, HUD data, camera |
| `render/*` | Three.js meshes, environment (sun, fog, clouds, rain), characters, vehicles |
| `ui/ui.js`, `index.html`, `style.css` | Menus, HUD, minimap, shops, dialogue, touch layout |
| `input.js` | Keyboard, mouse, touch joystick and buttons |
| `audio.js` | Synthesised engine, sea, siren and horn (Web Audio) |
| `i18n.js` | English and Sinhala strings |

Frame loop: `input.read()` → player or car update → traffic/pedestrian/police AI → interactions →
missions → wanted level → environment → meshes → camera → audio → HUD (10 Hz).

Save: `localStorage` key `ceylon-city-v2-save` (JSON, version 1). Settings: `ceylon-city-v2-settings`.
