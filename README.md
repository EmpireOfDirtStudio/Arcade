# Elsweyr Arcade

Original Second Life-inspired games by Empire of Dirt.

Play: https://empireofdirtstudio.github.io/Arcade/

## Publishing a game update

- Keep existing game slugs and URLs stable, including for Second Life shared media.
- Publish the actual game build in `games/<slug>/`.
- Capture a current in-engine gameplay image at 960 × 480 as `cover.png`.
- Update that record's version, genre and description in `catalog.js`. For a new game, also add its direct fallback link in `index.html`.
- Run `node tools/test-arcade.cjs` before publishing and verify the deployed directory and game in a browser.

PRIMPONG uses the central HTTPS soundtrack at https://empireofdirtstudio.github.io/Muisc/ (repository spelling is intentional). No music upload is required by players.

## Regression checks

```sh
node tools/test-arcade.cjs
for test in games/return-to-owner/tools/test-*.mjs; do node "$test" || exit 1; done
```

The arcade checks cover directory navigation, catalog entries/fallbacks, cover dimensions, search and BAN EVADER's deterministic flight rules. RETURN TO OWNER's suites include mocked physics lifecycle coverage; browser checks are still required for real WebGL and Rapier. PRIMPONG has its own build-specific audit; playback and in-world SL media compatibility need live checks.
