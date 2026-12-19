# PRIMPONG Campaign Lab

Branch from dev/primpong-records at cd398f5. An Elsweyr original by Empire of Dirt. No production promotion.
Five provisional divisions, 22 tracks. Ratings consider audio BPM, analyzed onset/percussion density, energy changes, duration, and user feedback (Disturbed harder than Blood Rave; GLOOMCVLT's specialized percussion map). No change to beat/physics timing; the AI response and tracking error shift by division. All 5 division-1 tracks start unlocked. Two distinct clears per division unlock the next. Clear = eligible rhythm solo with grief on, a win or a positive full-track draw. Track-end losses may still record arcade scores (survival) but do not clear. Local 2P, classic, section practice, exhibition and test events are unranked; locked samples available, Exhibition allows all tracks without scoring/unlocks.
Storage is client-side per browser/viewer profile (not identity-authenticated), separate campaign key and no migration of old test rankings, with a bounded per-track top five and derived global top five (one best normalized alias across tracks). All-time raw points may favor longer tracks; reevaluate after actual playtests. Shared/global cross-visitor service remains deliberately unimplemented: needs trusted backend and verified scores. No GitHub token or remote write API in browser.
Sources: dev/campaign-rules.js; dev/campaign.css; dev/app.js; dev/rules.js; build.py. Rebuild as described in README from baseline commit 95c6ff1. Run targeted tests:
  node dev/primpong/precision/dev/campaign-regression.cjs games/prim-pong/index.html
  node dev/primpong/precision/dev/record-security.cjs games/prim-pong/index.html
  node dev/primpong/precision/dev/precision-regression.cjs games/prim-pong/index.html
  node dev/primpong/precision/dev/campaign-integration.cjs games/prim-pong/index.html
Integration requires @napi-rs/canvas installed in the test environment. Native media decoding mocked, actual Chromium launch was unavailable; SL CEF performance, visual layout and human-rated difficulty need playtesting. 29 integration groups passed, focused tests passed.
