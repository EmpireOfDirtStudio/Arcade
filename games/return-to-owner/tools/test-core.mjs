import assert from 'node:assert/strict';
import {CFG,movement,waveCount,splitTier,safeAlias,topFive,createStepper,createScoreStore} from '../src/core.mjs';
import {createSimulation} from '../src/physics.mjs';
import {difficultyForWave} from '../src/difficulty.mjs';
let f={x:-Math.sqrt(.5),z:-Math.sqrt(.5)},r={x:Math.sqrt(.5),z:-Math.sqrt(.5)};
assert.deepEqual(movement(0,1,f,r),f);assert.ok(Math.abs(Math.hypot(...Object.values(movement(1,1,f,r)))-1)<1e-9);
assert.equal(waveCount(1),5);assert.equal(waveCount(100),13);assert.equal(splitTier(1),0);assert.equal(splitTier(3),2);
assert.equal(safeAlias('   '),'Guest');assert.equal(safeAlias('  A  B '),'A B');
assert.deepEqual(topFive([{name:'PORTER',score:5},{name:'porter',score:30},{name:'Invalid',score:-2}],{name:'Guest',score:25}),[{name:'porter',score:30},{name:'Guest',score:25}]);
const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},store=createScoreStore(storage);
for(let i=0;i<8;i++)store.save('P'+i,i+1);assert.equal(store.rows.length,5);assert.equal(store.rows[0].score,8);assert.equal(createScoreStore(storage).rows.length,5);assert.equal(createScoreStore(null).persistent,false);
const clock=createStepper();let n=0;clock.tick(0,()=>n++);clock.tick(10000,()=>n++);assert.equal(n,5);clock.reset();clock.tick(900000,()=>n++);assert.equal(n,5);
// Contract-level mock exercises the lifecycle, caps and collision-event wiring.
// This does not purport to test the WebAssembly physics engine itself.
let handle=0,hit=null,contacts=[],lastWorld=null;
function descriptor(){return new Proxy({p:{x:0,y:0,z:0},v:{x:0,y:0,z:0}}, {get(t,k){if(k in t)return t[k];return (...a)=>{if(k==='setTranslation')t.p={x:a[0],y:a[1],z:a[2]};if(k==='setLinvel')t.v={x:a[0],y:a[1],z:a[2]};return t.proxy??(t.proxy=new Proxy(t,this));};}});}
const mock={
 World:class{constructor(){this.bodies=[];this.colliders=[];this.timestep=CFG.step;lastWorld=this;}createRigidBody(d){let p={...d.p},v={...d.v};const body={translation:()=>p,rotation:()=>({x:0,y:0,z:0,w:1}),linvel:()=>v,setLinvel:q=>{v={...q}},setTranslation:q=>{p={...q}},mass:()=>1,applyImpulse:q=>{v.x+=q.x;v.y+=q.y;v.z+=q.z;}};this.bodies.push(body);return body;}createCollider(d,b){const c={handle:++handle,body:b};this.colliders.push(c);return c;}removeRigidBody(b){this.bodies=this.bodies.filter(x=>x!==b);}castRay(){const h=hit;hit=null;return h;}step(){}free(){}},
 EventQueue:class{drainCollisionEvents(cb){for(const c of contacts)cb(...c);contacts=[];}free(){}},
 RigidBodyDesc:{fixed:descriptor,dynamic:descriptor},ColliderDesc:{cuboid:descriptor,capsule:descriptor,ball:descriptor,cylinder:descriptor},ActiveEvents:{COLLISION_EVENTS:1},Ray:class{constructor(o,d){this.origin=o;this.dir=d;}}
};
let events=[];const sim=createSimulation(mock,(t,d)=>events.push([t,d]),()=>.40);assert.equal(sim.state.phase,'ready');assert.equal(sim.snapshot().items.size,4);
sim.start();assert.equal(sim.state.phase,'play');assert.equal(sim.snapshot().items.size,5);let j=sim.snapshot().items.values().next().value;
hit={collider:j.collider,timeOfImpact:4};sim.step(CFG.step,{move:{x:0,z:0},fire:true});assert.equal(sim.state.score,30);assert.equal(sim.snapshot().items.size,6);assert.equal([...sim.snapshot().items.values()].filter(i=>i.tier===2).length,2);
sim.pause();assert.equal(sim.state.phase,'paused');let elapsed=sim.state.elapsed;sim.step(CFG.step,{move:{x:1,z:0},fire:true});assert.equal(sim.state.elapsed,elapsed);sim.pause();
let playerCollider=j.collider.handle-1; // first spawned collider follows avatar on reset
j=sim.snapshot().items.values().next().value;sim.state.immunity=0;contacts=[[playerCollider,j.collider.handle,true]];sim.step(CFG.step,{move:{x:0,z:0}});assert.equal(sim.state.lives,2);
contacts=[[playerCollider,j.collider.handle,true]];sim.step(CFG.step,{move:{x:0,z:0}});assert.equal(sim.state.lives,2);
sim.reset();assert.equal(sim.state.score,0);assert.equal(sim.state.phase,'ready');assert.equal(sim.snapshot().items.size,4);
sim.start();const avatar=lastWorld.bodies[5],avatarHandle=lastWorld.colliders.find(c=>c.body===avatar).handle,seen=new Set();
const tick=()=>sim.step(CFG.step,{move:{x:0,z:0},fire:false});
for(let k=0;k<4;k++){
 avatar.setTranslation({x:0,y:.66,z:0});
 for(let n=0;n<1200&&!sim.snapshot().powers.pickups.size;n++)tick();
 const pickup=sim.snapshot().powers.pickups.values().next().value;assert.ok(pickup);seen.add(pickup.kind);
 if(pickup.kind==='repair')sim.state.lives=2;
 let count=sim.snapshot().items.size,score=sim.state.score;
 if(pickup.kind==='pulse'){const j=sim.snapshot().items.values().next().value;j.body.setTranslation({x:pickup.x+.5,y:j.h,z:pickup.z+.5});}
 avatar.setTranslation({x:pickup.x,y:.66,z:pickup.z});tick();
 assert.ok(!sim.snapshot().powers.pickups.has(pickup.id));
 if(pickup.kind==='shield'){
  const target=sim.snapshot().items.values().next().value;sim.state.immunity=0;const lives=sim.state.lives;
  contacts=[[avatarHandle,target.collider.handle,true]];tick();assert.equal(sim.state.lives,lives);
  sim.pause();const time=sim.snapshot().powers.timers.shield;sim.step(5,{move:{x:0,z:0}});assert.equal(sim.snapshot().powers.timers.shield,time);sim.pause();
 }
 if(pickup.kind==='repair')assert.equal(sim.state.lives,3);
 if(pickup.kind==='boost'){
  sim.state.shot=0;sim.step(CFG.step,{move:{x:0,z:0},fire:true});assert.equal(sim.state.shot,CFG.shotDelay/2.5);
  for(let i=0;i<10;i++){
   const j=sim.snapshot().items.values().next().value;assert.ok(j);
   sim.state.shot=0;hit={collider:j.collider,timeOfImpact:4};
   sim.step(CFG.step,{move:{x:0,z:0},fire:true,manual:true,single:true,target:j.body.translation()});
  }
  assert.equal(sim.snapshot().precision.tapRPM,1080);assert.equal(sim.snapshot().precision.streak,10);
  assert.ok(Math.abs(sim.state.shot-60/1080)<1e-9);
  // At the cap, a continuous sequence over a second sustains 18 hits.
  let count=0;sim.state.shot=0;
  for(let i=0;i<60;i++){
   const j=sim.snapshot().items.values().next().value;assert.ok(j);hit={collider:j.collider,timeOfImpact:4};
   if(sim.step(CFG.step,{move:{x:0,z:0},fire:true,manual:true,single:true,target:j.body.translation()}))count++;
  }
  assert.equal(count,18);assert.equal(sim.snapshot().precision.tapRPM,1080);
 }
 if(pickup.kind==='pulse'){assert.ok(sim.state.score>score);assert.ok(events.some(x=>x[0]==='powerPulse'));}
}
assert.equal(seen.size,4);sim.reset();assert.equal(sim.snapshot().powers.pickups.size,0);assert.deepEqual(sim.snapshot().powers.timers,{boost:0,shield:0});
sim.start();const breakAvatar=lastWorld.bodies[5];
for(let n=0;n<600&&!sim.snapshot().powers.pickups.size;n++)tick();
const first=sim.snapshot().powers.pickups.values().next().value;assert.ok(first);assert.equal(first.kind,'shield');
breakAvatar.setTranslation({x:first.x,y:.66,z:first.z});tick();breakAvatar.setTranslation({x:0,y:.66,z:0});
function clearWave(){
 for(let i=0;i<150&&sim.snapshot().items.size;i++){
   const object=sim.snapshot().items.values().next().value;
   sim.state.shot=0;hit={collider:object.collider,timeOfImpact:4};sim.step(CFG.step,{move:{x:0,z:0},fire:true});
 }
 assert.equal(sim.snapshot().items.size,0);assert.equal(sim.state.phase,'intermission');
}
clearWave();assert.equal(sim.state.wave,1);assert.equal(sim.state.breakLeft,CFG.waveBreak);
const powerClock=sim.snapshot().powers.clock,powerTimer=sim.snapshot().powers.timers.shield,activeElapsed=sim.state.activeElapsed;
assert.ok(powerTimer>0);const scoreBeforeBreak=sim.state.score,beamsBeforeBreak=events.filter(x=>x[0]==='beam').length;
sim.pause();assert.equal(sim.state.phase,'paused');sim.step(3,{move:{x:0,z:0},fire:false});assert.equal(sim.state.breakLeft,CFG.waveBreak);
sim.pause();assert.equal(sim.state.phase,'intermission');
for(let n=0;n<Math.round(CFG.waveBreak/CFG.step)-1;n++){sim.step(CFG.step,{move:{x:1,z:0},fire:true});}
assert.equal(sim.state.phase,'intermission');assert.equal(sim.state.wave,1);assert.equal(sim.snapshot().items.size,0);assert.ok(breakAvatar.linvel().x>0);
assert.equal(sim.snapshot().powers.clock,powerClock);assert.equal(sim.snapshot().powers.timers.shield,powerTimer);assert.equal(sim.state.activeElapsed,activeElapsed);assert.equal(sim.state.score,scoreBeforeBreak);assert.equal(events.filter(x=>x[0]==='beam').length,beamsBeforeBreak);
tick();assert.equal(sim.state.phase,'play');assert.equal(sim.state.wave,2);assert.equal(sim.snapshot().items.size,waveCount(2));assert.equal(sim.state.breakLeft,0);
tick();assert.ok(sim.snapshot().powers.timers.shield<powerTimer);
clearWave();sim.reset();assert.equal(sim.state.phase,'ready');assert.equal(sim.state.breakLeft,0);
// Precision integration: only deliberate, actual collider hits count.
sim.start();
const aim=()=>{const target=sim.snapshot().items.values().next().value;return {target:target.body.translation(),collider:target.collider};};
const shoot=(single,manual=true,connect=true)=>{
 const {target,collider}=aim();hit=connect?{collider,timeOfImpact:4}:null;
 return sim.step(CFG.step,{move:{x:0,z:0},fire:true,manual,single,target});
};
for(let i=0;i<4;i++){sim.state.shot=0;assert.equal(shoot(true),true);}
let pr=sim.snapshot().precision;assert.equal(pr.streak,4);assert.equal(pr.hits,4);assert.equal(pr.shots,4);assert.equal(pr.accuracy,100);assert.equal(pr.multiplier,1.25);assert.equal(pr.tapRPM,375);assert.ok(Math.abs(sim.state.shot-.16)<1e-8);
assert.equal(shoot(true),false);assert.equal(sim.snapshot().precision.shots,4);
sim.state.shot=0;assert.equal(shoot(false),true);assert.equal(sim.snapshot().precision.streak,4);assert.equal(sim.state.shot,.2);
sim.state.shot=0;assert.equal(shoot(false,false),true);assert.equal(sim.snapshot().precision.streak,4);assert.equal(sim.state.shot,.2);
sim.state.shot=0;assert.equal(shoot(true,true,false),true);pr=sim.snapshot().precision;assert.equal(pr.streak,0);assert.equal(pr.shots,5);assert.equal(pr.accuracy,80);assert.equal(pr.tapRPM,300);
// Establish a fresh chain, pause, then finish the wave with auto-return. Chain
// freezes on both pause and intermission; reset clears the lifetime statistics.
for(let i=0;i<3;i++){sim.state.shot=0;assert.equal(shoot(true),true);}
sim.pause();pr=sim.snapshot().precision;sim.step(1,{move:{x:0,z:0},fire:true,manual:true,single:true});assert.deepEqual(sim.snapshot().precision,pr);sim.pause();
clearWave();pr=sim.snapshot().precision;assert.equal(pr.streak,3);for(let i=0;i<60;i++)tick();assert.deepEqual(sim.snapshot().precision,pr);
sim.reset();assert.equal(sim.snapshot().precision.shots,0);assert.equal(sim.snapshot().precision.tapRPM,300);
// Fixed-step cadence: deliberately miss a distant point while holding manual
// fire; count the actual emitted shots without forcing cooldowns. Fractional
// carry avoids a 13th-tick penalty at exactly 300 RPM.
sim.start();let shotCount=0;
for(let i=0;i<60;i++){hit=null;if(sim.step(CFG.step,{move:{x:0,z:0},fire:true,manual:true,single:false,target:{x:4,y:.9,z:4}}))shotCount++;}
assert.equal(shotCount,5);assert.equal(sim.snapshot().precision.shots,0);
// Full eleven-wave mock playthrough: progression is actually wired into spawn
// velocity, homing force, caps and next-wave state (not just a standalone curve).
sim.start();
for(let wave=1;wave<=11;wave++){
  assert.equal(sim.state.wave,wave);assert.equal(sim.state.phase,'play');
  const prof=difficultyForWave(wave),avatar=lastWorld.bodies[5];
  avatar.setTranslation({x:0,y:.66,z:0});
  for(const j of sim.snapshot().items.values()){
    const v=j.body.linvel();assert.ok(Math.hypot(v.x,v.z)>=prof.spawnMin-1e-8&&Math.hypot(v.x,v.z)<=prof.spawnMax+1e-8);
    const p=j.body.translation();assert.ok(p.x*v.x+p.z*v.z<0,'spawn must aim inward toward player');
  }
  const j=sim.snapshot().items.values().next().value;j.body.setTranslation({x:4,y:j.h,z:0});j.body.setLinvel({x:0,y:0,z:0});
  tick();assert.ok(Math.abs(j.body.linvel().x+prof.pull*CFG.step)<1e-8);
  assert.ok(sim.snapshot().items.size<=CFG.maxBodies);
  if(wave<11){clearWave();for(let i=0;i<Math.round(CFG.waveBreak/CFG.step);i++)tick();}
}
sim.reset();assert.equal(sim.state.wave,1);assert.equal(sim.snapshot().powers.pickups.size,0);
sim.dispose();
console.log('PASS: responsive screen-relative movement, wave cap, split rules, top-five persistence, fixed-step cap, reset/pause, destruction and damage event lifecycle, all four power-up effects, full intermission lifecycle, clock freeze and movement; precision shot gating, hit/miss accounting, pause and break freeze, reset, fixed-step firing cadence, and 11-wave aggression playthrough (mock).');
