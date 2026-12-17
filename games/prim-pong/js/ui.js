// Only this adapter creates DOM elements or sound. The engine stays testable in Node.
import {cleanAlias} from './config.js';
import {validAlias} from './arcade-board.js';
const $=id=>document.getElementById(id);
function el(parent,tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;parent.appendChild(e);return e;}
export function createUI(s,store,scope){
 const canvas=$('court');let engine=null,audio=null,panel=null,serial=0;
 const log=text=>{$('log').textContent=text;};
 function beep(freq,length=.06,kind='square',volume=.045){
  if(!s.sfx)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});const oscillator=audio.createOscillator(),gain=audio.createGain();oscillator.type=kind;oscillator.frequency.value=freq;gain.gain.setValueAtTime(volume,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+length);oscillator.connect(gain);gain.connect(audio.destination);oscillator.start();oscillator.stop(audio.currentTime+length);}catch{}
 }
 function clearNotices(){const layer=$('script-floaters');layer.textContent='';layer.hidden=true;}
 function notice(data){
  const layer=$('script-floaters');layer.hidden=false;
  const win=el(layer,'section','script-notice');win.setAttribute('role','group');win.setAttribute('aria-label','Simulated script run-time error');win.style.left=data.left+'%';win.style.top=data.top+'%';
  const title=el(win,'div','notice-title');el(title,'span','','Script Warning/Error/Debug');const close=el(title,'button','notice-close','×');close.type='button';close.setAttribute('aria-label','Dismiss simulated script error');
  const body=el(win,'div','notice-body'),head=el(body,'div','notice-object'),symbol=el(head,'span','notice-icon','!');symbol.setAttribute('aria-hidden','true');el(head,'span','notice-label','Script run-time error');
  el(body,'div','notice-detail','Object: '+data.object);el(body,'div','notice-detail','Script: '+data.script);el(body,'div','notice-error',data.message);
  const actions=el(win,'div','notice-actions'),ok=el(actions,'button','notice-ok','OK');ok.type='button';
  const dismiss=e=>{e.stopPropagation();win.remove();if(!layer.firstChild)layer.hidden=true;if(s.phase==='play')canvas.focus();};
  close.addEventListener('click',dismiss);ok.addEventListener('click',dismiss);
 }
 function overlay(title,desc,button){$('dialog-title').textContent=title;$('dialog-text').textContent=desc;$('start').textContent=button;$('overlay').hidden=false;}
 function update(){
  const active=s.phase==='play'||s.phase==='paused',claim=store.hasPending(),waiting=store.status().pending,p1=s.names[0]||'YOU / P1',p2=s.mode==='bot'?'AFK BOT':s.names[1]||'P2 / ALT';
  $('score-left').textContent=String(s.scores[0]).padStart(2,'0');$('score-right').textContent=String(s.scores[1]).padStart(2,'0');
  $('left-name').textContent=p1;$('right-name').textContent=p2;$('right-sub').textContent=s.mode==='bot'?'NO MOD':'FULL PERM';
  $('mode').value=s.mode;$('mode').disabled=active||claim||waiting;
  $('p1-alias').disabled=active||claim||waiting;$('p2-alias').disabled=active||claim||waiting;$('p2-label').hidden=s.mode==='bot';$('p2-alias').hidden=s.mode==='bot';
  if(document.activeElement!==$('p1-alias'))$('p1-alias').value=s.names[0];
  if(document.activeElement!==$('p2-alias'))$('p2-alias').value=s.names[1];
  const eligible=validAlias(s.names[0])&&s.mode==='bot'&&s.chaos;
  $('rank-state').textContent=(!eligible||s.match?.practice)?'PRACTICE · UNRANKED':'RANKABLE · SOLO CHAOS';
  $('start').disabled=waiting;$('reset').disabled=waiting;$('reset').textContent=claim?'DISCARD SCORE':'RESET';$('chaos').disabled=claim||waiting;$('pause').disabled=!active||waiting;$('pause').textContent=s.phase==='paused'?'RESUME':'PAUSE';
  $('test-chaos').disabled=s.phase!=='play'||!s.chaos||waiting;
  $('chaos').textContent='CHAOS: '+(s.chaos?'ON':'OFF');$('chaos').setAttribute('aria-pressed',String(s.chaos));$('sound').textContent='SFX: '+(s.sfx?'ON':'OFF');$('sound').setAttribute('aria-pressed',String(s.sfx));
  $('help').textContent=s.mode==='bot'?'W / S • mouse / touch':'P1: W / S · P2: ↑ / ↓';
  if(s.phase==='ready')overlay('REZ THE BALL.','First to 7. W / S, mouse or touch. Solo chaos wins qualify with a valid alias.','[ REZ GAME ]');
  else if(s.phase==='paused')overlay('AWAY FROM KEYBOARD','Match score saved where viewer storage is available.','[ RESUME ]');
  else if(s.phase==='over')overlay(s.scores[0]>s.scores[1]?'YOU ARE THE LAG.':s.mode==='bot'?'OUTPLAYED BY A PRIM.':'P2 HAS THE BIG PRIM.',s.scores[0]+' — '+s.scores[1]+'  //  '+(store.hasPending()?'Claim your machine score.':store.status().ack==='saved'?'Best score saved':store.status().ack==='miss'?'Not a new best score':'Match complete'),store.hasPending()?'[ SAVE SCORE ]':'[ PLAY AGAIN ]');
  else $('overlay').hidden=true;
 }
 function renderScores(){
  const result=store.leaderboard(),status=store.status(),body=$('leaderboard-body');
  const messages={saved:'SCORE SAVED',miss:'NOT A NEW TOP FIVE',refresh:'MACHINE SYNC OK',invalid:'INVALID ENTRY',error:'MACHINE STORAGE ERROR',cancelled:'SYNC CANCELLED'};
  $('score-status').textContent=(status.pending?'WAITING FOR LSL':result.source==='arcade'?'THIS MACHINE · '+(messages[status.ack]||'SAVED SNAPSHOT'):result.source==='local'?'LOCAL PREVIEW · '+(messages[status.ack]||'TOP FIVE'):'TEMPORARY PREVIEW');
  $('bridge-actions').hidden=!status.pending;
  $('refresh-scores').disabled=!status.machine||status.pending||store.hasPending();
  $('utility-close').disabled=status.pending;$('instructions-open').disabled=status.pending;
  body.textContent='';
  if(!result.rows.length){const row=el(body,'tr'),cell=el(row,'td','',status.pending?'Awaiting machine response…':'No qualifying scores yet.');cell.colSpan=4;cell.style.textAlign='center';}
  else result.rows.forEach((r,i)=>{const row=el(body,'tr');[i+1,r.name,'7 – '+r.against,(r.ms/1000).toFixed(1)+'s'].forEach(v=>el(row,'td','',String(v)));});
  if(status.pending)setTimeout(()=>{$('bridge-message').textContent='No reply yet? Make sure the machine script is running and your SL viewer permits media navigation. Retry or return to the game.';},8000);
 }
 function openPanel(type){
  if(s.phase==='play')engine.pause();
  panel=type;$('utility').hidden=false;$('scores-panel').hidden=type!=='scores';$('instructions-panel').hidden=type!=='instructions';
  $('utility-title').textContent=type==='scores'?'REGION / ARCADE SCOREBOARD':'CONTROLS / INSTRUCTIONS';
  if(type==='scores')renderScores();
  $('utility').scrollIntoView({block:'nearest'});
 }
 function closePanel(){panel=null;serial++;$('utility').hidden=true;canvas.focus();canvas.scrollIntoView({block:'nearest'});}
 function bind(e){
  engine=e;$('board-name').textContent=scope.region+' / '+(scope.rez.length>18?scope.rez.slice(0,8)+'…':scope.rez);$('board-name').title=scope.region+' / '+scope.rez;
  function startAction(){if(store.status().pending)return;if(store.hasPending()){try{store.submit();}catch(e){log('[SYSTEM] '+e.message);}return;}if(panel)closePanel();engine.start();canvas.focus();}
  $('start').addEventListener('click',startAction);
  $('pause').addEventListener('click',()=>{if(panel)closePanel();engine.pause();if(s.phase==='play')canvas.focus();});
  $('reset').addEventListener('click',()=>{store.discard();engine.reset();canvas.focus();});
  $('mode').addEventListener('change',event=>engine.setMode(event.target.value));
  [['p1-alias',0],['p2-alias',1]].forEach(([id,i])=>$(id).addEventListener('input',event=>{s.names[i]=cleanAlias(event.target.value);store.saveSettings(s);update();}));
  $('chaos').addEventListener('click',()=>{engine.setChaos(!s.chaos);if(s.phase==='play')canvas.focus();});
  $('test-chaos').addEventListener('click',()=>{engine.forceEvent();canvas.focus();});
  $('sound').addEventListener('click',()=>{s.sfx=!s.sfx;if(s.sfx)beep(440,.1,'triangle');store.saveSettings(s);update();if(s.phase==='play')canvas.focus();});
  $('scores-open').addEventListener('click',()=>openPanel('scores'));$('instructions-open').addEventListener('click',()=>openPanel('instructions'));$('utility-close').addEventListener('click',closePanel);
  $('refresh-scores').addEventListener('click',()=>store.refresh());
  $('retry-bridge').addEventListener('click',()=>store.retry());$('cancel-bridge').addEventListener('click',()=>store.cancel());
 }
 return {canvas,log,beep,notice,clearNotices,update,bind,renderScores,openScores:()=>openPanel('scores')};
}
