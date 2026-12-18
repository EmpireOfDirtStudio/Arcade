# PRIMPONG automated checks
Run from the Arcade repository root (Node.js, no dependencies):
```sh
node dev/primpong/spectral-regression.cjs
node dev/primpong/grief-regression.cjs
node dev/primpong/strike-regression.cjs
```
The spectral suite exercises real physics, pickup collisions, counterplay, pause/reset/finish and 22 recorded feature maps. The grief suite checks a 360-second mixed-event session in each rules mode, no effect overlap, bounded object count, all random-event/pickup types, and exclusive pickup reversal. The strike suite checks physical returns, timing grades, independent local-player resonance, anti-spam, late grace, pause/reset and earned speed through wall rebounds, then exercises 30 Hz visual polling, 110–185 ms simulated reaction latencies and skipped inputs on all 22 maps. Physical tracking is idealized in this synthetic test; it is not a human playtest. The file argument can point to a candidate HTML build for pre-deployment validation. These automated checks do not replace native video playback, visual inspection or Second Life viewer playtesting.

`node dev/primpong/records-regression.cjs` validates migration of the legacy classic top five, bounded normalized records, unique aliases, both match rules, genuine rhythm wins, non-ranked exclusions, storage errors and predictable replacement. The leaderboard is browser/viewer-local; it is not a region-shared or tamper-resistant service.

`node dev/primpong/rate-tracks.cjs` regenerates offline difficulty estimates using mean spectral drive, 90th-percentile pace and changes, and real detected onset density. Disturbed × NIN (5/5) and Josh Wink × Blood Rave (3/5) include player-reported calibration. The catalog rating does not change physics or track tempo.

## GLOOMCVLT collision music lab
`node dev/primpong/collision-regression.cjs` tests the supplied track's estimated percussion map, physically attainable wall/paddle impacts, bounded resonance routing, persistent media rate/gain degradation and impact-driven recovery. Only GLOOMCVLT uses the experimental map. The 2:18 section shortcut is explicitly unranked.
`python dev/primpong/analyze-percussion.py <authorized-local-media> <output.json>` regenerates the attack map from the provided track with FFmpeg, NumPy and SciPy. WOOD is a mid-band transient estimate, not a manually verified isolated percussion stem. No track asset is redistributed by this code change.
