# CEYLON CITY V2 — prototype

*Experience Sri Lanka Without Limits.*

A playable **prototype** of a Sri Lankan open-world 3D game: a procedural Colombo district with
left-hand traffic, traffic lights, pedestrians, police pursuit, five vehicles, a clothing shop and garage,
five main missions plus a side mission, day/night and weather, English and Sinhala UI, save/load,
and touch + keyboard controls.

See `docs/` for the engine decision, architecture, testing report and roadmap.

## Run

```bash
cd ceylon-city-v2
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests for physics, traffic, missions, world, economy, save
npm run build      # production build into dist/
npm run preview    # serve dist/ on :4173
```

## Controls

| Action | PC | Android (touch) |
| --- | --- | --- |
| Move / drive | WASD or arrows | Left joystick |
| Run (on foot) | Shift | RUN |
| Jump / climb wall (near wall, in air) | Space | JUMP |
| Handbrake (in car) | Space | BRK |
| Enter / exit vehicle, talk, use shops | E | E |
| Horn | H | HRN |
| Camera (first-person in car) | C | CAM |
| Look around | Drag mouse / wheel to zoom | Drag right side of screen |
| Map | M | MAP |
| Pause | Esc | ≡ |

## Scope

Built in this prototype: one Colombo district (about 900 m × 900 m), 5 vehicle types, 5 main
missions, 1 side mission, clothing and garage economy, police wanted levels and arrests, save/load.

Not built yet: Negombo, Kandy, Galle, Kurunegala, Nuwara Eliya, Anuradhapura and Ella; trains,
airports, bus and truck vehicles; real 3D art and recorded soundtrack; Android APK and Windows
installer packaging. See `docs/ROADMAP.md`.
