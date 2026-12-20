const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../../games/prim-pong/play.html'),'utf8'),window={},env=vm.createContext({window,URL,atob,Blob});
for(const id of ['harmonic-rules','rules','catalog-rules']) vm.runInContext(html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1],env);
const {C,createGame,types}=window.PrimPongConcept;
assert.deepEqual(Array.from(types).sort(),['error','grief','lag','mega']);
let seed=0x3bef30;
function rng(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
const track=window.EODCatalog.tracks[6],energy=Uint8Array.from(Buffer.from(track.energy,'base64')),intensityMap=Uint8Array.from(Buffer.from(track.intensity,'base64'));
const rhythm={enabled:true,time:0,rate:1,revision:1,bpm:track.bpm,energy,energyHz:track.energyHz,cues:track.cues,beats:track.beats,transients:track.transients,intensityMap,intensityHz:track.intensityHz};
for(const spectral of [false,true]){
 const g=createGame(rng);g.reset('local',true,'track');g.start();const s=g.state,seen=[],spawns=new Set(),collected=new Set();
 let ticks=0;
 // Keep the ball in play for long enough to validate events with and without spectral timing.
 // Aim at the cube, including deliberately steering to the phantom counter-zone when marked.
 for(let i=0;i<120*360;i++){
  const b=s.balls[0];rhythm.time=s.elapsed;
  const target=s.paddles.map((p,side)=>{let x=b.z+(s.power.active?.kind==='phantom'&&s.power.active.target===side?.84:0);
   if(s.power.active?.kind==='invert'&&s.power.active.target===side)x=-x;
   return Math.max(-4,Math.min(4,x));});
  g.step(C.step,{targets:target,keys:[0,0],rhythm:spectral?rhythm:undefined});ticks++;
  assert(!(s.event&&(s.power.active||s.power.pickup)),'overlapping effects');
  assert(s.balls.length<=1+C.maxDecoys); assert.equal(s.balls.filter(b=>b.main).length,1);
  assert(s.balls.every(b=>[b.x,b.z,b.vx,b.vz].every(Number.isFinite)));
  if(g.activate)for(let side=0;side<2;side++)for(let slot=0;slot<2;slot++)g.activate(side,slot);
  for(const e of g.drain()){if(e.type==='event')seen.push(e.kind);if(e.type==='pickupSpawn')spawns.add(e.kind);if(e.type===(g.activate?'pickupCollect':'power'))collected.add(e.kind);}
 }
 assert.deepEqual(Array.from(new Set(seen)).sort(),['error','grief','lag','mega']);
 assert(seen.every((x,i)=>i===0||x!==seen[i-1]));
 assert.deepEqual(Array.from(spawns).sort(),Array.from(window.PrimPower.kinds).sort(),'all configured pickup kinds must spawn');
 assert(collected.size>=2,'pickups must be reachable during sustained play');
 assert.equal(g.trigger('reverse',true),false);
 console.log(spectral?'SPECTRAL':'CLASSIC',{ticks,events:seen.length,types:[...new Set(seen)],spawns:[...spawns],collected:[...collected],score:Array.from(s.score)});
}
for(const spectral of [false,true]){
 const g=createGame(()=>.5);g.reset('local',true,'track');const s=g.state;s.phase='play';s.elapsed=8;
 const b=s.balls[0];Object.assign(b,{x:-2,z:0,vx:10,vz:0,lastHit:0});
 assert(g.spawnPickup('invert'));const q=s.power.pickup;
 s.nextEvent=s.elapsed;Object.assign(b,{x:q.x-.04,z:q.z,vx:10,vz:0});
 const step=targets=>{rhythm.time=s.elapsed;g.step(C.step,{targets,rhythm:spectral?rhythm:undefined});};
 step([0,0]);if(g.activate){assert.equal(s.power.active,null);assert.equal(s.power.slots[0][0],'invert');assert(g.activate(0,0));}assert.equal(s.power.active.kind,'invert');assert.equal(s.event,null);
 step([1,1]);assert.equal(s.paddles[0].z,1);assert.equal(s.paddles[1].z,-1);
 s.power.active.remaining=C.step/2;step([1,1]);assert.equal(s.power.active,null);assert.equal(s.paddles[1].z,1);
 step([1,1]);assert(types.includes(s.event),'queued event resumes after pickup expires');
}
console.log('PASS pickup-only reversal, target controls, expiry, event recovery, all random events and pickups in both modes.');
