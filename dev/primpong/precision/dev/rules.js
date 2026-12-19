
(function(root){
'use strict';
const C=Object.freeze({halfX:12.1,halfZ:5.9,paddleX:10.5,paddleHalf:1.18,ball:.33,step:1/120,maxBallSpeed:20,harmonicMaxSpeed:36,startSpeed:9.2,maxScore:7,maxDecoys:3});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const types=Object.freeze(['lag','grief','error','mega']);
const spec={lag:{name:'SIM LAG',duration:3.6,detail:'Paddle freeze / rubberband'},grief:{name:'PARTICLE GRIEF',duration:5.2,detail:'Three prim copies / particle spam'},error:{name:'SCRIPT ERROR',duration:5.0,detail:'Script debug obstructs the parcel'},mega:{name:'MEGAPRIM',duration:5.5,detail:'Paddles temporarily expanded'}};
const Strike=root.PrimStrike,Arcade=root.PrimArcade,Precision=root.PrimPrecision;
function createGame(random=Math.random){
 const state={phase:'ready',mode:'bot',chaos:true,matchRule:'seven',endReason:null,precision:null,score:[0,0],arcade:[Arcade.fresh(),Arcade.fresh()],paddles:[{z:0,v:0,history:0,boost:0,streak:0},{z:0,v:0,history:0,boost:0,streak:0}],balls:[],elapsed:0,delay:0,serve:1,rally:0,best:0,strikes:[Strike.fresh(),Strike.fresh()],event:null,eventLeft:0,nextEvent:10,eventIndex:0,eventBag:[],previousEvent:null,tested:false};
 const events=[];
 function ball(main=true,dir=1){return {x:0,z:(random()-.5)*1.2,vx:dir*C.startSpeed,vz:(random()-.5)*4.2,rx:.18,ry:.34,rz:.12,spin:1.8,main};}
 const power=root.PrimPower.create(C,random,state,events,ball);state.power=power.state;
 function reset(mode=state.mode,chaos=state.chaos,matchRule=state.matchRule){Object.assign(state,{phase:'ready',mode,chaos,matchRule:matchRule==='track'?'track':'seven',endReason:null,precision:null,score:[0,0],elapsed:0,delay:0,serve:random()<.5?-1:1,rally:0,best:0,event:null,eventLeft:0,nextEvent:10,eventIndex:0,eventBag:[],previousEvent:null,tested:false});power.reset();state.arcade=[Arcade.fresh(),Arcade.fresh()];state.strikes=[Strike.fresh(),Strike.fresh()];state.paddles.forEach(p=>Object.assign(p,{z:0,v:0,history:0,boost:0,streak:0}));state.balls=[ball(true,state.serve)];events.length=0;}
 function beginServe(){state.precision=null;power.clear(2.8);state.phase='serve';state.delay=1.4;state.balls=[ball(true,state.serve)];state.rally=0;state.event=null;state.eventLeft=0;state.nextEvent=Math.max(state.nextEvent,state.elapsed+2.6);state.paddles.forEach(p=>p.streak=0);events.push({type:'serve'});}
 function start(){if(state.phase==='ready'||state.phase==='over'){reset();beginServe();}}
 function finish(reason='track'){if(!['play','serve','pause'].includes(state.phase))return false;settlePending(state.balls[0]);state.precision=null;power.clear();state.phase='over';state.endReason=reason==='seven'?'seven':'track';state.event=null;state.eventLeft=0;state.balls=state.balls.filter(b=>b.main);const side=state.score[0]===state.score[1]?-1:state.score[0]>state.score[1]?0:1;events.push({type:'over',side,reason:state.endReason});return true;}
 let resume='play';function pause(){if(state.phase==='play'||state.phase==='serve'){settlePending(state.balls[0]);if(state.balls[0])state.balls[0].strikeAttempt=null;resume=state.phase;state.phase='pause';}else if(state.phase==='pause')state.phase=resume;}
 // A shuffled bag gives variety without long droughts or immediate repeats.
 function nextRandomEvent(){
  if(!state.eventBag.length){
   state.eventBag=types.slice();
   for(let i=state.eventBag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[state.eventBag[i],state.eventBag[j]]=[state.eventBag[j],state.eventBag[i]];}
   if(state.eventBag[0]===state.previousEvent)[state.eventBag[0],state.eventBag[1]]=[state.eventBag[1],state.eventBag[0]];
  }
  return state.eventBag.shift();
 }
 function trigger(kind,test=false){
  if(state.phase!=='play'||state.precision)return false;
  if(kind===undefined)kind=test?types[state.eventIndex++%types.length]:nextRandomEvent();
  if(!types.includes(kind)||(!test&&(state.power.active||state.power.pickup||state.event)))return false;
  if(state.event)clearEvent();if(test)power.clear();
  state.event=kind;state.previousEvent=kind;state.eventLeft=spec[kind].duration;state.nextEvent=state.elapsed+Math.max(8,12-Math.min(3,(state.score[0]+state.score[1])*.3))+random()*3;if(test)state.tested=true;
  if(kind==='grief'){state.balls=state.balls.filter(b=>b.main);const a=state.balls[0];if(a)for(let i=0;i<C.maxDecoys;i++){const d=ball(false,i%2?1:-1);d.x=a.x;d.z=clamp(a.z+(i-1)*.85,-C.halfZ+.5,C.halfZ-.5);d.vz=(i-1)*4.2+1.3;state.balls.push(d);}}
  events.push({type:'event',kind});return true;
 }
 function clearEvent(){if(state.event==='grief')state.balls=state.balls.filter(b=>b.main);state.event=null;state.eventLeft=0;events.push({type:'eventEnd'});}
 function half(i){return state.event==='mega'?2.1:C.paddleHalf+(state.paddles[i].boost>0?.44:0);}
 function publishStrike(side,grade,b,contact,applyLate=false,rhythm=null){
  const result=Strike.resolve(state.strikes[side],grade),arc=Arcade.strike(state.arcade[side],grade);result.factor*=arc.factor;
  if(applyLate&&rhythm&&b){
   const factor=result.factor,p=root.PrimHarmonic.pace(C,rhythm,rhythm.time,factor),v=Math.hypot(b.vx,b.vz);
   if(v>.001){b.vx*=p.desired/v;b.vz*=p.desired/v;}
   b.attackFactor=factor;b.rhythmRevision=null;b.rhythmPlan=null;
  }
  events.push({type:'strikeResult',side,grade:result.grade,factor:result.factor,combo:state.strikes[side].combo,resonance:state.strikes[side].resonance,delta:result.delta,arcadePoints:arc.points,powered:arc.powered,multiplier:state.arcade[side].multiplier,x:contact.x,z:contact.z});
  return result;
 }
 function settlePending(b){
  if(!b?.pendingStrike)return;
  const c=b.pendingStrike;b.pendingStrike=null;publishStrike(c.side,'RETURN',b,c);
 }
 function strike(side,rhythm){
  if(state.phase!=='play'||!rhythm?.enabled||!Number.isFinite(rhythm.time)||!(rhythm.rate>0)||side!==0&&side!==1||side===1&&state.mode==='bot')return false;
  const b=state.balls[0],H=root.PrimHarmonic;if(!b)return false;
  const attempt={time:rhythm.time,revision:rhythm.revision};
  const pending=b.pendingStrike;
  if(pending&&pending.side===side&&state.elapsed<=pending.expires&&pending.revision===attempt.revision){
   const grade=Strike.judge(attempt,pending);if(grade==='OFF BEAT')return false;
   b.pendingStrike=null;
   publishStrike(side,grade,b,pending,true,rhythm);return true;
  }
  const imp=H.nextImpact(b,C,.001),plan=b.rhythmPlan;
  if(!imp||imp.side!=='paddle'||imp.time>Strike.W.approach||side!==(b.vx<0?0:1)||!Strike.realCue(plan)||plan.side!=='paddle'||b.strikeAttempt||b.rhythmRevision!==rhythm.revision)return false;
  const until=(plan.target-attempt.time)/rhythm.rate;
  if(until>Strike.W.early||until< -Strike.W.late||imp.time>Strike.W.contact){events.push({type:'strikeWait',side,early:until>Strike.W.early});return false;}
  b.strikeAttempt={...attempt,side,cueTime:plan.target};
  events.push({type:'strikeArm',side});return true;
 }
 function aimPrecision(side,z){if(state.phase!=='play'||state.precision?.owner!==side||!Number.isFinite(z))return false;state.precision.angle=Precision.fromTarget(z,C);return true;}
 function releasePrecision(side,rhythm,auto=false){
  const hold=state.precision;if(state.phase!=='play'||!hold||hold.owner!==side||!auto&&side===1&&state.mode==='bot')return false;
  const b=state.balls[0],d=Precision.direction(side,hold.angle);if(!b)return false;
  const speed=rhythm?.enabled&&Number.isFinite(rhythm.time)?root.PrimHarmonic.pace(C,rhythm,rhythm.time).desired:C.startSpeed*1.15;
  Object.assign(b,{vx:d.vx*speed,vz:d.vz*speed,attackFactor:1,rhythmPlan:null,rhythmRevision:null,strikeAttempt:null,rhythmBase:speed});
  state.precision=null;power.clear(3.8);events.push({type:'precisionRelease',side,x:b.x,z:b.z,angle:hold.angle,auto});return true;
 }
 function step(dt,input={keys:[0,0],targets:[null,null]}){
  if(!['play','serve'].includes(state.phase))return;state.elapsed+=dt;
  const main=state.balls[0];if(!main)return;if(main.pendingStrike&&state.elapsed>main.pendingStrike.expires)settlePending(main);
  const tier=Number.isInteger(input.difficulty)?clamp(input.difficulty,1,5):3;const rhythm=input.rhythm,enabled=!!rhythm?.enabled&&!!root.PrimHarmonic,H=root.PrimHarmonic,spectral=enabled&&H.hasSpectrum(rhythm)?H.spectrum(rhythm):null;
  if(state.phase==='play'&&!state.precision){if(state.event){state.eventLeft-=dt;if(state.eventLeft<=0)clearEvent();}else if(state.chaos&&!state.power.pickup&&!state.power.active&&state.elapsed>=state.nextEvent)trigger();power.update(dt,spectral||{pulse:0},state.chaos);}else if(state.phase==='serve'){state.delay-=dt;if(state.delay<=0){state.phase='play';state.delay=0;}}
  for(let i=0;i<2;i++){
    const p=state.paddles[i];if(state.precision?.owner===i){p.v=0;continue;}const old=p.z,h=half(i),limit=C.halfZ-h-.12;p.boost=Math.max(0,p.boost-dt);let target=input.targets?.[i],axis=input.keys?.[i]||0;
    if(i===1&&state.mode==='bot'){const future=main.vx>0?Math.max(0,(C.paddleX-main.x)/Math.max(1,main.vx)):0,raw=main.z+main.vz*Math.min(future,.6);target=main.vx>0?clamp(raw,-limit,limit):0;const error=Math.sin(state.elapsed*1.54)*(.65-Math.min(.32,state.score[0]*.045))*(1.15-.075*(tier-1));target+=error;axis=0;}
    const inv=power.affects('invert',i)?-1:1;const desired=Number.isFinite(target)?clamp(target*inv,-limit,limit):clamp(p.z+axis*inv*22*dt,-limit,limit);
    if(i===0||(i===1&&state.mode==='local')){
      if(state.event==='lag'&&state.eventLeft>0){const cycle=(spec.lag.duration-state.eventLeft)%1.16;if(cycle<.31){p.history=desired;}else if(cycle<.43){p.z=clamp(p.history,-limit,limit);}else p.z=desired;}else p.z=desired;
    }else{const botSpeed=(6.5+Math.min(3.5,(state.score[0]+state.score[1])*.45))*(.86+.07*(tier-1));p.z=clamp(p.z+clamp(desired-p.z,-botSpeed*dt,botSpeed*dt),-limit,limit);}
    p.z=clamp(p.z,-limit,limit);p.v=clamp((p.z-old)/dt,-28,28);
  }
  if(state.phase!=='play')return;
  if(state.precision){
   const hold=state.precision,owner=hold.owner,human=owner===0||state.mode==='local';
   if(human){const target=input.targets?.[owner],axis=input.keys?.[owner]||0;if(Number.isFinite(target))aimPrecision(owner,target);else if(axis)hold.angle=clamp(hold.angle+axis*dt*1.65,-Precision.MAX_AIM,Precision.MAX_AIM);}
   else hold.angle=clamp((state.paddles[0].z>0?-1:1)*.72,-Precision.MAX_AIM,Precision.MAX_AIM);
   hold.remaining-=dt;
   if(hold.remaining<=(human?0:Precision.HOLD-1.05))releasePrecision(owner,rhythm,true);
   return;
  }
  let point=-1;const currentPace=enabled?H.pace(C,rhythm,rhythm.time,main.attackFactor||1):null,e=currentPace?.e||0;
 
  for(const b of state.balls){
    const pace=b.main?currentPace:null;
    const oldPlan=b.rhythmPlan,energyChanged=pace&&oldPlan&&Math.abs(pace.e-oldPlan.intensity)>.22&&oldPlan.target-rhythm.time>.32&&state.elapsed-(b.lastPlanAt??-Infinity)>.20;
    if(b.main&&enabled&&b.rhythmRevision!==rhythm.revision&&b.strikeAttempt?.revision!==rhythm.revision)b.strikeAttempt=null;
    if(b.main&&enabled&&(b.rhythmRevision!==rhythm.revision||energyChanged&&!b.strikeAttempt)){
      b.rhythmBase??=Math.hypot(b.vx,b.vz);const plan=H.plan(b,C,rhythm);b.lastPlanAt=state.elapsed;
      if(plan){const ratio=plan.speed/Math.hypot(b.vx,b.vz);b.vx*=ratio;b.vz*=ratio;}
      b.rhythmPlan=plan;b.rhythmRevision=rhythm.revision;
    }else if(b.main&&enabled&&b.rhythmPlan){H.retime(b,C,rhythm,b.rhythmPlan);}
    if(pace&&!b.rhythmPlan){const v=Math.hypot(b.vx,b.vz);if(v>.001){const n=v+(pace.desired-v)*Math.min(1,dt*5);b.vx*=n/v;b.vz*=n/v;}}
    const collisionTiming=()=>{const p=b.rhythmPlan;b.rhythmPlan=null;b.rhythmRevision=null;const err=p&&enabled?(rhythm.time+dt*rhythm.rate-p.target):null;return {cue:p?.kind||null,cueTime:p?.target??null,percussion:!!p?.percussion,error:err,synced:err!==null&&Math.abs(err)<=.070};};
    const prev=b.x,prevZ=b.z,initialVz=b.vz;b.x+=b.vx*dt;b.z+=b.vz*dt;b.rx+=b.spin*dt*.70;b.ry+=b.spin*dt*.51;b.rz+=b.spin*dt*.88;
    const zLimit=C.halfZ-C.ball;if(b.z>zLimit){if(b.main){settlePending(b);b.strikeAttempt=null;}b.z=2*zLimit-b.z;b.vz=-Math.abs(b.vz);events.push({type:'wall',x:b.x,z:b.z,main:b.main,...collisionTiming()});}else if(b.z<-zLimit){if(b.main){settlePending(b);b.strikeAttempt=null;}b.z=-2*zLimit-b.z;b.vz=Math.abs(b.vz);events.push({type:'wall',x:b.x,z:b.z,main:b.main,...collisionTiming()});}
    const pickup=power.hit(b,prev,prevZ);if(pickup)pickup.arcadePoints=Arcade.pickup(state.arcade[pickup.owner]);
    const i=b.vx<0?0:1,dir=i===0?1:-1,face=(i===0?-C.paddleX:C.paddleX)+dir*(.28+C.ball),cross=i===0?prev>=face&&b.x<=face:prev<=face&&b.x>=face,p=state.paddles[i];
    const contactT=cross?clamp((face-prev)/(b.x-prev),0,1)*dt:dt;let contactZ=prevZ+initialVz*contactT;
    if(contactZ>zLimit)contactZ=2*zLimit-contactZ;else if(contactZ<-zLimit)contactZ=-2*zLimit-contactZ;
    const aligned=cross&&Math.abs(contactZ-p.z)<=half(i)+C.ball*.7,human=i===0||state.mode==='local';
    // Collision is physical: position alone determines whether the paddle returns the cube.
    // A visible, swept physical return is the only way to consume the armed catch.
    if(aligned&&b.main&&power.affects('precision',i)){
      settlePending(b);b.strikeAttempt=null;const timing=collisionTiming();
      state.precision=Precision.catchPrim(C,i,contactZ);
      Object.assign(b,{x:state.precision.x,z:state.precision.z,vx:0,vz:0,attackFactor:1,lastHit:i});
      const arcadePoints=Arcade.returned(state.arcade[i],{rhythm:enabled,human,synced:timing.synced});
      state.rally++;state.best=Math.max(state.best,state.rally);p.streak++;
      if(p.streak%4===0){p.boost=5;events.push({type:'upgrade',side:i});}
      events.push({type:'hit',side:i,x:b.x,z:b.z,main:true,grade:'FREE',intensity:e,arcadePoints,multiplier:state.arcade[i].multiplier,...timing});
      events.push({type:'precisionCatch',side:i,x:b.x,z:b.z});return;
    }
    if(aligned&&power.accepts(b,i,(contactZ-p.z)/half(i))){b.x=face+dir*.015;b.z=contactZ;const offset=clamp((contactZ-p.z)/half(i),-1,1),timing=collisionTiming();
      let grade='AUTO',factor=1;
      if(b.main){settlePending(b);const attempt=b.strikeAttempt;b.strikeAttempt=null;
       if(enabled&&human&&Strike.realCue({kind:timing.cue,target:timing.cueTime})&&Math.abs(rhythm.time+contactT*rhythm.rate-timing.cueTime)<=.13*rhythm.rate){
        const contact={side:i,x:b.x,z:b.z,time:rhythm.time+contactT*rhythm.rate,cueTime:timing.cueTime,rate:rhythm.rate,revision:rhythm.revision,expires:state.elapsed+Math.max(0,Math.min(Strike.W.late,(timing.cueTime-rhythm.time-contactT*rhythm.rate)/rhythm.rate+Strike.W.late))};
        if(attempt){const hit=publishStrike(i,Strike.judge(attempt,contact),b,contact);grade=hit.grade;factor=hit.factor;}
        else{b.pendingStrike=contact;grade='PENDING';}
       }else if(enabled&&human)grade='FREE';
       b.attackFactor=factor;
      }
      const shotPace=pace?H.pace(C,rhythm,rhythm.time,factor):null,
       speed=shotPace?shotPace.desired:clamp(Math.hypot(b.vx,b.vz)*1.035+.24,C.startSpeed,C.maxBallSpeed),
       precision=grade==='PERFECT'?1.20:grade==='BEAT'?1.08:1,
       aim=clamp(offset*.84*precision+p.v*.019,-1.12,1.12),
       angle=b.main&&enabled&&human?H.routeAngle(b,C,{...rhythm,time:rhythm.time+contactT*rhythm.rate},aim,dir,speed,state.strikes[i].resonance,grade):aim;
      b.vx=dir*speed*Math.cos(angle);b.vz=speed*Math.sin(angle);b.spin=clamp(offset*4.5+p.v*.16,-7,7)+dir*.8;b.rhythmBase=speed;
      const arcadePoints=b.main?Arcade.returned(state.arcade[i],{rhythm:enabled,human,synced:timing.synced}):0;events.push({type:'hit',side:i,x:b.x,z:b.z,main:b.main,grade,intensity:e,routed:angle!==aim,arcadePoints,multiplier:state.arcade[i].multiplier,...timing});
      if(b.main){power.contact(b,i);b.lastHit=i;state.rally++;state.best=Math.max(state.best,state.rally);p.streak++;if(p.streak%4===0){p.boost=5.0;events.push({type:'upgrade',side:i});}}
    }
    else if(cross&&b.main&&power.affects('phantom',i)){events.push({type:'phantomPass',side:i,x:b.x,z:contactZ});power.contact(b,i);}
    if(Math.abs(b.x)>C.halfX+.55){if(b.main){point=b.x>0?0:1;break;}b.x=b.x>0?-C.halfX:C.halfX;}
  }
  if(point>=0){settlePending(main);const resonanceDelta=Strike.miss(state.strikes[1-point]);Arcade.miss(state.arcade[1-point]);const arcadePoints=Arcade.goal(state.arcade[point]);state.score[point]++;state.serve=point===0?-1:1;events.push({type:'point',side:point,resonanceDelta,arcadePoints,multiplier:state.arcade[point].multiplier,miss:{...state.balls[0]}});if(state.matchRule==='seven'&&state.score[point]>=C.maxScore)finish('seven');else beginServe();}
 }
 reset();return {state,reset,start,pause,finish,step,strike,aimPrecision,releasePrecision,trigger,half,clearEvent,spawnPickup:(kind)=>power.spawn(kind,true),drain:()=>events.splice(0)};
}
function topFive(list,entry){const valid=r=>r&&typeof r.name==='string'&&r.name.trim()&&r.name.length<=20&&Number.isInteger(r.conceded)&&r.conceded>=0&&r.conceded<7&&Number.isFinite(r.rally)&&r.rally>=0;const rows=(Array.isArray(list)?list:[]).filter(valid);if(valid(entry))rows.push(entry);rows.sort((a,b)=>a.conceded-b.conceded||b.rally-a.rally);const used=new Set();return rows.filter(r=>{const k=r.name.toLowerCase();if(used.has(k))return false;used.add(k);return true;}).slice(0,5);}
root.PrimPongConcept={C,clamp,spec,types,createGame,topFive};
})(typeof window==='object'?window:globalThis);
