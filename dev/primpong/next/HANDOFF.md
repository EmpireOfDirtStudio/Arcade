# PRIMPONG / ORBIT — NEXT development handoff

**An Elsweyr original by Empire of Dirt.**  
Status: **PRIVATE PLAYTEST**. The tested retained-combat, media-clock and Precision Serve slices are integrated on NEXT. Public main is unchanged. Remaining abilities, visual direction, shared scores and public release are still open.

**Read this first, Rez.** GitHub is the source of truth; no ChatGPT Project or previous conversation is required. Start only the assigned work package, not all four at once. Keep the public build intact.

- Repository: https://github.com/EmpireOfDirtStudio/Arcade
- Stable game: https://empireofdirtstudio.github.io/Arcade/games/prim-pong/
- Verified public baseline: `39736725f6d876521c28c8cbf6fa21d480e3fbe4`. First tested NEXT runtime: [`f012740`](https://github.com/EmpireOfDirtStudio/Arcade/commit/f012740a092f5e4956cf15893795578fbff6c041), `play.html` blob `b58d70184c2a14862d1719856e15f90fa5302e72`. Current Precision Serve runtime blob: `2cf64c41e64158c1494df9f5ba51273e12c2737c`. See [INTEGRATION.md](INTEGRATION.md) for test coverage and rollback.
- The current main has a separate intro entry at `games/prim-pong/index.html` and gameplay at `games/prim-pong/play.html`. Inspect current source and build/audit tooling before editing.
- Existing media repository: https://github.com/EmpireOfDirtStudio/Muisc (intentional spelling). Preserve the existing approved soundtrack/catalog; do not copy or publish media in this effort.

## Work queue

| Branch | Work package | Verified state |
|---|---|---|
| [`dev/primpong-next`](https://github.com/EmpireOfDirtStudio/Arcade/tree/dev/primpong-next) | [Integration and QA](INTEGRATION.md) | Private combat/rhythm playtest; no public deployment. |
| [`dev/primpong-combat`](https://github.com/EmpireOfDirtStudio/Arcade/tree/dev/primpong-combat) | [Combat](https://github.com/EmpireOfDirtStudio/Arcade/blob/dev/primpong-combat/dev/primpong/next/COMBAT.md) | [`391968e`](https://github.com/EmpireOfDirtStudio/Arcade/commit/391968eea5d61deada8cd09714fb9bc9cb63d73b) integrated: retained slots, deliberate activation/spike, effect scoring. Precision Serve selectively ported afterward from the feature candidate (see integration ledger). Mirror, Cleanse and broader parry/counter work are not integrated. |
| [`dev/primpong-rhythm`](https://github.com/EmpireOfDirtStudio/Arcade/tree/dev/primpong-rhythm) | [Rhythm](https://github.com/EmpireOfDirtStudio/Arcade/blob/dev/primpong-rhythm/dev/primpong/next/RHYTHM.md) | [`d9a9fce`](https://github.com/EmpireOfDirtStudio/Arcade/commit/d9a9fce2407d831b830d9657a3dda628c6799a87) integrated: media clock sampling, pause/buffer and discontinuity recovery. No soundtrack or general new cue maps. |
| [`dev/primpong-arenas`](https://github.com/EmpireOfDirtStudio/Arcade/tree/dev/primpong-arenas) | [Arenas](https://github.com/EmpireOfDirtStudio/Arcade/blob/dev/primpong-arenas/dev/primpong/next/ARENAS.md) | [`bbd6149`](https://github.com/EmpireOfDirtStudio/Arcade/commit/bbd6149234f40404c2d79eda45bd41b283e015f1), three standalone original Subsonic review directions. No visual selection or gameplay integration. |
| [`dev/primpong-artist-fx`](https://github.com/EmpireOfDirtStudio/Arcade/tree/dev/primpong-artist-fx) | [Artist FX](https://github.com/EmpireOfDirtStudio/Arcade/blob/dev/primpong-artist-fx/dev/primpong/next/ARTIST_FX.md) | [`4052589`](https://github.com/EmpireOfDirtStudio/Arcade/commit/405258995b30cfeb119092ea0f799626f322d0db), standalone Subsonic FX fixture; no gameplay integration. |
| [`dev/primpong-precision`](https://github.com/EmpireOfDirtStudio/Arcade/tree/dev/primpong-precision) | [Precision selective port plan](PRECISION_PORT.md) | Legacy reference only; never merge or replace intro with its obsolete runtime. |
| [`dev/primpong-records`](https://github.com/EmpireOfDirtStudio/Arcade/tree/dev/primpong-records) | Records/security reference | Per-track/overall boards remain browser-local. No writable, trusted shared backend approved or deployed. |
| [`dev/primpong-campaign`](https://github.com/EmpireOfDirtStudio/Arcade/tree/dev/primpong-campaign) | Campaign reference | Not integrated; progression/unlock changes stay out of the private combat/rhythm playtest. |

Combat and rhythm interface design comes first; arena art direction may proceed independently using mock events. Artist FX depends on finalized ability IDs and arena profiles. Integrate into NEXT in dependency order with individually reviewed changes; do not directly merge feature branches into main or overwrite another agent's work. Use separate checkouts/worktrees. Do not run all briefs as a single task.

## Existing work: do not duplicate or blindly merge
At planning time `dev/primpong-precision`, `dev/primpong-records` and `dev/primpong-campaign` were each 6 commits behind main and respectively 1, 2 and 3 commits ahead. All are diverged. Preserve them, inspect their `dev/primpong/PROJECT_HANDOFF.md`, `dev/primpong/precision/README.md` and applicable rules/tests. They changed the older index-based build; port reviewed changes to the current gameplay entry rather than replacing the new intro or rolling back fixes. Records owns leaderboard security; campaign owns progression/unlocks. Do not rewrite those subsystems in this workstream.

## Shared behavior contract (prototype versus runtime)
- Simulation owns authoritative local match state; renderer/audio consume read-only events, never change hitboxes, clocks or scoring as a side effect.
- The runtime retains legacy events such as `hit`, `wall`, `power`, and `over`; integrated combat adds `pickupCollect` and canonical ability/effect IDs. The pure [event adapter](events.cjs) specifies session IDs and clock metadata, but is not part of the game runtime. Don’t mark proposed event families or renderer consumers implemented until there is production code and coverage.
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

Use one package per work session to limit repeated context. Record actual decisions and test outcomes in the package rather than inventing completion. Use the branch table and pinned integration record to avoid repeating already tested work.
