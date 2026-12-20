# Prim Pong NEXT hosted rhythm sampling

Scope: integrated NEXT `f012740a`; `games/prim-pong/play.html` blob `b58d70184c2a14862d1719856e15f90fa5302e72`; SHA-256 `df978cfbb598f9dbebfcca79d8e51ed8b9e350fbc995c212566dd569cc9d1d6a` (check result JSON for exact SHA). Local served checkout verified against the GitHub blob. No changes to main.

Run from a checkout containing this analysis script, with the integrated checkout as first argument:

```sh
CHROMIUM_PATH=/path/to/chromium node dev/primpong/next/hosted-rhythm-sample.cjs /path/to/integrated-NEXT > rhythm-sample.json
```

Requires Node, Playwright, Chromium with MP4 decoding, and access to the existing public soundtrack stream. The script starts a loopback server; Chrome enters the normal intro-to-game route and selects the real track. No source media files are saved, packaged, converted, replaced, or republished. No synthetic media clock or media fixture is used. An observer records real main-prim paddle and wall events using legal automatic paddle target inputs in local mode. It does not inject points, placements, beat events, positions, audio, playback rate, or track data. This is reproducible controlled steering, not a human rhythm-skill evaluation.

## Metrics

- **Paired**: a collision carried a scheduled cue and a finite simulation offset. Contacts without a reachable/mapped cue are not counted as timing errors or successes.
- **Locked**: the game's own `≤70 ms` absolute error flag for paired contacts.
- **Engine offset**: absolute step-end-to-cue difference computed by the runtime. The fixed-step interval is 8.33 ms; this is not sub-step wall/contact precision.
- **At drain**: absolute difference between the scheduled cue and the HTML media element's actual `currentTime` when the emitted contact reaches the browser's event consumer. This includes render/dispatch timing and media time quantization. It does **not** measure the soundtrack's audible acoustic onset, output device latency, or A/V sync.

## Observations

| Track and media segment | Main contacts | Paired / locked | Engine abs median / p90 / max | Media clock at drain abs median / p90 / max |
|---|---:|---:|---:|---:|
| Dark Rain, 1.40–25.42 s (24 s wall time) | 29: 17 paddle / 12 wall | 26 / 26 | 3.45 / 10.90 / 17.33 ms | 15.48 / 25.71 / 37.93 ms |
| Subsonic, 1.35–25.36 s (24 s wall time) | 13: 7 paddle / 6 wall | 0 / 0 | none | none |
| Subsonic, 42.02–66.04 s (24 s wall time) | 21: 17 paddle / 4 wall | 19 / 19 | 5.04 / 7.86 / 9.72 ms | 13.07 / 22.46 / 23.79 ms |

In all three measured windows the real remote media clock advanced without a reported seek or wait. The active Subsonic result comes from a separate full-track run played normally into the 42-second window; no playback-rate or media-time override was used. Subsonic's current percussion map begins near 41.289 s, so no early cue pairing is expected. Chrome seek attempts into later portions of both hosted MP4s exceeded a 20-second readiness timeout in this environment. This neither proves broken seeks for every user nor provides timing evidence for those windows. The script now plays at the game's normal rate into the mapped Subsonic section rather than requiring a seek. Second Life viewer and listening latency remain untested. These short uncontrolled-content windows are not claims that all tracks or future contacts lock to a cue.
