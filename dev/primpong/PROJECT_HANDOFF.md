# Elsweyr Arcade — Development handoff

An Elsweyr original by Empire of Dirt. GitHub: EmpireOfDirtStudio/Arcade.
Live game: https://empireofdirtstudio.github.io/Arcade/games/prim-pong/
Music assets remain in EmpireOfDirtStudio/Muisc (existing 22-track catalog).

## Workflow

- ChatGPT Project: Elsweyr Arcade. Separate short chats for mechanics/physics, rhythm/audio, art/FX, UI/records and release QA.
- GitHub is the authoritative source. `main` is the public build; open feature branches from the current stable commit only when starting a distinct task. Suggested scopes: `dev/primpong-precision`, `dev/primpong-audio`, `dev/primpong-fx`, `dev/primpong-ui`.
- One focused change per branch; record intended changes, baseline SHA, implementation, evidence, limitations and next decision. Avoid recopying media, duplicating old subsystems or regenerating the whole game unnecessarily.
- Run focused tests while iterating; full integration/regression + actual browser/SL viewer playtest before release. Only merge to main after review/approval. No production claim without verification.
- This structure helps reduce repeated context and build work; usage limits themselves are unchanged.

## Current experiment — Precision Lab

Stable baseline: 95c6ff16b13cc8b250e3e7ae0b05d88e80a4eeec (Arena Sound).
Branch: dev/primpong-precision. Independent development top-five key; no public record migration.
Precision pickup arms collector for 12 seconds. Next physical return catches the live prim, not its decoys. Aim with mouse/touch or vertical keys; Space (P1), Enter (P2), or Release button launches. Guide traces real launch to first wall reflection. Hold expires after 3.2s; AI auto-releases; pause freezes hold. Track still determines game pacing and end-of-song rules. TEST PRECISION is an unranked pickup spawn for testing.
Paddle half-height 1.38 -> 1.18; cube radius .40 -> .33. Independent bounded angular trail/shard and spam FX; retained existing pickup art, added precision graphic. No new external assets.
Automated: 28 mock/browser-handler and native canvas audit groups passed; focused collision, impact, sound-integrity and precision regressions passed. Native media decoder and SL viewer behavior are not validated. Next: user playtest handling, visual weight, particle intensity, trajectory readability and difficulty; adjust branch, then consider merge.
