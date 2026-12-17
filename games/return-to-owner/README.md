# RETURN TO OWNER — 3D Study 05
An Elsweyr Original by Empire of Dirt. Work-in-progress prototype; not a production release.

## Play
Open the separately supplied `RETURN-TO-OWNER-3D-v0.5.html` in an ordinary desktop browser. Internet access to jsDelivr, WebGL 2 and WebAssembly are required. For the modular project, serve this directory over HTTP (e.g. `python -m http.server 8080` from this directory) and open localhost:8080. The original 2D release remains available at classic.html after deployment.

- WASD or arrow keys: camera-relative movement.
- Hold Space: return the nearest object automatically.
- Tap click: aimed single shots build a precision chain on actual hits. Hold click: aimed full auto at its normal rate. Touch left half to move and right half to aim/tap. A short one-shot input buffer preserves quick clicks between physics steps.
- Mouse wheel, +/− keys or the toolbar zoom controls: 85–185% orthographic zoom. The camera follows the avatar more closely at higher zoom; click the percentage to reset to 100%.
- Precision: base 300 RPM, third consecutive manual tap hit starts a +37.5 RPM bonus per successive hit, doubling to 600 RPM after ten consecutive hits. A missed tap or 4.5 active seconds without a successful tap resets the chain. A held burst grants credit only for the initial deliberate click, not its subsequent automatic shots. Held and Space firing do not use the earned multiplier. Precision stacks with Script Boost up to a hard 1080 RPM average simulation cadence. No bonus points are awarded for precision. The HUD reports tap RPM, tap accuracy and the current hit chain.
- Escape: pause/resume. Reset aborts the run.
- Score increases when you return objects; large objects split into two physically simulated smaller objects. Three collision hits end the run, and waves accelerate, with a capped increase in spawn velocity, homing acceleration and maximum pursuit speed through wave 11. A seven-second intermission follows every cleared wave. The player can reposition and collect unclaimed power-ups; no objects or pickups spawn, no damage is applied, and the active gameplay and power-up countdowns freeze until the next wave. Pausing also freezes the intermission countdown.
- Walk over holographic pickup markers to collect them. First drop after 4.5 seconds; a shuffled deck introduces all four types, then repeats. Subsequent drops occur every 9–13 active seconds at wave 1, scaling to 6–8 seconds at wave 11. Newly cleared waves also accelerate the next drop. At most two pickups exist simultaneously; each expires after 15 seconds. All effects freeze while paused and clear on reset.
- SCRIPT BOOST: 2.5× return rate for 8–12 seconds (wave-scaled), stackable with precision up to 1080 RPM.
- PARCEL SHIELD: collision damage protection for 8–12 seconds (wave-scaled); physical contacts remain active.
- REGION RETURN: instant pulse returns one tier of up to 6–10 nearby prims within 7–9.5 arena units (wave-scaled), otherwise +80 points.
- INTEGRITY PATCH: recover one life up to three; +120 points at full integrity.
- DETAIL reduces internal resolution and disables shadow mapping in LOW mode.
- CHAOS toggles cosmetic SL system notices. SFX is optional.
- A local, alias-based top five appears after completed runs. This is not a shared or verified leaderboard; local-file storage behavior is browser-dependent.

## Technology and architecture
Three.js 0.164.1 renders WebGL geometry, procedural textures, lights, shadows, and an orthographic camera. Rapier 3D compatibility package 0.19.3 simulates rigid bodies, collision contacts, raycasts, floor/wall interaction and child-object momentum. Cosmetic beam/debris visuals use bounded pools. Simulation steps at 60 Hz with a capped catch-up accumulator. The assets are original, generated procedurally and do not borrow external game artwork. The 24 × 17-unit flat sandbox retains the earlier collision geometry. A deterministic low-poly mainland mesh, grass/dirt canvas texture, neighboring plywood prim builds, water and parcel boundary visualization surround it; decoration does not obstruct the physical playfield.

- `src/core.mjs`: input, fixed timestep, local records and shared helpers.
- `src/difficulty.mjs`: one bounded pursuit and power progression profile, capped at wave 11.
- `src/powers.mjs`: bounded pickup placement, shuffled drop deck, collection and duration rules.
- `src/sandbox.mjs`: deterministic terrain and texture generation, outside-parcel decoration, camera fitting and zoom.
- `src/precision.mjs`: bounded manual hit-chain and firing-rate calculation.
- `src/physics.mjs`: authoritative Rapier simulation, wave logic and returns.
- `src/renderer.mjs`: rendering and visual effects.
- `src/app.mjs`: UI, dependency loading, state integration, diagnostics.
- `src/style.css`: cabinet UI styling.
- `tools/build.py`: generates the separately playable single-file HTML.
- `tools/test-core.mjs`: Node tests for core rules and a mock Rapier API contract.
- `tools/test-powers.mjs`: deterministic pickup lifecycle tests.
- `tools/test-sandbox.mjs`: procedural mesh/texture, clearance, camera, precision rules and input buffering regression tests.
- `tools/test-difficulty.mjs`: monotonic progression, capped effects, drop cadence, dynamic notices, reset.
- `AUDIT.md`: release checklist, test coverage, and outstanding gates.

## Security / release boundary
The prototype has no server, secrets, analytics, login, or access to actual SL inventory, account identity or permissions. Alias and scores are browser-local. It creates synthesized sound only after the player chooses SFX; it does not access a microphone or camera. The only intentional runtime third-party network requests load version-pinned Three.js and Rapier compatibility modules via HTTPS from cdn.jsdelivr.net. A meta content security policy permits only this script origin, self-hosted assets and WebAssembly compilation; the single-file version uses hashes for inline scripts and styles. The prototype does **not** yet perform a dependency byte-integrity verification, and a trusted or compromised CDN script executes with the page's origin privileges. Self-host audited and checksum-verified library builds and their license notices before production; then restrict CSP to same-origin sources. Keep games free of credentials and personal data.

No server-side score verification; scores can be altered by any client with access to local browser storage. Browser-local scores should be treated as casual records, not authoritative competition.

## Validation
`node tools/test-core.mjs` passed: movement, wave caps, score deduplication/top five, fixed timestep cap, pause/reset, mock destruction and damage collision-event lifecycle, and all four mock power effects, intermission timing, frozen active/power clocks, continued movement during intermission, pause/resume within a break, next-wave progression, and reset during a break. `node tools/test-powers.mjs` passed spawn cadence, safe placement, shuffled deck, collection, expiry, timers, caps and reset. Precision integration also passed: actual mock collider-hit accounting, exclusion of held/auto fire, cooldown gating, misses, wave-break and pause freeze, reset, and the measured 18 shots/second at stacked boost cap. `node tools/test-sandbox.mjs` passed deterministic geometry and texture, decor clearance, camera fit, zoom bounds, precision and input checks. See AUDIT.md for details. The standalone and module JavaScript passed syntax checks.
Actual WebGL rendering, the real Rapier WASM simulation, CDN accessibility in the target media browser, frame timing and SL in-world operation were **not** verified in this execution environment. In-browser validation and dependency review are release gates. The prototype displays an explicit failure panel with the old 2D game link if initialization fails.

Official upstream reference: https://threejs.org/ and https://rapier.rs/ . Libraries are loaded at runtime rather than redistributed in this prototype.
