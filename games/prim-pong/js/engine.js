// Pure fixed-step simulation, match lifecycle and scoring; no DOM/storage/network.
import {W,H,PW,PH,R,FIRST,PLAYER_SPEED,clamp,choose,emptyBall,cleanAlias,makeId} from './config.js';
import {createChaos} from './chaos.js';
const LOGS=['[OBJECT] llSetStatus(STATUS_PHYSICS, TRUE); hold my beer.','[SYSTEM] Texture download failed successfully.','[UNKNOWN OBJECT] who gave this thing mod perms','[SYSTEM] This object has encountered a normal amount of errors.'];
const MISSES=['[SYSTEM] Ball returned to Lost And Found.','[OBJECT] Stack-Heap Collision (emotionally).','[SYSTEM] Teleport failed. Try having a better paddle.','[PADDLE] You must be the owner to be this bad.','[SYSTEM] Your dignity is temporarily unavailable.'];
export function createEngine(s,hooks={}){
 const {log=()=>{},beep=()=>{},notice=()=>{},clearNotices=()=>{},changed=()=>{},completed=()=>{},random=Math.random}=hooks;
 const chaos=createChaos(s,{log,beep,notice,clearNotices,random});
 function clearInput(){s.keys.clear();s.pointers.clear();}
 function prepareServe(dir){s.ball=emptyBall();s.nextDir=dir||1;s.serve=.85;s.rally=0;s.copies=[];s.pv=[0,0];}
 function launch(){let a=random()*.72-.36;s.ball.vx=s.nextDir*340*Math.cos(a);s.ball.vy=340*Math.sin(a);}
 function reset(){s.scores=[0,0];s.p=[H/2,H/2];s.match=null;clearInput();chaos.resetSchedule();prepareServe(random()<.5?-1:1);s.flash=0;s.aiTarget=H/2;s.aiClock=0;s.phase='ready';log('[SYSTEM] Freshly rezzed. Somehow.');changed('reset');}
 function start(){
  if(s.phase==='paused'){s.phase='play';changed('resume');return;}
  if(s.phase==='over')reset();if(s.phase!=='ready')return;
  const p1=cleanAlias(s.names[0]),p2=s.mode==='bot'?'AFK BOT':cleanAlias(s.names[1]);
  s.match={id:makeId(),mode:s.mode,p1,p2,chaos:s.chaos,practice:!p1||(s.mode==='local'&&(!p2||p1.toLowerCase()===p2.toLowerCase())),startedAt:new Date().toISOString(),played:0};
  s.phase='play';beep(390,.12,'triangle');changed('start');
 }
 function pause(){if(s.phase==='play'){s.phase='paused';clearInput();changed('pause');}else if(s.phase==='paused')start();}
 function setMode(mode){if(!['bot','local'].includes(mode)||mode===s.mode)return;s.mode=mode;reset();}
 function setChaos(on){on=!!on;if(s.chaos===on)return;s.chaos=on;if(s.match&&s.phase!=='over')s.match.practice=true;if(!on){chaos.finish();s.chaosClock=0;}else s.nextChaos=5.5;log('[SYSTEM] '+(on?'Physics has been unsupervised.':'Fun has been disabled.'));changed('settings');}
 function forceEvent(name){if(s.phase!=='play'||!s.chaos)return;if(s.match)s.match.practice=true;chaos.start(name);changed('practice');}
 function point(who){
  if(s.phase!=='play'||![0,1].includes(who))return;
  s.scores[who]++;s.flash=.35;beep(who===0?700:150,.2,'sawtooth');if(!s.eventName)log(choose(MISSES,random));
  if(s.scores[who]>=FIRST){chaos.finish();clearInput();s.phase='over';const m=s.match;const result=m?{id:m.id,mode:m.mode,p1:m.p1,p2:m.p2,score1:s.scores[0],score2:s.scores[1],chaos:m.chaos,practice:m.practice,durationMs:Math.min(86400000,Math.round(m.played*1000)),finishedAt:new Date().toISOString()}:null;if(result)completed(result);changed('complete');return;}
  prepareServe(who===0?1:-1);changed('point');
 }
 function step(dt){
  s.elapsed+=dt;s.flash=Math.max(0,s.flash-dt);if(s.phase!=='play')return;
  if(s.match)s.match.played+=dt;chaos.tick(dt);
  const h=chaos.height(),old=s.p.slice(),frozen=s.eventName==='SIM LAG'&&s.lagHold>0;
  if(frozen)s.lagHold=Math.max(0,s.lagHold-dt);
  for(let i=0;i<2;i++){
   if(frozen){s.pv[i]=0;continue;}let input=0,target=null;
   if(i===0){input=(s.keys.has('KeyS')?1:0)-(s.keys.has('KeyW')?1:0);if(s.mode==='bot')input+=(s.keys.has('ArrowDown')?1:0)-(s.keys.has('ArrowUp')?1:0);}
   else if(s.mode==='local')input=(s.keys.has('ArrowDown')?1:0)-(s.keys.has('ArrowUp')?1:0);
   for(const v of s.pointers.values())if(v.side===i)target=v.y;
   if(i===1&&s.mode==='bot'){s.aiClock-=dt;if(s.aiClock<=0){s.aiClock=.17+random()*.13;const t=Math.max(0,(W-50-s.ball.x)/Math.max(1,s.ball.vx));let y=s.ball.vx>0?s.ball.y+s.ball.vy*Math.min(t,.7):H/2;while(y<R||y>H-R){if(y<R)y=2*R-y;else y=2*(H-R)-y;}s.aiTarget=y+(random()-.5)*49;}s.p[i]+=clamp((s.aiTarget-s.p[i])/26,-1,1)*278*dt;}
   else if(input)s.p[i]+=clamp(input,-1,1)*PLAYER_SPEED*dt*(s.eventName==='PHYS GRIEF'?-1:1);
   else if(target!==null)s.p[i]=s.eventName==='PHYS GRIEF'?H-target:target;
   s.p[i]=clamp(s.p[i],h/2,H-h/2);s.pv[i]=clamp((s.p[i]-old[i])/dt,-PLAYER_SPEED,PLAYER_SPEED);
  }
  chaos.rollBack(dt);if(s.serve>0){s.serve-=dt;if(s.serve<=0){s.serve=0;launch();chaos.rezCopies();beep(300,.05);}return;}
  function advance(b,isCopy){
   const before=b.x;b.x+=b.vx*dt;b.y+=b.vy*dt;b.angle+=dt*3;
   if(b.y-R<=0){b.y=R;b.vy=Math.abs(b.vy);if(!isCopy)beep(170);}
   if(b.y+R>=H){b.y=H-R;b.vy=-Math.abs(b.vy);if(!isCopy)beep(170);}
   function bounce(i){const offset=clamp((b.y-s.p[i])/(h/2),-1,1),angle=offset*.95+clamp(s.pv[i]/800,-.32,.32),speed=Math.min(780,Math.hypot(b.vx,b.vy)*1.065+18);b.vx=(i===0?1:-1)*Math.max(240,Math.cos(angle)*speed);b.vy=Math.sin(angle)*speed;if(!isCopy){s.rally++;beep(290+s.rally*27,.06,'triangle');if(s.rally%4===0&&!s.eventName)log(choose(LOGS,random));}}
   const left=35+PW/2,right=W-35-PW/2;
   if(b.vx<0&&before-R>=left&&b.x-R<=left&&Math.abs(b.y-s.p[0])<=h/2+R){b.x=left+R;bounce(0);}
   if(b.vx>0&&before+R<=right&&b.x+R>=right&&Math.abs(b.y-s.p[1])<=h/2+R){b.x=right-R;bounce(1);}
   if(isCopy){if(b.x<R){b.x=R;b.vx=Math.abs(b.vx);}if(b.x>W-R){b.x=W-R;b.vx=-Math.abs(b.vx);}}
  }
  for(const b of s.copies)advance(b,true);advance(s.ball,false);if(s.ball.x<-R)point(1);else if(s.ball.x>W+R)point(0);
 }
 function restore(checkpoint){
  if(!checkpoint)return false;reset();s.mode=checkpoint.match.mode;s.chaos=checkpoint.chaos;s.names=[checkpoint.match.p1,checkpoint.match.mode==='local'?checkpoint.match.p2:''];s.scores=checkpoint.scores.slice();s.match={...checkpoint.match};s.phase='paused';log('[SYSTEM] Match score recovered. Resume to rez a fresh cube.');changed('restore');return true;
 }
 return {reset,start,pause,point,step,setMode,setChaos,forceEvent,restore,clearInput,chaos};
}
