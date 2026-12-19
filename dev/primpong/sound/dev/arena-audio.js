(function(root){
'use strict';
const RATE=22050, LIMIT=12, KEY='eod-primpong-audio-v1';
function create(env,bank,storage){
 let ctx=null,bus={},enabled=true,failed=false,active=[],voice=null,crowd=null,served=false,firstGo=false,lastVoice=-1e6,lastCrowd=-1e6;
 let combo=[1,1],levels={effects:.48,voice:.52,crowd:.38},last={};
 const buffers=new Map();
 try{const p=JSON.parse(storage?.getItem(KEY)||'null');if(p){enabled=p.enabled!==false;for(const k of Object.keys(levels))if(Number.isFinite(p[k]))levels[k]=Math.max(0,Math.min(1,p[k]));}}catch{}
 function apply(){if(!ctx)return;for(const k of Object.keys(levels))bus[k].gain.value=enabled?levels[k]:0;}
 function save(){try{storage?.setItem(KEY,JSON.stringify({...levels,enabled}));}catch{}}
 function unlock(){
  if(failed)return false;
  try{
   if(!ctx||ctx.state==='closed'){
    const AC=env.AudioContext||env.webkitAudioContext;if(!AC){failed=true;return false;}
    ctx=new AC();buffers.clear();active=[];voice=crowd=null;
    const master=ctx.createGain();master.gain.value=.69;
    const comp=ctx.createDynamicsCompressor?ctx.createDynamicsCompressor():null;
    if(comp){comp.threshold.value=-16;comp.knee.value=12;comp.ratio.value=4;master.connect(comp);comp.connect(ctx.destination);}else master.connect(ctx.destination);
    for(const k of ['effects','voice','crowd','menu']){bus[k]=ctx.createGain();bus[k].connect(master);}
    bus.menu.gain.value=.40;apply();
   }
   if(ctx.state==='suspended'||ctx.state==='interrupted')Promise.resolve(ctx.resume()).catch(()=>{});
   return true;
  }catch{failed=true;return false;}
 }
 function buffer(id){
  if(buffers.has(id))return buffers.get(id);
  if(!bank[id]||!ctx)return null;
  const raw=atob(bank[id]),b=ctx.createBuffer(1,raw.length,RATE),data=b.getChannelData(0);
  for(let i=0;i<raw.length;i++){const v=raw.charCodeAt(i)/127.5-1;data[i]=Math.sign(v)*Math.expm1(Math.abs(v)*Math.log(256))/255;}
  buffers.set(id,b);return b;
 }
 function stop(a){if(!a)return;try{a.src.stop();}catch{}try{a.src.disconnect();a.gain.disconnect();a.pan?.disconnect();}catch{}active=active.filter(x=>x!==a);if(voice===a)voice=null;if(crowd===a)crowd=null;}
 function play(id,channel='effects',volume=1,pan=0,rate=1){
  if(!ctx||ctx.state!=='running'||(channel!=='menu'&&(!enabled||levels[channel]===0)))return null;
  try{
   const now=ctx.currentTime;
   if(active.length>=LIMIT){const oldest=active.find(a=>a.channel==='effects'||a.channel==='menu');if(!oldest)return null;stop(oldest);}
   const buf=buffer(id);if(!buf)return null;
   const src=ctx.createBufferSource(),gain=ctx.createGain(),p=ctx.createStereoPanner?.();src.buffer=buf;src.playbackRate.value=rate;gain.gain.value=volume;
   src.connect(gain);if(p){p.pan.value=Math.max(-1,Math.min(1,pan));gain.connect(p);p.connect(bus[channel]);}else gain.connect(bus[channel]);
   const a={src,gain,pan:p,channel,end:now+buf.duration/rate,priority:0};active.push(a);src.onended=()=>{if(active.includes(a))stop(a);};src.start();return a;
  }catch{return null;}
 }
 const now=()=>ctx?.currentTime??0;
 function fx(id,vol=1,pan=0,rate=1,cool=.045){if(now()-(last[id]??-1e6)<cool)return;if(play(id,'effects',vol,pan,rate))last[id]=now();}
 function say(id,priority=1){
  if(!enabled||!ctx||!levels.voice)return;
  if(voice&&now()>=voice.end){stop(voice);}if(voice&&now()<voice.end){if(priority<=voice.priority)return;stop(voice);}
  if(priority<4&&now()-lastVoice<1.65)return;
  const a=play(id,'voice',.94);if(a){a.priority=priority;voice=a;lastVoice=now();}
 }
 function cheer(big=false){
  if(!enabled||!ctx||!levels.crowd)return;
  if(crowd){if(!big||crowd.priority===2)return;stop(crowd);}
  if(!big&&now()-lastCrowd<1.9)return;
  const a=play(big?'crowd_big':'crowd','crowd',big?.95:.71);if(a){a.priority=big?2:1;crowd=a;lastCrowd=now();}
 }
 function clear(){for(const a of [...active])if(a.channel!=='menu')stop(a);last={};lastVoice=lastCrowd=-1e6;}
 function reset(){clear();combo=[1,1];served=false;firstGo=false;}
 function human(side,s){return side===0||s.mode==='local';}
 function milestone(e,s){
  const side=e.side;if(side!==0&&side!==1||!human(side,s))return;
  const n=e.multiplier||1,old=combo[side];combo[side]=n;
  if(n>old){fx('combo',.72,side?.48:-.48,1+(n-2)*.08);say('v_combo'+n,n===5?4:2);cheer(n>=4);}
 }
 function event(e,s){
  if(!enabled)return;
  const side=e.side,pan=side===0?-.46:side===1?.46:Math.max(-.45,Math.min(.45,(e.x||0)/24));
  switch(e.type){
   case 'serve': if(!served){served=true;fx('ready',.6);say('v_ready',5);}break;
   case 'hit': if(e.main){fx('paddle',.84,pan,.96+(e.intensity||0)*.12);milestone(e,s);}break;
   case 'wall': if(e.main){fx(e.cue==='WOOD'?'wood':'wall',e.synced?.58:.29,pan,e.synced?1.02:.92,.065);}break;
   case 'strikeResult':
    if(human(side,s)){if(e.grade==='PERFECT'||e.grade==='BEAT'){fx(e.powered?'spike':e.grade==='PERFECT'?'perfect':'beat',e.powered?1:.73,pan);milestone(e,s);if(e.powered){say('v_spike',4);cheer(true);}else if(e.grade==='PERFECT'){say('v_perfect',1);}}}
    break;
   case 'power': fx(['phantom','multi','invert','particle'].includes(e.kind)?e.kind:'pickup',.8,pan);break;
   case 'pickupSpawn': fx('pickup',.53,pan);break;
   case 'event': fx(e.kind==='mega'?'upgrade':'glitch',.56);break;
   case 'upgrade': if(human(side,s))fx('upgrade',.62,pan);break;
   case 'phantomPass': fx('phantom',.55,pan,.83);break;
   case 'point':
    combo[1-side]=1;
    if(human(side,s)){fx('goal',.82,pan);cheer();if(s.matchRule==='seven'&&s.score[side]===6)say('v_match',4);else if(s.score[side]!==7)say('v_point',2);}
    else fx('loss',.72,pan);break;
   case 'over':
    // Cancel previous speech rather than playing over the result. No music transport changes.
    if(voice)stop(voice);
    if(side===-1){say('v_draw',5);cheer();}
    else if(side===0||s.mode==='local'){say('v_win',5);cheer(true);}
    else if(e.reason==='track'){say('v_survive',5);cheer();}
    else say('v_lose',5);
    break;
  }
 }
 function go(){fx('ready',.78,0,1.3);if(!firstGo){firstGo=true;if(voice)stop(voice);say('v_go',5);}}
 function menu(kind,gesture=false){if(gesture)unlock();const confirm=['launch','open','sample','toggle'].includes(kind);play(confirm?'confirm':'menu','menu',kind==='hover'?.35:.67,0,kind==='close'?.86:kind==='move'?1.08:1);}
 function setEnabled(v){enabled=!!v;apply();if(!enabled)clear();save();}
 function setLevel(k,v){if(!(k in levels)||!Number.isFinite(v))return;levels[k]=Math.max(0,Math.min(1,v));apply();if(levels[k]===0){for(const a of [...active])if(a.channel===k)stop(a);}save();}
 function close(){for(const a of [...active])stop(a);if(ctx&&ctx.state!=='closed')try{Promise.resolve(ctx.close()).catch(()=>{});}catch{}ctx=null;buffers.clear();bus={};}
 return {unlock,clear,reset,event,go,menu,close,setEnabled,setLevel,state:()=>({enabled,...levels,active:active.length,voice:!!voice,crowd:!!crowd,decoded:buffers.size,available:!failed})};
}
root.PrimAudioFactory={create,RATE,LIMIT,KEY};
})(typeof window==='object'?window:globalThis);
