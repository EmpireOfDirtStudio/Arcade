# PRIMPONG / ORBIT — Arena Sound
An Elsweyr original by Empire of Dirt. Playtest extending Impact Circuit (`bf41587`).

## Sound design
- 35 original, procedurally rendered mono samples (27.86 seconds total). Heavy material impacts, timed strike stingers, distinct pickup and glitch effects, opening cues, short arcade-PA style announcer, synthesized audience applause/whoops. Voice samples use FFmpeg/libflite's stock RMS synthetic voice, with original callouts and radio processing. No copied arcade audio, remote sound assets or microphone.
- One shared AudioContext for lobby and match; only initialized by a gesture. Lazy sample cache, 12-source hard cap, one priority-based announcer and one audience reaction at once, cooldowns and stereo placement where supported. Music is still the native media track, separate from the effects mixer. No browser voice-service dependency.
- SFX defaults on, with IMPACTS, ANNOUNCER and CROWD levels in AUDIO / VIDEO. Local preference storage. MENU SFX remains a separate preference. Crowd reacts to milestones, scored goals and successful results instead of playing a continuous loop.
- Source generator (`dev/make-audio.py`) creates `dev/audio-bank.js` with mu-law encoded original 22.05 kHz samples, embedded in the release HTML. To rebuild: copy baseline game from Impact Circuit to baseline.html, run the generator with Python/NumPy/SciPy and FFmpeg compiled with flite, then run build.py.

## Integrity
- All 22 tracks now use the sustained collision-integrity audio envelope, not just the GLOOMCVLT section. Misses subtract 24 points; synchronized real returns, strikes and wall collisions repair damage. Below 82%, additional pitch drift and attenuation; below 50%, short dropouts follow actual detected transients. Classic mode stays unaffected.
- GLOOMCVLT keeps its distinct wood/kick/hat collision routing; the general dropout timeline does not override other tracks' physics planning.
- Results restore normal playback; returning to track selection resets damage and releases the media. No score rule changes.

## Validation
`node dev/primpong/audio-integrity-regression.cjs` (from repo root) checks sample bounds, mocked AudioContext lifecycle, source cap, event priority, mute, persistence and degradation/repair on all 22 cue maps. Existing Impact Circuit and Collision Lab regressions also pass. The browser-like canvas/mock-media audit exercises actual event handlers, ordinary-track and percussion-track damage, results, score entry, pause/resume and media release. No claim of native SL viewer/audio performance testing. Synthesized crowd and voice require subjective listening/tuning.
