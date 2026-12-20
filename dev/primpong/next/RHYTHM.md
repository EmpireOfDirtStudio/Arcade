# Work package R01 — Rhythm engine, integrity & soundtrack pipeline

**Status: PLANNED.** Read [HANDOFF.md](HANDOFF.md). Branch: `dev/primpong-rhythm`. No deployment.

## Outcome
Music visibly and mechanically drives play. Not just a BPM speed multiplier or decorative spectrum. Different tracks should require different timing and technique.

## Implementation
- Audit current catalog/audio engine, real media clock, offline/detected cue maps and loading errors. Preserve existing names, credits, difficulty/unlock data, intro/menu previews, local package and HTTPS media path. Media repo spelling `Muisc` is intentional. No new track publication.
- Build a track profile with stable track ID, artist/title, media source/duration, offset and confidence-tagged BPM/beat/half/downbeat grid, authored or analyzed percussion accents, section boundaries and normalized energy. Live analysis where browser/media CORS allows, prebaked cue maps as reliable fallback; never claim accurate cue detection without validation. Use a single anchored media/simulation clock and explicit pause, seek, buffering, restart, end and playback-rate transitions. Calibrate input/AV offset; no wall-clock drift.
- Predict collision arrival times and select upcoming musical cue using bounded speed/angle adjustment **before** flight/after legal collisions; don't teleport prim or alter hitboxes or make a valid return miss in order to hit a beat. Wall and paddle collisions audibly align to beat/downbeat/wood percussion or break accents where possible. If a cue cannot be reached fairly, preserve normal collision and grade actual timing; no fake perfect.
- Map intensity and musical phrases to bounded, forecastable prim pacing, rhythmic difficulty and visual motion. Distinguish kick/sub envelope, snare/percussion accents, pads/sustain, phrase transitions and arpeggios; map signed/color visual response independently from scoring. In dense breaks (e.g. Current Value / Dark Rain) use meaningful subdivisions, not raw every onset as a demand. Keep D&B technique and metal aggression as provisional track modifier profiles; balance by playtest (Disturbed harder than Blade x Josh Wink; Jetset middle, not unverified universal ranking).
- Combat receives timing/accuracy tier, replenishes/depletes spike and resonance appropriately, and owns points. No scoring in audio callbacks. Performance counters consume deterministic cue maps, not frame-dependent FFT noise.
- Miss/integrity loss destabilizes music with controlled ramped slowdown/pitch warping, dropout/filter/distortion and corresponding arena degradation; recover gradually with successful play. Roll out consistent integrity semantics across tracks. Keep rate compensation aligned to media time; include safe mute/non-distorting accessibility option, limiter and volume separation. Announcer/crowd/impact SFX must not drown music. Track continues behind end scoreboard until return to menu; stop/reset on exit, prevent duplicate audio, stale promises and playback leaks.
- Long term artist/OST workflow: standard manifest for original approved tracks, optional stems and cue marks/section annotations, asset provenance and permission status, per-track visual profile link. Permit replacement without combat rewrite. No downloading/transcoding third-party URLs, no unauthorized redistribution, no claim browser streaming prevents extraction.

## Acceptance checks
- Verified distinct tracks including Subsonic and a dense break track: measure timing error from actual collision-to-cue media times, compare baseline and proposed tuning; report sample counts and observed mismatch rather than promise perfect sync.
- Test synthetic known cue charts including half/downbeat, offsets, varying energy, slow/fast tempo, pause, buffering, seek, rate changes, end of track, missing/corrupt map, unavailable audio/analysis, and latency compensation. No drift or duplicate events.
- Player must retain fair returns, spikes capped and collision integrity at all supported speeds; coordinate with Combat. Track-end rules, preview then start, scoreboard music continuation and menu stop, error diagnostics and fallback work.
- Real Chrome/Edge media checks when available, explicit SL embedded compatibility status; no new security permissions or remote code dependencies without review.

Deliver reproducible timing analysis/test fixtures (synthetic if needed), modular timing/event API, fallback and measured playtest notes.
