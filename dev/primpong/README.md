# PRIMPONG automated checks
Run from the Arcade repository root (Node.js, no dependencies):
```sh
node dev/primpong/spectral-regression.cjs
node dev/primpong/grief-regression.cjs
node dev/primpong/strike-regression.cjs
```
The spectral suite exercises real physics, pickup collisions, counterplay, pause/reset/finish and 22 recorded feature maps. The grief suite checks a 360-second mixed-event session in each rules mode, no effect overlap, bounded object count, all random-event/pickup types, and exclusive pickup reversal. The strike suite checks physical returns, timing grades, independent local-player resonance, anti-spam, late grace, pause/reset and earned speed through wall rebounds, then exercises deliberate timed strikes on all 22 maps. The file argument can point to a candidate HTML build for pre-deployment validation. These automated checks do not replace native video playback, visual inspection or Second Life viewer playtesting.

`node dev/primpong/records-regression.cjs` validates migration of the legacy classic top five, bounded normalized records, unique aliases, both match rules, genuine rhythm wins, non-ranked exclusions, storage errors and predictable replacement. The leaderboard is browser/viewer-local; it is not a region-shared or tamper-resistant service.
