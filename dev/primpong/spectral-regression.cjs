const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../../games/prim-pong/play.html'),'utf8'),window={},env=vm.createContext({window,URL,atob,Blob});
for(const id of ['harmonic-rules','rules','catalog-rules'])vm.runInContext(html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1],env);
const H=window.PrimHarmonic,{C,createGame}=window.PrimPongConcept,Power=window.PrimPower,tracks=window.EODCatalog.tracks;
let time=0;
const r=(high=false)=>({enabled:true,time,rate:1,revision:1,bpm:122,energy:Uint8Array.from({length:1800},()=>high?255:0),energyHz:20,intensity:high?1:0,cues:[],beats:[],transients:[]});
assert(H.pace(C,r(true)).desired>H.pace(C,r(false)).desired*4);
assert.equal(H.pace(C,{...r(true),bpm:60}).desired,H.pace(C,{...r(true),bpm:180}).desired);
assert.equal(H.plan({x:0,z:0,vx:10,vz:0},C,r()),null,'no fabricated timing grid');
function setup(kind,side=1){
 const g=createGame(()=>.5);g.reset('local',false);g.state.phase='play';const s=g.state,b=s.balls[0],d=side===1?1:-1;
 Object.assign(b,{x:-d*3,z:0,vx:d*10,vz:0,lastHit:1-side});
 assert(g.spawnPickup(kind));const q=s.power.pickup;assert(q.x*d> b.x*d);assert.equal(s.power.active,null);
 // Saw the pickup, then actually struck it during the real sweep.
 Object.assign(b,{x:q.x-d*.08,z:q.z,vx:d*14,vz:0});
 const step=(targets=[0,0],keys=[0,0])=>{time+=C.step;g.step(C.step,{targets,keys,rhythm:r()});};
 step();if(g.activate){assert.equal(s.power.active,null);assert.equal(s.power.slots[1-side][0],kind);assert(g.activate(1-side,0));}assert.equal(s.power.active?.kind,kind);assert.equal(s.power.active.target,side);return {g,s,b,step};
}
for(const side of [0,1]){
 for(const offset of [-.85,0,.85]){
  const {g,s,b,step}=setup('phantom',side),d=side===1?1:-1;
  Object.assign(b,{x:d*(C.paddleX-.28-C.ball-.02),z:offset*C.paddleHalf,vx:d*12,vz:0,rhythmRevision:1});
  step();assert.equal(Math.sign(b.vx),offset<-.55?-d:d);assert.equal(s.power.active,null);assert.equal(g.drain().some(e=>e.type==='phantomPass'),offset>=-.55);
 }
 const {s,step,g}=setup('invert',side);step([1.2,1.2]);assert.equal(s.paddles[side].z,-1.2);assert.equal(s.paddles[1-side].z,1.2);
 const elapsed=s.elapsed,remaining=s.power.active.remaining;g.pause();step();assert.equal(s.elapsed,elapsed);assert.equal(s.power.active.remaining,remaining);g.pause();g.reset();assert.equal(s.power.active,null);
}
{
 const {g,s,b,step}=setup('multi');assert.equal(s.balls.length,4);assert.equal(s.balls.filter(b=>b.main).length,1);
 const d=s.balls[1];Object.assign(d,{x:C.halfX+.54,z:5,vx:20,vz:0});step();assert.equal(s.score[0],0);
 g.finish();assert.equal(s.balls.length,1);assert.equal(s.power.active,null);
}
{
 const {g,s,b,step}=setup('particle');assert.equal(s.balls.length,1);step([1,1]);assert.equal(s.paddles[0].z,1);assert.equal(s.paddles[1].z,1);
 Object.assign(b,{x:C.halfX+.54,z:5,vx:20,vz:0});step();assert.equal(s.score[0],1);assert.equal(s.power.active,null);assert.equal(s.power.pickup,null);
}
console.log('PASS both sides: swept pickups, phantom top-edge-only, target-only reversal, pause, reset, visual-only particles, single scoring cube, point/finish cleanup, no synthetic grid');
let contacts=0,locks=0,planned=0,cycles=0,minDrive=1,maxDrive=0,spawned=new Set(),collected=new Set();
for(const t of tracks){
 const energy=Uint8Array.from(Buffer.from(t.energy,'base64')),intensityMap=Uint8Array.from(Buffer.from(t.intensity,'base64'));
 const rhythm={enabled:true,time:0,rate:1,revision:1,bpm:t.bpm,energy,energyHz:t.energyHz,cues:t.cues,beats:t.beats,transients:t.transients,intensityMap,intensityHz:t.intensityHz};
 const g=createGame(()=>.5),s=g.state;g.reset('local',false,'track');g.start();
 let n=0,m=0,a=0;
 for(let i=0;i<120*60;i++){
  rhythm.time=s.elapsed;const b=s.balls[0],targets=[Math.max(-4,Math.min(4,b.z-.8)),Math.max(-4,Math.min(4,b.z+.8))];
  g.step(C.step,{targets,keys:[0,0],rhythm});cycles++;
  assert(s.balls.every(b=>[b.x,b.z,b.vx,b.vz].every(Number.isFinite)&&Math.hypot(b.vx,b.vz)<=C.harmonicMaxSpeed+.001));
  for(const e of g.drain())if(e.main&&(e.type==='hit'||e.type==='wall')){n++;if(e.cue){m++;if(e.synced)a++;}}
  if(i%30===0){const drive=H.spectrum(rhythm).drive;minDrive=Math.min(minDrive,drive);maxDrive=Math.max(maxDrive,drive);}
 }
 assert(n>=10&&m>=5,t.title+' '+n+'/'+m);assert(a/m>.90,t.title+' '+a+'/'+m);contacts+=n;planned+=m;locks+=a;console.log(t.title,a+'/'+m+' planned / '+n+' contacts');
}
console.log({cycles,contacts,planned,locks,minDrive,maxDrive});
assert(locks/planned>.95);assert(maxDrive-minDrive>.35);
console.log('PASS all 22 real spectral maps, physically bounded speed and timing.');
{
 const g=createGame(()=>.5),s=g.state;g.reset('local',true,'track');g.state.phase='play';s.elapsed=7;
 const b=s.balls[0];Object.assign(b,{x:2,z:0,vx:10,vz:0,lastHit:0});
 const rhythm=r(true);g.step(C.step,{targets:[0,0],rhythm});
 const q=s.power.pickup;assert(q&&q.x<b.x-1.8);assert.equal(s.power.active,null,'never silently grant a pickup');
 // Strike the target on return, not on the outgoing flight.
 Object.assign(b,{x:q.x+.085,z:q.z,vx:-10,vz:0,lastHit:1});g.step(C.step,{targets:[0,0],rhythm});
 if(g.activate){assert.equal(s.power.active,null);assert.equal(s.power.slots[1][0],q.kind);assert(g.activate(1,0));}
 assert.equal(s.power.active?.target,0);
 g.trigger('grief',true);assert.equal(s.power.active,null);assert.equal(s.balls.length,4);
 g.clearEvent();assert.equal(s.balls.length,1);
}
{
 const {g,s,b,step}=setup('invert',1);s.paddles.forEach(p=>p.z=0);
 step([null,null],[1,1]);assert(s.paddles[0].z>0&&s.paddles[1].z<0);
 s.power.active.remaining=.001;step([1,1]);assert.equal(s.power.active,null);assert.equal(s.paddles[1].z,1);
}
console.log('PASS natural spawn only in return lane, targeted keyboard inversion and expiry, legacy-event exclusivity and cleanup.');
