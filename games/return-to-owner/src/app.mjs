import {CFG,createScoreStore,createStepper,createInput,movement,safeAlias} from './core.mjs';
import {createSimulation} from './physics.mjs';
import {createRenderer} from './renderer.mjs';
import {CAMERA,stepZoom} from './sandbox.mjs';

const $=id=>document.getElementById(id);
const T_URL='https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js';
const R_URL='https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.19.3/rapier.mjs';
let render,sim,input,stepper,frameId=0,lastFrame=null,chaos=true,sound=false,ctx=null,nextNotice=9,noticeEnd=0,noticeIndex=0,runSaved=false,failure=false,screen=$('viewport');
let powerToastEnd=0,flashUntil=0,lastZoomWheel=-Infinity;
let store;try{store=createScoreStore(localStorage);}catch{store=createScoreStore(null);}
const notices=[
 ['SCRIPT ERROR','Stack-heap collision','Object / cleanup_controller.lsl'],
 ['REGION MESSAGE','Region restart scheduled','Autoreturn will resume when the region becomes available.'],
 ['ASSET SERVER','Inventory request timed out','Request queued for retry.'],
 ['RENDERING','Texture fetch stalled','Cached textures may be displayed.'],
 ['PARCEL','Object return delayed','The parcel contains unreturned objects.']
];
function overlay(label,title,text,button,enabled=true){
 $('overlay').hidden=false;$('dialog-label').textContent=label;$('dialog-title').textContent=title;$('dialog-text').textContent=text;$('start').textContent=button;$('start').disabled=!enabled;
}
function hideOverlay(){$('overlay').hidden=true;}
function setStatus(message){$('phase-label').textContent=message;}
function updateScores(){
 const rows=$('rows');rows.replaceChildren();
 if(!store.rows.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=3;td.textContent='No completed runs yet.';tr.append(td);rows.append(tr);}
 else store.rows.forEach((r,i)=>{const tr=document.createElement('tr');[String(i+1).padStart(2,'0'),r.name,String(r.score)].forEach(x=>{const td=document.createElement('td');td.textContent=x;tr.append(td);});rows.append(tr);});
 $('store-status').textContent=store.persistent?'Stored on this browser':'Session storage only';
}
function updateHUD(){
 if(!sim)return;const snapshot=sim.snapshot(),s=snapshot.state;
 $('score').textContent=String(s.score).padStart(5,'0');$('wave').textContent=String(s.wave).padStart(2,'0');$('remaining').textContent=String(s.phase==='ready'?'—':snapshot.items.size);
 $('best').textContent='BEST '+String(store.rows[0]?.score||0).padStart(5,'0');
 $('health').setAttribute('aria-label',s.lives+' lives');[...$('health').children].forEach((n,i)=>n.classList.toggle('lost',i>=s.lives));
 $('pause').disabled=!['play','intermission','paused'].includes(s.phase);$('pause').textContent=s.phase==='paused'?'RESUME':'PAUSE';
 $('break-banner').hidden=s.phase!=='intermission';
 if(s.phase==='intermission'){$('break-title').textContent='WAVE '+String(s.wave).padStart(2,'0')+' CLEARED';$('break-count').textContent='NEXT WAVE IN '+Math.max(1,Math.ceil(s.breakLeft))+'s';}
 const {pickups,timers}=snapshot.powers;const onField=pickups.size,p=snapshot.precision;
 $('power-status').hidden=s.phase==='ready'||s.phase==='over';
 $('precision-status').hidden=s.phase==='ready'||s.phase==='over';
 $('precision-status').classList.toggle('hot',p.multiplier>1);
 $('precision-status').textContent='TAP '+p.tapRPM+' RPM'+(p.shots?' · '+p.accuracy+'%'+(p.streak?' · '+p.streak+' HIT':''):'');
 $('power-on-field').hidden=!onField;$('power-on-field').textContent=onField+' PICKUP'+(onField===1?'':'S')+' ON FIELD';
 $('power-boost').hidden=timers.boost<=0;$('boost-time').textContent=timers.boost.toFixed(1);
 $('power-shield').hidden=timers.shield<=0;$('shield-time').textContent=timers.shield.toFixed(1);
}
function focusGame(){screen.focus({preventScroll:true});}
function updateZoomUI(){
 if(!render)return;const z=render.zoom;$('zoom-reset').textContent=Math.round(z*100)+'%';
 $('zoom-out').disabled=z<=CAMERA.minZoom+.001;$('zoom-in').disabled=z>=CAMERA.maxZoom-.001;$('zoom-reset').disabled=false;
}
function zoomBy(direction){if(!render||failure)return;render.setZoom(direction===0?CAMERA.defaultZoom:stepZoom(render.zoom,direction));updateZoomUI();}

function playTone(type){
 if(!sound||!ctx||ctx.state!=='running')return;
 const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain(),f=type==='damage'?93:type==='returned'?420:type==='powerCollect'?650:175;
 o.type=type==='damage'?'triangle':'sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(type==='returned'?200:type==='powerCollect'?880:Math.max(30,f*.54),t+.10);
 g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.045,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.14);
}
function resetNotices(){nextNotice=9;noticeEnd=0;noticeIndex=0;flashUntil=0;$('notice').hidden=true;$('flash').classList.remove('active');}
function events(type,data){
 render.visualEvent(type,data);
 if(type==='clear'){resetNotices();powerToastEnd=0;$('power-toast').hidden=true;return;}
 if(type==='start'){hideOverlay();setStatus('RECLAIMING PARCEL');runSaved=false;focusGame();}
 if(type==='pause'){overlay('RUN SUSPENDED','Paused.','The simulation is frozen. Resume when ready.','RESUME');setStatus('PAUSED');}
 if(type==='resume'){hideOverlay();setStatus(data?.phase==='intermission'?'WAVE CLEARED / STANDBY':'RECLAIMING PARCEL');focusGame();}
 if(type==='wave'){setStatus('PARCEL / WAVE '+String(data.wave).padStart(2,'0'));}
 if(type==='intermission'){setStatus('WAVE CLEARED / STANDBY');$('notice').hidden=true;flashUntil=0;nextNotice=Math.max(nextNotice,sim.state.activeElapsed+5);updateHUD();}
 if(type==='returned')playTone(type);
 if(type==='powerCollect'){playTone(type);$('power-name').textContent=data.name;$('power-detail').textContent=data.detail;$('power-toast').hidden=false;powerToastEnd=sim.state.elapsed+2.8;updateHUD();}
 if(type==='damage'){playTone(type);flashUntil=sim.state.elapsed+.22;$('flash').classList.add('active');}
 if(type==='over'){
   if(!runSaved){store.save(safeAlias($('alias').value),data.score);runSaved=true;}updateScores();overlay('PARCEL RECLAMATION FAILED','Returned to owner.',data.score.toLocaleString()+' points. Another delivery of abandoned prims awaits.','RETRY');setStatus('AVATAR DISCONNECTED');$('notice').hidden=true;$('power-toast').hidden=true;input?.reset();
 }
}
function togglePause(){if(!sim||failure)return;sim.pause();input?.reset();updateHUD();}
function startOrResume(){
 if(failure){location.reload();return;}if(!sim)return;
 if(sim.state.phase==='paused'){sim.pause();}else if(sim.state.phase==='ready'||sim.state.phase==='over'){sim.start();}else return;
 input.reset();stepper.reset();updateHUD();focusGame();
}
function ready(){
 resetNotices();setStatus('SANDBOX / READY');overlay('SANDBOX RECLAMATION','Return the prims.','Clear abandoned objects before they collide with you. Large objects fragment into smaller ones. Collect power-ups. Tap accurate single shots to build firing speed, or hold for standard full auto.','START RUN');updateHUD();
}
function timedNotices(s){
 if(s.elapsed>=powerToastEnd)$('power-toast').hidden=true;
 $('flash').classList.toggle('active',s.elapsed<flashUntil);
 if(!chaos||s.phase!=='play')return;
 if(s.activeElapsed>=noticeEnd)$('notice').hidden=true;
 if(s.activeElapsed>=nextNotice){const n=notices[noticeIndex++%notices.length];$('notice-type').textContent=n[0];$('notice-title').textContent=n[1];$('notice-detail').textContent=n[2];$('notice').hidden=false;noticeEnd=s.activeElapsed+3.4;nextNotice=s.activeElapsed+Math.max(7,12-s.wave*.35);}
}
function frame(now){
 if(failure)return;
 const dt=lastFrame===null?0:Math.min(.1,(now-lastFrame)/1000);lastFrame=now;
 let raw=input.read(),move=movement(raw.x,raw.z,render.forward,render.right),target=raw.manual?render.target(raw.pointer):null;
 stepper.tick(now,step=>{
   const fired=sim.step(step,{move,fire:raw.fire,manual:raw.manual,single:raw.single,target});
   if(fired&&raw.single){input.consumeTap();raw=input.read();target=raw.manual?render.target(raw.pointer):null;}
 });
 render.render(sim.snapshot(),sim.state.phase==='paused'?0:dt);
 timedNotices(sim.state);if(!frame.lastUI||now-frame.lastUI>85){frame.lastUI=now;updateHUD();}
 frameId=requestAnimationFrame(guardedFrame);
}
function guardedFrame(now){try{frame(now);}catch(e){fail(e);}}
function fail(err){
 if(failure)return;failure=true;cancelAnimationFrame(frameId);input?.reset();console.error(err);
 const msg=String(err?.message||err||'Unknown error').slice(0,180);
 overlay('ENGINE UNAVAILABLE','Cannot initialize 3D.','This prototype needs WebGL and WebAssembly, plus access to the pinned libraries. '+msg,'RETRY');
 $('fallback').hidden=false;setStatus('3D ENGINE OFFLINE');
 for(const id of ['pause','reset','quality','chaos','sound','zoom-in','zoom-out','zoom-reset'])$(id).disabled=true;
}
function limit(promise,ms,label){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' timed out.')),ms);})]).finally(()=>clearTimeout(timer));}
async function boot(){
 $('start').addEventListener('click',startOrResume);$('pause').addEventListener('click',togglePause);
 $('reset').addEventListener('click',()=>{if(!sim||failure)return;input.reset();sim.reset();stepper.reset();ready();});
 $('zoom-in').addEventListener('click',()=>{zoomBy(1);focusGame();});
 $('zoom-out').addEventListener('click',()=>{zoomBy(-1);focusGame();});
 $('zoom-reset').addEventListener('click',()=>{zoomBy(0);focusGame();});
 screen.addEventListener('wheel',e=>{if(!render||failure||e.ctrlKey||e.metaKey||!e.deltaY)return;e.preventDefault();const now=performance.now();if(now-lastZoomWheel<85)return;lastZoomWheel=now;zoomBy(e.deltaY<0?1:-1);},{passive:false});
 window.addEventListener('keydown',e=>{if(!render||failure||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target?.tagName||'')||e.target?.isContentEditable)return;if(e.code==='Equal'||e.code==='NumpadAdd'){e.preventDefault();zoomBy(1);}else if(e.code==='Minus'||e.code==='NumpadSubtract'){e.preventDefault();zoomBy(-1);}});
 $('quality').addEventListener('click',()=>{const q=render.quality==='HIGH'?'LOW':'HIGH';render.setQuality(q);$('quality').textContent='DETAIL: '+q;focusGame();});
 $('chaos').addEventListener('click',()=>{chaos=!chaos;$('chaos').textContent='CHAOS: '+(chaos?'ON':'OFF');$('chaos').setAttribute('aria-pressed',String(chaos));resetNotices();if(sim)nextNotice=sim.state.activeElapsed+6;focusGame();});
 $('sound').addEventListener('click',async()=>{try{ctx??=new (window.AudioContext||window.webkitAudioContext)();sound=!sound;if(sound)await ctx.resume();$('sound').textContent='SFX: '+(sound?'ON':'OFF');$('sound').setAttribute('aria-pressed',String(sound));}catch{sound=false;$('sound').textContent='SFX: OFF';}focusGame();});
 $('scores').addEventListener('click',()=>{const open=$('scoreboard').hidden;$('scoreboard').hidden=!open;$('scores').setAttribute('aria-expanded',String(open));updateScores();});
 screen.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(Error('WebGL context was lost. Reload the media page.'));});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&['play','intermission'].includes(sim?.state.phase))togglePause();});
 updateScores();
 try{
   if(typeof WebAssembly==='undefined')throw Error('WebAssembly is unavailable.');
   const [T,mod]=await limit(Promise.all([import(T_URL),import(R_URL)]),25000,'Library download');
   const R=mod.default||mod;await limit(R.init(),25000,'Rapier initialization');
   render=createRenderer(T,screen);sim=createSimulation(R,events);
   input=createInput(window,screen,togglePause);stepper=createStepper();
   for(const id of ['reset','quality','chaos','sound'])$(id).disabled=false;
   updateZoomUI();ready();render.render(sim.snapshot(),0);
   frameId=requestAnimationFrame(guardedFrame);
 }catch(e){fail(e);}
}
boot();
