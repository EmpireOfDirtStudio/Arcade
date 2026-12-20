# PRIMPONG / ORBIT — NEXT development handoff

**An Elsweyr original by Empire of Dirt.**  
Status: PLANNED / NOT IMPLEMENTED. User approved direction and repository-based delegation; implementation, tuning, merging and publishing require separate work and review.

**Read this first, Rez.** GitHub is the source of truth; no ChatGPT Project or previous conversation is required. Start only the assigned work package, not all four at once. Keep the public build intact.

- Repository: https://github.com/EmpireOfDirtStudio/Arcade
- Stable game: https://empireofdirtstudio.github.io/Arcade/games/prim-pong/
- Verified planning baseline: `39736725f6d876521c28c8cbf6fa21d480e3fbe4` (main at planning time).
- The current main has a separate intro entry at `games/prim-pong/index.html` and gameplay at `games/prim-pong/play.html`. Inspect current source and build/audit tooling before editing.
- Existing media repository: https://github.com/EmpireOfDirtStudio/Muisc (intentional spelling). Preserve the existing approved soundtrack/catalog; do not copy or publish media in this effort.

## Work queue

| Order | Branch | Work-package document | Scope |
|---|---|---|---|
| 0 | `dev/primpong-next` | This file | Integration, ownership, quality gates |
| 1 | `dev/primpong-combat` | [COMBAT.md](https://github.com/EmpireOfDirtStudio/Arcade/blob/dev/primpong-combat/dev/primpong/next/COMBAT.md) | Inventory, abilities, collision/defense, combo and performance scoring |
| 2 | `dev/primpong-rhythm` | [RHYTHM.md](https://github.com/EmpireOfDirtStudio/Arcade/blob/dev/primpong-rhythm/dev/primpong/next/RHYTHM.md) | Audio clock, collision rhythm, integrity, soundtrack manifest |
| 3 | `dev/primpong-arenas` | [ARENAS.md](https://github.com/EmpireOfDirtStudio/Arcade/blob/dev/primpong-arenas/dev/primpong/next/ARENAS.md) | Artist-specific visual worlds, materials, scene profiles |
| 4 | `dev/primpong-artist-fx` | [ARTIST_FX.md](https://github.com/EmpireOfDirtStudio/Arcade/blob/dev/primpong-artist-fx/dev/primpong/next/ARTIST_FX.md) | Artist-specific pickup meshes, particles, animation, impact/announcer cues |

Combat and rhythm interface design comes first; arena art direction may proceed independently using mock events. Artist FX depends on finalized ability IDs and arena profiles. Integrate into NEXT in dependency order with individually reviewed changes; do not directly merge feature branches into main or overwrite another agent's work. Use separate checkouts/worktrees. Do not run all briefs as a single task.

## Existing work: do not duplicate or blindly merge
At planning time `dev/primpong-precision`, `dev/primpong-records` and `dev/primpong-campaign` were each 6 commits behind main and respectively 1, 2 and 3 commits ahead. All are diverged. Preserve them, inspect their `dev/primpong/PROJECT_HANDOFF.md`, `dev/primpong/precision/README.md` and applicable rules/tests. They changed the older index-based build; port reviewed changes to the current gameplay entry rather than replacing the new intro or rolling back fixes. Records owns leaderboard security; campaign owns progression/unlocks. Do not rewrite those subsystems in this workstream.

## Shared behavior contract (proposed interface; adapt to current implementation after audit)
- Simulation owns authoritative local match state; renderer/audio consume read-only events, never change hitboxes, clocks or scoring as a side effect.
- Event payloads: stable `eventId`, `matchId`, `rallyId`, monotonic `simTime`, `mediaTime` (nullable), side, type, optional `abilityId`, `effectIds`, timing/accuracy tier, normalized intensity, collision point. Emit once per resolved event; deduplicate by eventId. Agree names in integration before wiring.
- Candidate event types: serve, wall_hit, paddle_return, miss, point, pickup_spawn, pickup_collect, ability_arm, ability_activate, ability_expire, counter, combo_change, integrity_change, track_section, match_end.
- Stable ability IDs and silhouettes shared across arenas: phantom, multisplit, phys_grief, mirror, precision_serve, cleanse. Ordinary paddle return remains automatic. Actual balance values and controls are playtest proposals, not final.
- Track manifest links track/artist credits, media URL, timing/cue data, difficulty, arena profile, permissions/asset provenance status. Do not imply artist endorsement or publish new IP without permission.
- Arena profile supplies independent materials (prim and both paddles), environment, palette, FX skin and audio response mapping; fall back gracefully to a neutral theme. Art never changes physics. Keep the prim/paddle readable and effect intensity bounded.
- Match points and performance score are separate. First to seven or highest match points at track end; explicitly handle ties without silently changing legacy behavior. Scoreboard keeps track playing until return to menu; no ranked submission for debug/test modes. Preserve all-time and per-track top five; integrate with records branch, not client-authoritative global highs.
- Development-specific storage keys; no live leaderboard/schema changes and no new credentials. Client scores are untrusted; ensure XSS-safe names, bounded values, rate limits/server verification where a shared service is used. No weakening CSP or introducing unrestricted external script/media sources.

## Release gate
- Check exact base/current head, existing tests and dependencies, preserve working intro, menu, media selection and previews, credits, scoreboard, controls and match lifecycle.
- Targeted deterministic tests for new behavior and failure/recovery; report exact commands/results. Run repo `node tools/test-arcade.cjs` and applicable PRIMPONG build-specific audits. Check generated deliverables and CSP hashes if source changes; don't manually patch incompatible generated output.
- Real browser playtest for first to seven and track-end, pause/resume/menu, media ready/error, repeated restarts, keyboard/mouse/touch if supported, collision edge cases, inventory and effects, FPS/resources, and scoreboard name entry. Verify SL viewer shared media separately, label untested if unavailable.
- Clean build distribution: only runtime assets; no development docs, tests, logs, keys or source media copies. Do not publish or merge main until Porter approves verified build. No production claims without evidence.

## Rez delegation format
For each package, read this file and the linked brief, inspect branch diff against main, then report:
1. Baseline/current SHA and scope; specific files/modules touched.
2. Implement the smallest coherent change on assigned branch only, with tests in the same branch.
3. Test commands + pass/fail, performance and regression evidence, known limitations.
4. Commit SHA, integration conflicts/dependencies, next review decision. Stop at a ready-for-review handoff, not deployment.

Use one package per work session to limit repeated context. Record actual decisions and test outcomes in the package rather than inventing completion. No agent has been assigned yet.
