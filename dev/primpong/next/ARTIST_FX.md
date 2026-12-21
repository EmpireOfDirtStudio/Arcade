# Work package F01 — Artist-specific pickups, particles and combat feedback

**Status: PLANNED.** Read [HANDOFF.md](HANDOFF.md). Branch: `dev/primpong-artist-fx`. No deployment.

## Outcome
Impact particles, pickups and combat feedback feel native to each arena. No generic repeated CSS sprites. Give each effect weight, readable telegraph and recovery. Use Combat event contract and arena material/art profiles; start with Subsonic pilot.

## Art/animation spec
| Arena | Impact particles | Phantom effect | Phys Grief skin |
|---|---|---|---|
| Com Truise | Geometric chromatic fragments, analog color smearing, physical color separation | Separated translucent layers | Offset planes/channel misregistration |
| Current Value | Metallic shards, granular disturbance, compressed shockwave | Fractured black alloy with visibility modulation | Spatial shearing |
| Virtual Self | Prismatic shards, refractive light ribbon | Crystalline afterimages | Folded wireframe geometry |
| Zorrovian | Corrupted polygons, fragmented data | Segmented digital ghost | Architectural displacement |
| War Aesthetics | Halftone fragments, broadcast artifacts | Misregistered printed silhouettes | Torn signal fields |

- Stable ability silhouettes, IDs, color-independent tells and timing across arenas. Original mesh/sprite atlas/shader/texture treatment per profile, not a simple tint. Phantom top-edge counter and real-multisplit distinction must stay legible.
- All pickups have four stages: idle (recognizable object and purposeful float/rotation); collect (transfer energy toward collector); arm/retain (stored slot icon and material/inlay on paddle); activate/execute (anticipation, impact, release/decay). Expiry/consume visibly clears retained glow. Only draw state after underlying gameplay event; animations do not trigger abilities or scores. Retain guidance/trajectory line for precision serve.
- React to perfect hits, wall impacts, parry/counter, spikes, combo milestones, integrity breakdown and active ability via shared event stream. Side-specific score pop and animated callouts; retro competitive annunciation/cheers/impact with original cues, consistent readable timing. Music must remain foreground; do not overpower intro chord or OST. No constant crowd spam. Coordinate with Rhythm audio gain/ducking.
- Keep random SL-style stack/lag/particle artifacts when appropriate; style them into arena graphic language. Controlled obstructive effects where intentional, with visual tells and intensity cap; no automatic random Phys Grief (pickup only).
- Use pooled/bounded particles, instanced geometry/GPU path if compatible; degrade to simpler canvas/2D emitters or neutral artwork on unsupported/low spec. Cap active particles, concurrent FX, lifetime, DPR, audio instances and shader costs; measure instead of claiming GPU performance. No unbounded rain/rAF loops, object churn or per-frame asset loading.

## Acceptance checks
- Each powerup has consistent house silhouette and unique artist skin; lifecycle animations cover idle/collect/retain/activate/expire, pause/resume and cleanup. Combat unchanged with FX on/off.
- Event spam/duplicate IDs do not add extra callouts or scheduled audio. Correct player side, colliders and true/false cube tells, reduced motion and color-blind readability.
- Test effect overlap and sustained maximum intensity; compare measured frame times/resource counts and repeated match teardown. Confirm missing textures/shader error WebGL/canvas fallback. Test no leak when switching tracks/arena or exiting scoreboard.
- Include pilot visual samples for idle, pickup, stored ability, perfect counter and high-integrity-loss states. Only scale to other artists after pilot approval; new assets original and permission-checked.

Deliver reusable skin profile/FX module, pilot assets, bounded runtime, test fixtures and clear art review. Sync with Arena and Combat.

## 3D art-direction handoff (design only)
Once the original pickup silhouettes, readability tells and motion studies are approved, hand the visual design of the powerups to the 3D art/design workstream. That team owns original model concepts, shape language, material studies, scale/pivot references, spatial animation, silhouette sheets and artist-specific appearance variants for the prim, paddles and pickups. Match the arena's own art direction rather than using generic FX or identical recolors. Provide front/side/three-quarter views and idle/collect/stored/activate/decay key poses for each approved ability, with an optimized sprite or low-spec representation derived from the same design where useful. Keep canonical ability IDs, gameplay timing, collision rules and scoring owned by Combat; no gameplay or physics rewrite, renderer migration, new runtime dependency or public publishing is authorized by this design handoff. Evaluate in the Subsonic pilot before rolling out to other artists.
