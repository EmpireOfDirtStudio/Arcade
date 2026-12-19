"""Incremental Precision Lab prototype from Arena Sound at 95c6ff1."""
from pathlib import Path
import re,hashlib,base64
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
block('rules',rules)
old=re.search(r'<script id="app">(.*?)</script>',s,re.S).group(1)
start=old.index("(()=>{\n'use strict';\nconst {C,clamp")
prefix=old[:start].replace("case 'power': fx(", "case 'precisionCatch': fx('ready',.75,pan,.8);break;\n   case 'precisionRelease': fx('spike',.8,pan,1.18);break;\n   case 'power': fx(")
block('app',prefix+path('app.js').replace('/*__IMPACT_FX__*/',path('impact-fx.js')).replace('/*__KINETIC_FX__*/',path('kinetic-fx.js')))
replace('PRIMPONG / ORBIT — Arena Sound','PRIMPONG / ORBIT — Precision Lab')
replace('ORBIT / ARENA SOUND','ORBIT / PRECISION LAB')
replace('<div id="spike-deck"', '<div id="precision-controls" class="precision-controls" hidden><span id="precision-label">AIM THE PRIM</span><button id="precision-release" type="button">RELEASE</button></div><div id="spike-deck"')
replace('>TEST PICKUP</button><button id="sound"', '>TEST PICKUP</button><button id="test-precision" title="Spawn precision pickup; unranked">TEST PRECISION</button><button id="sound"')
replace('<b>TRACK END</b> Leading score wins','<b>PRECISION</b> Collect · catch · aim · release (Space / Enter or button)</span><span><b>TRACK END</b> Leading score wins')
replace('Ranked solo wins and completed-track survivors with grief on.', 'Precision Lab scores are isolated from the published game. Ranked solo wins and completed-track survivors with grief on.')
replace('enterkeyhint="done"><div class="record-controls">','enterkeyhint="done" aria-describedby="record-name-hint"><div id="record-name-hint" role="status"></div><div class="record-controls">')
m=re.search(r'<style>(.*?)</style>',s,re.S);prev=m.group(1);new=prev+'\n'+path('precision.css');assert sha(prev) in s;s=s[:m.start(1)]+new+s[m.end(1):];s=s.replace(sha(prev),sha(new),1)
(root/'index.html').write_text(s);print('Built',len(s.encode()),'bytes')
