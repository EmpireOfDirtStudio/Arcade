from pathlib import Path
import re, base64, hashlib
root=Path(__file__).resolve().parent.parent
def digest(s):return base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()
script=''
for name in ('core','difficulty','powers','sandbox','precision','physics','renderer','app'):
    s=(root/'src'/f'{name}.mjs').read_text()
    s=re.sub(r'^import\s+[^;]+;\s*$', '',s,flags=re.M)
    s=re.sub(r'^export\s+', '',s,flags=re.M)
    script+='\n'+s+'\n'
assert '</script' not in script.lower()
css='\n'+(root/'src'/'style.css').read_text()+'\n'
html=(root/'index.html').read_text()
html=html.replace('<link rel="stylesheet" href="src/style.css">','<style>'+css+'</style>')
html=html.replace('<script type="module" src="src/app.mjs"></script>','<script type="module">'+script+'</script>')
# Exact hashes for the standalone's inline script and CSS; no broad unsafe-inline exception.
html=html.replace("script-src 'self' https://cdn.jsdelivr.net 'wasm-unsafe-eval'","script-src 'self' https://cdn.jsdelivr.net 'wasm-unsafe-eval' 'sha256-"+digest(script)+"'")
html=html.replace("style-src 'self';","style-src 'self' 'sha256-"+digest(css)+"';")
out=root.parent/'RETURN-TO-OWNER-3D-v0.5.html'
out.write_text(html)
print(out, out.stat().st_size)
