"""Build from Impact Circuit's index.html (bf41587)."""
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
# Reuse original ImpactFX source. The baseline carries it inline.
old=re.search(r'<script id="app">(.*?)</script>',s,re.S).group(1)
# exact module boundaries are taken from the original source marker
app=path('app.js')
original=(root/'dev'/'impact-fx.js').read_text()
assert '/*__IMPACT_FX__*/' in app
app=app.replace('/*__IMPACT_FX__*/',original)
# Place voice data and factory in the existing CSP-hashed app script. No asset requests.
block('app',path('audio-bank.js')+path('arena-audio.js')+path('integrity-rules.js')+"\nwindow.PrimAudio=window.PrimAudioFactory.create(window,window.PrimSoundBank,(()=>{try{return localStorage}catch{return null}})());\n"+app)
polish=re.search(r'<script id="orbit-polish">(.*?)</script>',s,re.S).group(1)
polish=polish.replace('ctx=null,master=null,','').replace(',failed=false','')
start=polish.index('function init()');end=polish.index('function button(e)',start)
polish=polish[:start]+"""// Use the same shared sample player as the arena. The menu preference stays independent.
function emit(kind,unlock=false){
 if(!prefs.sfx||document.hidden||lobby.hidden)return;
 const wall=performance.now();if(wall-lastSound<24)return;lastSound=wall;
 window.PrimAudio.menu(kind,unlock);
}
"""+polish[end:]
polish=polish.replace('if(master)master.gain.value=.22;','').replace('else if(master)master.gain.value=0','')
polish=re.sub(r"window.addEventListener\('pagehide',\(\)=>\{[^\n]+\n",'',polish)
block('orbit-polish',polish)
replace('PRIMPONG / ORBIT — Impact Circuit','PRIMPONG / ORBIT — Arena Sound')
replace('ORBIT / IMPACT CIRCUIT','ORBIT / ARENA SOUND')
replace('id="sound" aria-pressed="false">SFX OFF','id="sound" aria-pressed="true">SFX ON')
replace('<label for="media-brightness">VIDEO BRIGHTNESS','<label for="sound-effects">IMPACTS <input id="sound-effects" type="range" min="0" max="100" value="48"></label><label for="sound-voice">ANNOUNCER <input id="sound-voice" type="range" min="0" max="100" value="52"></label><label for="sound-crowd">CROWD <input id="sound-crowd" type="range" min="0" max="100" value="38"></label><label for="media-brightness">VIDEO BRIGHTNESS')
replace('<label for="track-volume">VOLUME','<label for="track-volume">MUSIC')
(root/'index.html').write_text(s);print('Built',len(s.encode()),'bytes')
