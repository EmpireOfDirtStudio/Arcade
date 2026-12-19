from pathlib import Path
import re,hashlib,base64
root=Path(__file__).parent
def sha(s):return base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()
s=(root/'baseline.html').read_text()
def replace(old,new):
 global s
 assert s.count(old)==1,(old[:100],s.count(old));s=s.replace(old,new,1)
def block(id,new):
 global s
 m=re.search(r'<script id="'+id+r'">(.*?)</script>',s,re.S);assert m
 prev=m.group(1);assert sha(prev) in s
 s=s[:m.start(1)]+new+s[m.end(1):];s=s.replace(sha(prev),sha(new),1)
rules=re.search(r'<script id="rules">(.*?)</script>',s,re.S).group(1)
def path(n):return (root/'dev'/n).read_text()
# Preserve the tested Strike module. Replace only Records, Power, and the game.
for name,file in [('PrimRecords','records-rules.js'),('PrimPower','power-rules.js'),('PrimPongConcept','rules.js')]:
 m=re.search(r'\(function\(root\)\{(?:(?!\(function\(root\)\{).)*?root\.'+name+r'=.*?\}\)\(typeof window===\'object\'\?window:globalThis\);',rules,re.S);assert m,name
 data=path(file).strip()
 if name=='PrimPongConcept':
  data=re.sub(r'function topFive\(list,entry\)\{[^\n]*\}\n','',data,count=1).replace('types,createGame,topFive};','types,createGame,topFive:root.PrimRecords.top};')
  data=path('arcade-rules.js').strip()+'\n\n'+data
 rules=rules[:m.start()]+data+rules[m.end():]
block('rules',rules)
block('app',path('app.js').replace('/*__IMPACT_FX__*/',path('impact-fx.js')))
replace('PRIMPONG / ORBIT — Collision Music Lab','PRIMPONG / ORBIT — Impact Circuit')
replace('ORBIT / COLLISION MUSIC LAB','ORBIT / IMPACT CIRCUIT')
# Both sides have their own independent HUD score and multiplier.
for n in [1,2]:
 name=f'<small id="name{n}">'+('P1 / LOCAL' if n==1 else 'AFK BOT')+'</small>'
 replace(name,name+f'<div class="arcade-tally" aria-label="Player {n} arcade score"><span id="arcade-score{n}" class="arcade-num">0</span><strong id="arcade-combo{n}" class="arcade-mult" data-hot="false">×1</strong><span id="arcade-chain{n}" class="arcade-chain">0 CHAIN</span></div>')
replace('<label for="alias">PLAYER ALIAS</label><input id="alias" maxlength="20" placeholder="Guest">','<label for="alias">DEFAULT ALIAS (OPTIONAL)</label><input id="alias" maxlength="20" autocomplete="off" placeholder="Enter name after match">')
entry='''<form id="record-entry" hidden autocomplete="off" aria-label="Enter arcade high score"><div class="record-scoreline"><span>FINAL SCORE <strong id="record-total">0</strong></span><span id="record-chain"></span></div><label for="record-name">ENTER YOUR NAME</label><input id="record-name" name="alias" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="YOUR NAME" enterkeyhint="done"><div class="record-controls"><button id="record-skip" type="button">SKIP</button><button id="record-save" type="submit" class="primary" disabled>SAVE SCORE ↵</button></div></form>'''
replace('<p id="record-result" role="status" hidden></p>','<p id="record-result" role="status" hidden></p>'+entry)
meter='<div id="spike-deck" class="spike-deck" aria-label="Spike charge meters">'
for n in [1,2]:
 meter+=f'<div id="spike-side{n}" class="spike-side"'+(' hidden' if n==2 else '')+f'><span>P{n} SPIKE</span><span class="spike-track" aria-hidden="true"><span class="spike-fill" id="spike-fill-{n}"></span></span><strong id="spike-label-{n}">0%</strong></div>'
meter+='</div>'
replace('<div class="toolbar"><div class="tool-group',meter+'<div class="toolbar"><div class="tool-group')
replace('<th>RANK / ALIAS</th><th>SCORE</th><th>TRACK / MODE</th><th>BEAT HIT</th><th>RALLY</th>','<th>RANK / ALIAS</th><th>ARCADE</th><th>MATCH</th><th>TRACK / MODE</th><th>BEAT HIT</th><th>CHAIN / RALLY</th>')
replace('Ranked solo wins with grief on. Sorted by point share, points won, beat hit rate, then best rally. Test events and local 2P are excluded.','Ranked solo wins and completed-track survivors with grief on. Highest arcade score first; match performance breaks ties. Test events, local 2P and section practice are unranked.')
replace('<b>4 RETURNS</b> Paddle upgrade','<b>4 RETURNS</b> Paddle upgrade · <b>SPIKE</b> Timed strikes charge &amp; spend')
m=re.search(r'<style>(.*?)</style>',s,re.S);prev=m.group(1);new=prev+'\n'+path('impact.css')
assert sha(prev) in s;s=s[:m.start(1)]+new+s[m.end(1):];s=s.replace(sha(prev),sha(new),1)
(root/'index.html').write_text(s);print('Built',len(s.encode()),'bytes')
