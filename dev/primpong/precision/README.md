# Precision Lab build sources

This folder is a targeted revision of the Arena Sound HTML. From a checkout of this feature branch, retrieve the original baseline (do not overwrite the deployed file):

```sh
git show 95c6ff16b13cc8b250e3e7ae0b05d88e80a4eeec:games/prim-pong/index.html > dev/primpong/precision/baseline.html
python3 dev/primpong/precision/build.py
node dev/primpong/precision/dev/precision-regression.cjs dev/primpong/precision/index.html
```

Build output is generated beside build.py and can be opened locally. The branch's games/prim-pong/index.html is the generated playtest. No new production dependency or media upload.
