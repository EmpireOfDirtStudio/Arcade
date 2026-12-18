# PRIMPONG automated checks
Run from the Arcade repository root (Node.js, no dependencies):
```sh
node dev/primpong/spectral-regression.cjs
node dev/primpong/grief-regression.cjs
```
The spectral suite exercises real physics, pickup collisions, counterplay, pause/reset/finish and 22 recorded feature maps. The grief suite checks a 360-second mixed-event session in each rules mode, no effect overlap, bounded object count, all random-event/pickup types, and exclusive pickup reversal. The file argument can point to a candidate HTML build for pre-deployment validation. These automated checks do not replace native video playback, visual inspection or Second Life viewer playtesting.
