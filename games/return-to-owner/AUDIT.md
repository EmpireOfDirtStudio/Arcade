# Study 05 — procedural and regression audit
Status: **prototype, automated checks passed; browser/in-world playtest outstanding.**
 
## Automated tests
| Test | Result | Coverage |
|---|---|---|
| test-core.mjs | PASS | Existing movement, body split, wave caps, damage/immunity, top-five, fixed-step, powerups and intermission regressions with a mock Rapier contract; manual tap hit and miss accounting, cooldown gate, held and auto-fire exclusion, pause/intermission freeze, reset, measured 5 shots/second base and 18 shots/second stacked precision/boost cap. |
| test-powers.mjs | PASS | Spawn timing, safe placement, collection, four-type shuffle, expiry, timer, pickup cap and reset. |
| test-sandbox.mjs | PASS | 725 vertices / 1,344 upward-facing triangles; finite positions, bounded indices, deterministic SHA-256 hashes; sampled interpolated terrain stays below the playable plane; deterministic 256 × 256 RGBA texture; 20 decor parts outside collision area; 3,675 camera/zoom position checks across 7 viewport aspect ratios; zoom clamps; tap-chain cap and reset, held fire, expiry and touch input lifecycle. |
| JavaScript parse checks | PASS | Eight source modules, four regression suites, bundled standalone script. |
| Packaging checks | PASS | Standalone script/style hashes verified against CSP, unique HTML IDs and all literal app DOM references present. |

## Difficulty and balance regression
- Wave 1 → 11: pursuit acceleration 1.9 → 4.0, steering speed ceiling 5.8 → 8.9 units/sec, spawn speed range 3.2–4.6 → 5.9–7.3. Spawn direction follows the avatar, with bounded angular spread.
- Power drops scale from 9–13 to 6–8 active seconds; boost/shield duration 8 → 12 seconds; pulse radius 7 → 9.5 and cap 6 → 10. No additional physics bodies, no change to repair or 1080 RPM cap.
- test-difficulty.mjs PASS: bounded, monotone progression through wave 1000, collection timing, dynamic notices, and reset. test-core.mjs also completed an eleven-wave mock playthrough verifying actual spawn velocity and pursuit impulse at each wave.

## Review / resource bounds
- Existing gameplay area, fixed floor/wall colliders and dynamic-body limits remain unchanged. Procedural scenery is rendered only; it cannot create invisible collision hazards. Terrain interpolation verified on quarter-unit grid.
- New procedural mesh/texture/instanced decoration allocated once at initialization. Twenty decorative parts grouped by material; no new per-frame procedural generation. Existing capped resources: 48 dynamic prims, 72 debris particles, 10 beams, 2 pickups, 5 catch-up simulation steps per rendered frame.
- Precision uses constant-size counters and one bounded pending tap, never a growing shot-history array. Fractional cooldown carry corrects quantization at the fixed simulation rate; no stored cooldown credit after idle, no burst catch-up.
- No new dependencies, backend, analytics or external art. Runtime imports remain pinned to the existing Three.js and Rapier compatibility versions. Bundled CSP hashes verify the inline build only; CDN dependency integrity remains a production gate. Local score storage remains easily editable, not authoritative.
- Deployment retains the existing launcher URL and saves the original 2D game as classic.html; other games and assets are not modified.

## Outstanding release gates
The local Chromium launcher points to a missing executable. No actual WebGL renderer, real Rapier WASM, visual fidelity, media browser compatibility, frame-time benchmark, touch playtest or in-world memory/latency measurement ran in this environment. The mock tests validate gameplay contracts, not physical engine behavior. Perform an ordinary-browser and SL shared-media playtest before promotion, and audit/vend the dependencies for a production deployment. This study is not production-ready.
