// Bounded, independent chaos system. Effects mutate the shared simulation state;
// UI receives notices via explicit hooks instead of manipulating the DOM here.
import {W,H,PH,R,MAX_PARTICLES,MAX_COPIES,MEME_COUNT,EVENT_NAMES,clamp,choose} from './config.js';
const ERROR_NOTICES=[
 {at:0,left:7,top:17,object:'PRIMPONG Controller',script:'match_controller.lsl',message:'Stack-Heap Collision'},
 {at:.85,left:59,top:28,object:'Plywood Cube (copy)',script:'physical_cube.lsl',message:'Script stack overflow'},
 {at:1.8,left:23,top:46,object:'AFK Bot / NO MOD',script:'paddle_ai.lsl',message:'Stack-Heap Collision'},
 {at:3.1,left:53,top:6,object:'Unnamed Object',script:'New Script',message:'Stack overflow — event queue exhausted'}
];
export function createChaos(s,{log=()=>{},beep=()=>{},notice=()=>{},clearNotices=()=>{},random=Math.random}={}){
 function cleanup(){
  s.copies=[];s.particles=[];s.particleBudget=0;s.lagHistory=[];s.lagSample=0;s.lagGhost=null;s.lagHold=0;s.lagTick=0;s.errorElapsed=0;s.errorSpawnIndex=0;clearNotices();
 }
 function finish(announce=false){const previous=s.eventName;s.eventName='';s.eventTime=0;cleanup();if(previous&&announce)log(previous==='GRIEFER IN PARCEL'?'[SYSTEM] Griefer ejected. Objects returned.':'[SYSTEM] Simulator allegedly recovered.');}
 function resetSchedule(){finish();s.chaosIndex=0;s.chaosClock=0;s.nextChaos=5.5;}
 function next(){
  if(s.chaosIndex<4)return EVENT_NAMES[s.chaosIndex++];
  return choose(['SIM LAG','GRIEFER IN PARCEL','GRIEFER IN PARCEL','SIM LAG','PHYS GRIEF','MEGAPRIM INCIDENT','SCRIPT ERROR','SCRIPT ERROR'].filter(x=>x!==s.eventName),random);
 }
 function rezCopies(){
  if(s.copies.length||s.eventName!=='GRIEFER IN PARCEL')return;
  const b=s.ball,speed=Math.max(315,Math.hypot(b.vx,b.vy));
  for(let i=0;i<MAX_COPIES;i++){const angle=Math.atan2(b.vy,b.vx)+(i-1)*.8+(i===1?.42:0);s.copies.push({x:clamp(b.x+(i-1)*14,R,W-R),y:clamp(b.y+(i-1)*30,R,H-R),vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,angle:b.angle+i*.75});}
 }
 function spawnParticle(burst=false){
  if(s.particles.length>=MAX_PARTICLES)return;
  const angle=random()*Math.PI*2,speed=burst?70+random()*200:20+random()*150,life=1.15+random()*1.5;
  s.particles.push({x:s.griefX+(random()-.5)*24,y:s.griefY+(random()-.5)*24,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life,maxLife:life,size:46+random()*44,rotation:(random()-.5)*1.35,spin:(random()-.5)*.65,kind:Math.floor(random()*MEME_COUNT)});
 }
 function tickNotices(dt){
  if(s.eventName!=='SCRIPT ERROR')return;
  s.errorElapsed+=dt;
  while(s.errorSpawnIndex<ERROR_NOTICES.length&&s.errorElapsed>=ERROR_NOTICES[s.errorSpawnIndex].at){notice(ERROR_NOTICES[s.errorSpawnIndex++]);beep(155,.05,'square',.025);}
 }
 function start(name=next()){
  if(!EVENT_NAMES.includes(name))return;
  const inherited=name==='PHYS GRIEF'?s.copies:[];finish();s.eventName=name;
  s.eventTime=name==='GRIEFER IN PARCEL'?7:name==='SIM LAG'?5:name==='SCRIPT ERROR'?7.6:name==='PHYS GRIEF'?5:3.8;
  s.chaosClock=0;s.nextChaos=5+random()*3;
  if(name==='SIM LAG'){s.lagTick=.65;s.lagHistory=[s.p.slice()];log('[REGION] Time dilation 0.41. Your paddle is in two places at once.');}
  else if(name==='GRIEFER IN PARCEL'){s.griefX=W*(.35+random()*.3);s.griefY=80+random()*(H-160);log('[UNKNOWN OBJECT] O RLY? PWNED!! … Object copy limit reached.');for(let i=0;i<40;i++)spawnParticle(true);if(s.serve<=0)rezCopies();}
  else if(name==='SCRIPT ERROR'){log('[SCRIPT DEBUG] Script run-time error: Stack-Heap Collision');tickNotices(0);}
  else if(name==='PHYS GRIEF'){s.copies=inherited;if(s.serve>0)s.nextDir*=-1;else for(const b of [s.ball,...s.copies]){b.vx*=-1;b.vy*=-1;}log('[PHYSICS] llSetVelocity?! Cube reversed. Human paddle controls inverted.');}
  else log('[REGION] '+name+' — please do not file a ticket.');
  beep(100,.19,'sawtooth');
 }
 function tick(dt){
  if(!s.chaos)return;
  if(s.eventTime>0){s.eventTime-=dt;if(s.eventTime<=0)finish(true);}
  else if(s.serve<=0){s.chaosClock+=dt;if(s.chaosClock>=s.nextChaos)start();}
  if(s.eventName==='GRIEFER IN PARCEL'){s.particleBudget+=dt*55;while(s.particleBudget>=1){s.particleBudget--;spawnParticle();}for(let i=s.particles.length-1;i>=0;i--){const q=s.particles[i];q.life-=dt;if(q.life<=0){s.particles.splice(i,1);continue;}q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy-=12*dt;q.rotation+=q.spin*dt;}}
  tickNotices(dt);
  if(s.lagGhost){s.lagGhost.life-=dt;if(s.lagGhost.life<=0)s.lagGhost=null;}
 }
 function rollBack(dt){
  if(s.eventName!=='SIM LAG')return;
  s.lagSample+=dt;if(s.lagSample>=.075){s.lagSample-=.075;s.lagHistory.push(s.p.slice());if(s.lagHistory.length>5)s.lagHistory.shift();}
  s.lagTick-=dt;if(s.lagTick<=0){const stale=s.lagHistory[0]||s.p.slice();s.lagGhost={positions:s.p.slice(),life:.30};for(let i=0;i<2;i++){s.p[i]=clamp(stale[i],PH/2,H-PH/2);s.pv[i]=0;}s.lagHold=.15;s.lagTick=.75+random()*.35;s.lagHistory=[s.p.slice()];log('[REGION] Movement packet rejected. Rubber-band correction applied.');}
 }
 return {start,next,finish,resetSchedule,tick,rollBack,rezCopies,height:()=>s.eventName==='MEGAPRIM INCIDENT'?128:PH};
}
