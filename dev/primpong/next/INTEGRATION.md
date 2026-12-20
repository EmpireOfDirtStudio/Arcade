# NEXT integration checkpoint

Baseline `39736725f6d876521c28c8cbf6fa21d480e3fbe4`; the intro is `games/prim-pong/index.html` and the actual match is `games/prim-pong/play.html`. This checkpoint adds a contract and runner, not a gameplay implementation or release.

## Event contract v1
- Keep existing `type` and legacy payload fields. Existing audio/impact listeners dispatch `hit`, `wall`, `power`, `powerEnd`, `pickupSpawn`, `strikeResult`, `point` and `over`. No replacement snake_case events are required. Combat can add `pickupCollect` with collector `side` and inventory `slot`, and canonical `abilityId` and `effectIds`.
- `events.cjs` is the tested reference adapter, not loaded by the game yet. Create one adapter per match with a unique session-local match ID. At the simulation emission boundary, stamp a finalized event payload once; give all consumers that envelope, not independently recreated objects. If legacy code fills data after queueing, finalize before passing it to the event adapter. `eventId` is match ID plus a per-match monotonic sequence; it is not ranking proof or a network identifier.
- `rallyId` starts at 1 and increments on each serve, separately from legacy `state.rally` (hit count). `simTime` is monotonic simulation seconds. `mediaTime` is the media clock at emission when reliable, not a cue target; it can seek, or be null if unavailable. A result can carry `side: -1` for a draw; passive events can omit `side`. `owner` means the activator/collector and `target` the affected side. Preserve the engine's truth for each case.
- Canonical aliases: `multi → multisplit`, `invert → phys_grief`, otherwise existing shared IDs. Don't reinterpret random `event/grief` as an activated ability. Preserve event IDs across dispatch, immutable top-level fields, and stable effect identities. Do not give render/audio consumers mutable game state as event payload or let them award points.

## Branch and release gates
Run from any working directory: `node dev/primpong/next/release-check.cjs --audit-branches` after fetching remote refs. The runner checks the separate intro/generated gameplay and active inline CSP hashes without weakening source permissions, then runs existing suites explicitly against `play.html`. It keeps failures visible and exits nonzero on red. It is not a browser, visual, or Second Life viewer test.

Baseline results: event, entry/CSP, spectral, grief, strike, collision, impact, and audio-integrity pass. Records and Arcade assertions were already red: full-track draw expectation conflicts with newer impact tests; cover size assertion assumed every game had the same old size. The test-only corrections in this checkpoint use the current two-page entry, explicitly verify legitimate full-track draws as well as losses, and assert each known cover size. All suites passed against the untouched runtime after those corrections.

Older branches at the pinned baseline: precision 6 behind/1 ahead, records 6/2, campaign 6/3. All replace the older single-file index; selectively port appropriate dev source and acceptance tests to current gameplay. Do not merge the old index wholesale. Records and campaign remain outside this combat/rhythm integration.

An integrated combat/rhythm preview requires checked feature commits, a generated play file with correct CSP, no change to intro or live main, and actual gameplay-entry regression. Artist-specific arena and FX pilot review is separate; incorporate no pilot art before visual sign-off. No shared leaderboard service, release approval, or Second Life viewer compatibility is implied.
