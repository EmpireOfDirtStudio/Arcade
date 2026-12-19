# PRIMPONG / ORBIT — Impact Circuit
An Elsweyr original by Empire of Dirt. Incremental playtest based on Collision Music Lab (6bdb2b1).

- Match goals are still one point per real prim past a paddle. First to seven or leading goals at track end; ties are draws.
- Independent arcade points: +100 real return; classic returns or synced bot returns grow chain, while human rhythm has +150 BEAT / +250 PERFECT, multiplied by 1x–5x after every two consecutive confirmed strikes. +200 pickup, +500 goal, scaled by the current multiplier. Decoys, accidental presses and test matches cannot create ranked scores.
- Spike charge: BEAT +16, PERFECT +24, a timed strike with at least 60 charge spends 60 for a powered shot and +150 bonus; miss -15, off-beat -10. No charge on empty presses. Separate resonance and spike. The harmonic velocity cap remains in force.
- Ranked solo wins or completed-track survivors with grief enabled may enter a direct name at the results screen. Submit explicitly or skip. Uses the existing browser-local top-five key, preserves old rows as zero arcade points, ranks by arcade points then match performance. No shared region database or cheat-proofing.
- The active track continues at normal speed/volume in results (loops after the natural end) and is released on directory/replay. Buffers, actual match clock, pause behavior, and end result remain isolated.
- Art uses existing rendered pickup atlas with distinct animated geometry, damped/tumbling shards, target-bound acquisition ribbons, localized impact squash, and floaters. 72 additional shards, 12 bursts, 8 score labels maximum. No external art requests or extra physics bodies.
- All GLOOMCVLT experimental cues and the unranked practice shortcut remain.

## Validation
Run from repository root:
```sh
node dev/primpong/impact-regression.cjs
node dev/primpong/strike-regression.cjs
node dev/primpong/spectral-regression.cjs
node dev/primpong/grief-regression.cjs
node dev/primpong/collision-regression.cjs
```
Tests exercise real physics, 22 tracks, charge expenditures, leaderboard migration and survival. UI/media lifecycle is tested with a canvas and mock media clock in the development audit. Human gameplay and SL viewer performance still require playtesting. Local Chromium binary was unavailable; no native local test claim. The optional browser-test harness requires Chromium, Playwright and authorized local GLOOMCVLT media.
