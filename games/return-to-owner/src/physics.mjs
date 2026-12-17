// Real Rapier rigid bodies. The rendering layer consumes snapshots and events.
import {CFG,clamp,normalize,waveCount,splitTier} from './core.mjs';
import {createPowerSystem} from './powers.mjs';
import {difficultyForWave} from './difficulty.mjs';
import {createPrecision,shotInterval} from './precision.mjs';

export function createSimulation(R,emit=()=>{},random=Math.random){
 const C=CFG,rand=(a,b)=>a+(b-a)*random();
 let world,queue,avatar,avatarCollider,items=new Map(),colliders=new Map(),nextId=0,resumePhase='play';
 const state={phase:'ready',score:0,wave:1,lives:3,elapsed:0,activeElapsed:0,immunity:0,shot:0,angle:0,breakLeft:0,waveStart:0};
 const ranges=C.halfSize;let difficulty=difficultyForWave(1);
 const powers=createPowerSystem({random,emit,apply:applyPower}),precision=createPrecision();
 function fixed(x,y,z,hx,hy,hz,friction=.11){
   const b=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x,y,z));
   world.createCollider(R.ColliderDesc.cuboid(hx,hy,hz).setFriction(friction).setRestitution(.6),b);
 }
 function createWorld(){
   if(queue)queue.free();if(world)world.free();
   world=new R.World({x:0,y:-14,z:0});world.timestep=C.step;queue=new R.EventQueue(true);
   items=new Map();colliders=new Map();nextId=0;
   fixed(0,-.22,0,C.halfX+.65,.22,C.halfZ+.65,.09);
   fixed(-C.halfX-.24,.82,0,.24,.82,C.halfZ+.5);
   fixed(C.halfX+.24,.82,0,.24,.82,C.halfZ+.5);
   fixed(0,.82,-C.halfZ-.24,C.halfX,.82,.24);
   fixed(0,.82,C.halfZ+.24,C.halfX,.82,.24);
   avatar=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,.66,0).lockRotations().setLinearDamping(.7).setCanSleep(false).setCcdEnabled(true));
   avatarCollider=world.createCollider(R.ColliderDesc.capsule(.29,.36).setDensity(2.6).setFriction(.06).setRestitution(.01).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),avatar);
 }
 function getPosition(){const p=avatar.translation();return {x:p.x,y:p.y,z:p.z};}
 function add(tier,kind,x,z,vx,vz,y=null){
   if(items.size>=C.maxBodies)return null;
   const h=ranges[tier],id=++nextId,px=clamp(x,-C.halfX+h+.1,C.halfX-h-.1),pz=clamp(z,-C.halfZ+h+.1,C.halfZ-h-.1);
   let posY=y===null?h+.2:Math.max(h+.12,y);
   const b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(px,posY,pz).setLinvel(vx,0,vz).setAngvel({x:rand(-2.8,2.8),y:rand(-3.5,3.5),z:rand(-2.8,2.8)}).setLinearDamping(.10).setAngularDamping(.26).setCanSleep(false).setCcdEnabled(true));
   let shape;
   if(kind===2&&tier>1)shape=R.ColliderDesc.ball(h);
   else if(kind===3&&tier>1)shape=R.ColliderDesc.cylinder(h*.65,h*.94);
   else shape=R.ColliderDesc.cuboid(h,h,h);
   const collider=world.createCollider(shape.setDensity(tier===3?.8:1).setFriction(.10).setRestitution(.56),b);
   const item={id,tier,kind,h,body:b,collider,driveAngle:rand(0,Math.PI*2)};
   items.set(id,item);colliders.set(collider.handle,item);
   emit('spawn',item);return item;
 }
 function spawnWave(){
   difficulty=difficultyForWave(state.wave);const count=waveCount(state.wave),p=getPosition();
   for(let i=0;i<count;i++){
     let edge=Math.floor(rand(0,4)),x,z;
     if(edge<2){x=edge===0?-C.halfX+1.2:C.halfX-1.2;z=rand(-C.halfZ+1.5,C.halfZ-1.5);}
     else{z=edge===2?-C.halfZ+1.2:C.halfZ-1.2;x=rand(-C.halfX+1.5,C.halfX-1.5);}
     if(Math.hypot(x-p.x,z-p.z)<4){x=p.x>=0?-C.halfX+1.2:C.halfX-1.2;z=p.z>=0?-C.halfZ+1.2:C.halfZ-1.2;}
     const angle=Math.atan2(p.z-z,p.x-x)+rand(-difficulty.spread,difficulty.spread),speed=rand(difficulty.spawnMin,difficulty.spawnMax),tier=state.wave>1&&random()<.12?2:3;
     add(tier,Math.floor(rand(0,5)),x,z,Math.cos(angle)*speed,Math.sin(angle)*speed);
   }
   state.waveStart=state.activeElapsed;powers.onWave(state.wave);emit('wave',{wave:state.wave});
 }
 function reset(play=false){
   emit('clear');powers.reset();precision.reset();difficulty=difficultyForWave(1);createWorld();
   resumePhase='play';Object.assign(state,{phase:play?'play':'ready',score:0,wave:1,lives:3,elapsed:0,activeElapsed:0,immunity:play?2:0,shot:0,angle:0,breakLeft:0,waveStart:0});
   if(play){spawnWave();emit('start');}else{
    // A still physical diorama for the title screen.
    add(3,0,-5,2,0,0);add(3,1,4,-3,0,0);add(2,2,-6,-4,0,0);add(2,3,3,4,0,0);
   }
 }
 function remove(j){
   items.delete(j.id);colliders.delete(j.collider.handle);world.removeRigidBody(j.body);emit('remove',j.id);
 }
 function destroy(j,dir){
   const {x,y,z}=j.body.translation(),v=j.body.linvel(),tier=j.tier,kind=j.kind;
   remove(j);state.score=Math.min(99999999,state.score+C.score[tier]);const next=splitTier(tier);
   emit('returned',{x,y,z,tier,kind,score:state.score});
   if(next)for(const sign of [-1,1]){
     const angle=Math.atan2(dir.z,dir.x)+sign*1.04,dx=Math.cos(angle),dz=Math.sin(angle),h=ranges[next];
     const child=add(next,kind,x+dx*(h+.16),z+dz*(h+.16),v.x*.28+dx*4.7,v.z*.28+dz*4.7,y+.3);
     if(child)child.body.applyImpulse({x:dx*.20,y:child.body.mass()*2.4,z:dz*.20},true);
   }
 }
 function applyPower(kind,p,profile){
   if(kind==='boost'){state.shot=Math.min(state.shot,.08);return;}
   if(kind==='shield')return;
   if(kind==='repair'){
     if(state.lives<3){state.lives++;return {detail:'One integrity point restored.'};}
     state.score=Math.min(99999999,state.score+120);return {detail:'Full integrity · +120 points.'};
   }
   if(kind==='pulse'){
     const radius=profile.pulseRadius,targets=[...items.values()].map(j=>({j,t:j.body.translation()})).map(x=>({...x,d:Math.hypot(x.t.x-p.x,x.t.z-p.z)})).filter(x=>x.d<=radius).sort((a,b)=>a.d-b.d).slice(0,profile.pulseCap);
     emit('powerPulse',{x:p.x,z:p.z,radius});
     for(const {j,t} of targets){if(!items.has(j.id))continue;const dir=normalize(t.x-p.x,t.z-p.z);destroy(j,dir.x||dir.z?dir:{x:1,z:0});}
     if(!targets.length){state.score=Math.min(99999999,state.score+80);return {detail:'No objects in range · +80 points.'};}
     return {detail:targets.length+' object'+(targets.length===1?'':'s')+' returned.'};
   }
 }
 function nearest(){
   const p=getPosition();let min=Infinity,at=null;
   for(const j of items.values()){const t=j.body.translation(),d=(t.x-p.x)**2+(t.z-p.z)**2;if(d<min){min=d;at=j;}}
   return at;
 }
 function fire(target,manual,single=false){
   if(state.shot>1e-9)return false;
   const p=getPosition();let aim;
   if(manual){if(!target)return false;aim=target;}else{const j=nearest();if(!j)return false;aim=j.body.translation();}
   const start={x:p.x,y:p.y+.18,z:p.z},delta={x:aim.x-start.x,y:(aim.y??.55)-start.y,z:aim.z-start.z},len=Math.hypot(delta.x,delta.y,delta.z);
   if(len<.05)return false;
   const dir={x:delta.x/len,y:delta.y/len,z:delta.z/len};state.angle=Math.atan2(dir.x,dir.z);
   const max=Math.min(C.maxRange,len+(manual?1.0:1.4));
   const ray=new R.Ray(start,dir);
   const hit=world.castRay(ray,max,true,undefined,undefined,avatarCollider,avatar);
   const length=hit?clamp(hit.timeOfImpact??hit.toi??max,0,max):max;
   const end={x:start.x+dir.x*length,y:start.y+dir.y*length,z:start.z+dir.z*length};
   const j=hit?colliders.get(hit.collider.handle):null,precisionShot=!!single&&!!manual;
   if(precisionShot){precision.register(!!j);emit('precision',{hit:!!j,streak:precision.state.streak,multiplier:precision.state.multiplier});}
   // Preserve the fraction of a physics step spent past the scheduled shot.
   // This avoids rounding the effective RPM down at high firing rates.
   state.shot=shotInterval({scriptBoost:powers.active('boost'),single:precisionShot,streak:precision.state.streak})+Math.min(0,state.shot);
   emit('beam',{start,end,hit:!!j,boosted:powers.active('boost')||precisionShot&&precision.state.multiplier>1});
   if(j)destroy(j,dir);
   return true;
 }
 function step(dt,input){
   if(state.phase!=='play'&&state.phase!=='intermission')return false;
   const resting=state.phase==='intermission';let fired=false;
   state.elapsed+=dt;
   if(!resting){state.activeElapsed+=dt;powers.advance(dt);precision.advance(dt);state.immunity=Math.max(0,state.immunity-dt);if(state.shot>0)state.shot-=dt;}
   else{state.breakLeft=Math.max(0,state.breakLeft-dt);state.immunity=0;state.shot=0;}
   const p=getPosition(),v=avatar.linvel(),movement=input.move||{x:0,z:0},m=Math.hypot(movement.x,movement.z);
   const factor=Math.min(1,dt*25);avatar.setLinvel({x:v.x+(movement.x*C.speed-v.x)*factor,y:v.y,z:v.z+(movement.z*C.speed-v.z)*factor},true);
   if(m>.08&&(!input.fire||resting))state.angle=Math.atan2(movement.x,movement.z);
   // Wave-scaled pursuit keeps abandoned prims moving toward the avatar. Contacts, spin,
   // floor friction, rebound and splitting are handled by Rapier.
   for(const j of items.values()){
     const t=j.body.translation(),q=j.body.linvel(),toward=normalize(p.x-t.x,p.z-t.z),speed=Math.hypot(q.x,q.z),mass=j.body.mass(),max=difficulty.maxSpeed;
     const pull=difficulty.pull;
     j.body.applyImpulse({x:toward.x*mass*pull*dt,y:0,z:toward.z*mass*pull*dt},true);
     if(speed>max)j.body.setLinvel({x:q.x*max/speed,y:clamp(q.y,-15,10),z:q.z*max/speed},true);
     if(t.y<-.8||Math.abs(t.x)>C.halfX+2||Math.abs(t.z)>C.halfZ+2){j.body.setTranslation({x:clamp(t.x,-C.halfX+j.h,C.halfX-j.h),y:j.h+.4,z:clamp(t.z,-C.halfZ+j.h,C.halfZ-j.h)},true);j.body.setLinvel({x:toward.x*3,y:0,z:toward.z*3},true);}
   }
   if(!resting&&input.fire)fired=fire(input.target,input.manual,input.single);
   if(!fired&&state.shot<0)state.shot=0;
   world.step(queue);
   powers.check(getPosition(),()=>[...items.values()].map(j=>{const v=j.body.translation();return {x:v.x,z:v.z,h:j.h};}),!resting);
   let damaged=false;
   queue.drainCollisionEvents((a,b,started)=>{
      if(resting||!started||state.immunity>0||powers.active('shield')||damaged)return;
      if(a===avatarCollider.handle&&colliders.has(b)||b===avatarCollider.handle&&colliders.has(a))damaged=true;
   });
   if(damaged){state.lives--;state.immunity=C.invuln;emit('damage',{lives:state.lives,p:getPosition()});if(state.lives<=0){state.phase='over';emit('over',{score:state.score});return fired;}}
   if(getPosition().y<-.8){avatar.setTranslation({x:0,y:1,z:0},true);avatar.setLinvel({x:0,y:0,z:0},true);}
   if(resting){
     if(state.breakLeft<=1e-6){state.breakLeft=0;state.phase='play';state.wave++;state.immunity=1.25;state.shot=0;spawnWave();}
   }else if(items.size===0){
     state.phase='intermission';state.breakLeft=C.waveBreak;state.immunity=0;state.shot=0;emit('intermission',{wave:state.wave,duration:C.waveBreak});
   }
   return fired;
 }
 function pause(){if(state.phase==='play'||state.phase==='intermission'){resumePhase=state.phase;state.phase='paused';emit('pause',{from:resumePhase});}else if(state.phase==='paused'){state.phase=resumePhase;emit('resume',{phase:state.phase});}}
 function snapshot(){return {state,player:{p:avatar.translation(),v:avatar.linvel(),angle:state.angle},items,powers:{pickups:powers.pickups,timers:powers.timers,clock:powers.clock},precision:{...precision.state,accuracy:precision.accuracy,tapRPM:Math.round(60/shotInterval({scriptBoost:powers.active('boost'),single:true,streak:precision.state.streak}))}};}
 reset(false);
 return {state,start:()=>reset(true),reset:()=>reset(false),step,pause,snapshot,nearest,dispose(){queue.free();world.free();}};
}
