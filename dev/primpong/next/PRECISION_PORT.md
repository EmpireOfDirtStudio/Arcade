# Precision Serve selective port to NEXT

**Gate:** The Precision Serve port is now tested on NEXT's private playtest; see [INTEGRATION.md](INTEGRATION.md) for exact evidence. Keep this plan for subsequent port/review work. The legacy precision branch is an implementation reference, not a merge source. Do not replace the current intro or game with its `index.html`, nor import unrelated collider tightening, old build scripts, styles, or effects.

## Prepare

1. Pin the latest NEXT head, app/rules blob, approved combat/rhythm versions and baseline.
   Original integrated checkpoint: `f012740a092f5e4956cf15893795578fbff6c041`; reference legacy commit: `c4ba1232075510ddaa08e93b95c1187f25121881`.
2. Inspect only the new candidate delta against combat `391968eea5d61deada8cd09714fb9bc9cb63d73b`. Review the legacy trajectory geometry in `dev/primpong/precision/dev/precision-rules.js` and regression cases, but preserve NEXT's hitboxes, rhythm timing, score storage, visuals and current implicit return rules.
3. Stage the candidate in a separate checkout, three-way on the feature's exact base. Resolve only verified overlapping app/rules edits; do not blow away rhythm's clock re-anchoring/buffering guards. Regenerate inline CSP hashes with existing directives. Keep intro, all assets, cover, catalog, all inline styles and UI/polish scripts byte-identical unless separately requested and reviewed.
4. Keep event contract additive: preserve legacy audio/FX payloads, use canonical `precision_serve` on the reviewed capture/release events. Reference envelope transport and arena/FX remain outside the slice. Keep Mirror, Cleanse, campaign and shared score work separate.

## Verify before accepting a new preview

- Arm input uses the actual retained slot for the correct side; invalid, duplicate, expired, full inventory or empty input cannot capture an opposing or decoy prim. A valid own return captures once. Test both directions, center and near-wall geometry, and one-bounce guide. Current rhythm plans and pending strikes are invalidated or preserved as appropriate; capture/release does not mint duplicate hit, score, strike or ability events.
- Keyboard and touch release must follow the existing controls for both players, and release cannot also trigger the ordinary timed strike. Test the hold timeout, arm expiry, cleanup on serve/reset/finish/menu, no release while paused, and resume after pause or buffering. While holding, media advances normally if started, pauses or waits correctly, and track-end ends the match; timers follow simulation time and do not drift while waiting.
- Run existing release gate and a dedicated Precision VM fixture against the exact combined `play.html`, plus independent actual-entry Chromium with controlled media and real-media smoke. Browser acceptance: retain and arm via keyboard/touch, see guide and live captured state, verify explicit release and timeout, inspect Scoreboards and Quick Restarts, pause/resume, and finish on track end during hold. If any browser path uses injected fixture events, label those steps controlled, not natural-hit playtesting.
- Record command, exact play blob and worker evidence, then promote only the reviewed candidate commit to NEXT. Leave previous verified snapshot available for ZIP rollback. Do not merge or publish main. SL viewer support, human balance playtest or broader visual approval cannot be inferred from VM/Chromium.
