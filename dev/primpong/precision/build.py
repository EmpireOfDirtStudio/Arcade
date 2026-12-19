"""Incremental Precision Lab prototype from Arena Sound at 95c6ff1."""
from pathlib import Path
import re,hashlib,base64,json
root=Path(__file__).parent
s=(root/'baseline.html').read_text()
def sha(s):return base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()
def path(n):return (root/'dev'/n).read_text()
def replace(old,new):
 global s
 assert s.count(old)==1,(old[:80],s.count(old));s=s.replace(old,new,1)
def block(id,new):
 global s
 m=re.search(r'<script id="'+id+r'">(.*?)</script>',s,re.S);assert m
 prev=m.group(1);assert sha(prev) in s
 s=s[:m.start(1)]+new+s[m.end(1):];s=s.replace(sha(prev),sha(new),1)
rules=re.search(r'<script id="rules">(.*?)</script>',s,re.S).group(1)
for name,file in [('PrimRecords','record-rules.js'),('PrimPower','power-rules.js'),('PrimPongConcept','rules.js')]:
 m=re.search(r'\(function\(root\)\{(?:(?!\(function\(root\)\{).)*?root\.'+name+r'=.*?\}\)\(typeof window===\'object\'\?window:globalThis\);',rules,re.S);assert m,name
 data=path(file).strip()
 if name=='PrimPongConcept':
  data=re.sub(r'function topFive\(list,entry\)\{[^\n]*\}\n','',data,count=1).replace('types,createGame,topFive};','types,createGame,topFive:root.PrimRecords.top};')
  data=path('precision-rules.js').strip()+'\n'+data
 rules=rules[:m.start()]+data+rules[m.end():]
# Isolate development scores from the published stable game and legacy records.
rules=rules.replace("'elsweyr.primpong.orbit.top5.v1'","'elsweyr.primpong.precision.top5.v1'").replace("'elsweyr.primpong.2d5.concept'","'elsweyr.primpong.precision.legacy.none'")
block('rules',rules+'\n'+path('campaign-rules.js'))
catalog=re.search(r'<script id="catalog-rules">(.*?)</script>',s,re.S).group(1)
mapping={}
for tier,line in enumerate(re.findall(r" Object.freeze\(\[(.*?)\]\)",path('campaign-rules.js')),1):
 for id in re.findall(r"'([^']+)'",line):mapping[id]=tier
assert len(mapping)==22
catalog=re.sub(r'const difficulty=\{[^}]+\};','const difficulty='+json.dumps(mapping,separators=(',',':'))+';',catalog,count=1)
block('catalog-rules',catalog)
orbit=re.search(r'<script id="orbit-ui">(.*?)</script>',s,re.S).group(1)
orbit=orbit.replace("String(info[j].rating)","String(info[Number(r.dataset.trackIndex)].rating)").replace("buildEnergy(i);","buildEnergy(Number(rows[i].dataset.trackIndex));").replace("draw(i,p,playing);","draw(Number(rows[i].dataset.trackIndex),p,playing);")
block('orbit-ui',orbit)
old=re.search(r'<script id="app">(.*?)</script>',s,re.S).group(1)
start=old.index("(()=>{\n'use strict';\nconst {C,clamp")
prefix=old[:start].replace("case 'power': fx(", "case 'precisionCatch': fx('ready',.75,pan,.8);break;\n   case 'precisionRelease': fx('spike',.8,pan,1.18);break;\n   case 'power': fx(")
block('app',prefix+path('app.js').replace('/*__IMPACT_FX__*/',path('impact-fx.js')).replace('/*__KINETIC_FX__*/',path('kinetic-fx.js')))
replace('PRIMPONG / ORBIT — Arena Sound','PRIMPONG / ORBIT — Campaign Lab')
replace('ORBIT / ARENA SOUND','ORBIT / CAMPAIGN LAB')
replace('<div id="spike-deck"', '<div id="precision-controls" class="precision-controls" hidden><span id="precision-label">AIM THE PRIM</span><button id="precision-release" type="button">RELEASE</button></div><div id="spike-deck"')
replace('>TEST PICKUP</button><button id="sound"', '>TEST PICKUP</button><button id="test-precision" title="Spawn precision pickup; unranked">TEST PRECISION</button><button id="sound"')
replace('<b>TRACK END</b> Leading score wins','<b>PRECISION</b> Collect · catch · aim · release (Space / Enter or button)</span><span><b>TRACK END</b> Leading score wins')
replace('Ranked solo wins and completed-track survivors with grief on.', 'Local campaign playtest. Ranked rhythm solo wins and completed-track survivors with grief on. Exhibition is unranked.')
replace('<h2>TOP FIVE / MATCH RECORDS</h2>','<h2 id="record-heading">ALL-TIME / TOP FIVE</h2>')
replace('id="lobby-scores" type="button" aria-expanded="false" aria-controls="records">TOP FIVE</button>','id="lobby-scores" type="button" aria-expanded="false" aria-controls="records">ALL-TIME TOP FIVE</button><button id="campaign-mode" type="button" aria-pressed="false">CAMPAIGN / RANKED</button>')
replace('</div>\n</section>\n\n<div class="cabinet-grid" id="cabinet"', '''</div>
 <section class="campaign-records" aria-label="Campaign high scores"><div class="campaign-statusbar"><span id="campaign-progress" class="campaign-progress"></span><span id="campaign-gate" class="campaign-gate"></span></div><div class="campaign-board"><h2>ALL-TIME / TOP FIVE</h2><ol id="campaign-all-rows"></ol></div><div class="campaign-board"><h2 id="campaign-track-title">TRACK / TOP FIVE</h2><ol id="campaign-track-rows"></ol></div><p>Local playtest scores · highest raw arcade score established in an eligible run. Progress is saved on this viewer.</p></section>
</section>

<div class="cabinet-grid" id="cabinet"''')
replace('<span id="match-difficulty"></span>','<span id="match-difficulty"></span><span id="match-track-best"></span>')

replace('enterkeyhint="done"><div class="record-controls">','enterkeyhint="done" aria-describedby="record-name-hint"><div id="record-name-hint" role="status"></div><div class="record-controls">')
m=re.search(r'<style>(.*?)</style>',s,re.S);prev=m.group(1);new=prev+'\n'+path('precision.css')+'\n'+path('campaign.css');assert sha(prev) in s;s=s[:m.start(1)]+new+s[m.end(1):];s=s.replace(sha(prev),sha(new),1)
(root/'index.html').write_text(s);print('Built',len(s.encode()),'bytes')
