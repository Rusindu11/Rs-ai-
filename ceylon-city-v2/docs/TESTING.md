# Testing report (prototype 0.1.0)

## Automated unit tests — `npm test`
41 tests, all passing (`node --test`):
- Car physics: throttle, top speed, braking, steering direction, left-hand drift, fuel, handbrake, acceleration comparison.
- Layout: 5×5 grid connectivity, no buildings in road corridors, POIs inside bounds and on land, deterministic seed.
- Traffic: signal phases never both green, left-lane position, stop at red, clearing a junction on green, car following gap, nearest-road snapping.
- World: ground and sea floor, wall collision, roof passthrough, roof standing height, mantle detection.
- Missions: on-foot vs vehicle objectives, taxi pickup needs E, time-limit failure and restart, port driving mission, ordered speed gates, save/load of progress, next-mission progression.
- Economy and save: starting funds, overspend refusal, clothing purchase, vehicle ownership, repair cost, save validation.

Two bugs were found by these tests and fixed: cars ran red lights once inside the 5 m stop zone, and a
checkpoint time limit applied only to the first gate.

## Browser smoke test (headless Chromium, software WebGL)
- Production build loads with **no console errors or page errors**.
- Main menu shows; "Continue" is correctly disabled with no save.
- New Game starts: city renders, HUD, minimap, mission box, HP/stamina, touch controls visible.
- Traffic (14 cars) and pedestrians (22) spawn; mission 1 is active.

Not yet verified: real GPU frame rate, Android devices, touch input on hardware, audio output,
gameplay beyond the start (driving, police chase, arrest, shops), and long play sessions.
Software rendering in the test sandbox runs far below real-time, so no performance numbers are claimed.

## Not tested
Windows installer, Android APK (no Android SDK in this environment), controller support.
