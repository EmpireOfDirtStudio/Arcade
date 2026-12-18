const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'games/prim-pong/index.html','utf8'),window={},env=vm.createContext({window,URL,atob,Blob});
for(const id of ['harmonic-rules','rules','catalog-rules'])vm.runInContext(html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1],env);
const {C,createGame}=window.PrimPongConcept,H=window.PrimHarmonic,S=window.PrimStrike;
function incoming(side,delta=.05,miss=false){
 const g=createGame(()=>.5);g.reset('local',false,'track');const s=g.state;s.phase='play';const b=s.balls[0],dir=side?1:-1;
 const r={enabled:true,time:10,rate:1,revision:1,bpm:120,intensity:.6,cues:[],beats:[],transients:[10+delta]};
 const face=dir*(C.paddleX-.28-C.ball),speed=16;
 Object.assign(b,{x:face-dir*speed*delta,z:miss?4.5:0,vx:dir*speed,vz:0,attackFactor:1,rhythmRevision:1,lastPlanAt:0,rhythmPlan:{target:r.time+delta,kind:'ONSET',side:'paddle',minSpeed:4.5,maxSpeed:36,intensity:.6}});
 const events=[];
 function step(n=1){for(let i=0;i<n;i++){g.step(C.step,{targets:[0,0],keys:[0,0],rhythm:r});r.time+=C.step;events.push(...g.drain());}}
 function untilHit(){for(let i=0;i<100&&!events.some(e=>e.type==='hit'&&e.main);i++)step();assert(events.some(e=>e.type==='hit'&&e.main));}
 return {g,s,b,r,events,step,untilHit,dir,side};
}
for(const side of [0,1]){
 const exact=incoming(side);assert(exact.g.strike(side,exact.r));assert(!exact.g.strike(side,exact.r),'spam cannot replace an attempt');
 exact.untilHit();assert.equal(exact.s.strikes[side].last,'PERFECT');assert.equal(exact.s.strikes[side].combo,1);assert.equal(exact.s.strikes[side].resonance,17);assert(exact.b.attackFactor>1.45);assert.equal(exact.s.strikes[1-side].resonance,0);
 const fast=Math.hypot(exact.b.vx,exact.b.vz);assert(fast>H.pace(C,exact.r).desired*1.35);exact.step(18);assert(exact.b.attackFactor>1.45&&Math.hypot(exact.b.vx,exact.b.vz)>H.pace(C,exact.r).desired*1.05,'physics planner must retain earned momentum');
 const good=incoming(side,.12);assert(good.g.strike(side,good.r));good.untilHit();assert.equal(good.s.strikes[side].last,'BEAT');assert(good.b.attackFactor>1.2);assert(fast>Math.hypot(good.b.vx,good.b.vz));
 const bad=incoming(side,.30);assert(bad.g.strike(side,bad.r));bad.untilHit();assert.equal(bad.s.strikes[side].last,'OFF BEAT');assert.equal(bad.s.strikes[side].combo,0);assert.equal(bad.b.attackFactor,.8);
 const plain=incoming(side);plain.s.strikes[side].resonance=50;plain.s.strikes[side].combo=4;plain.untilHit();assert.equal(plain.s.strikes[side].opportunities,0);plain.step(16);assert.equal(plain.s.strikes[side].last,'RETURN');assert.equal(plain.s.strikes[side].resonance,40);assert.equal(plain.s.strikes[side].combo,0);assert.equal(plain.b.attackFactor,1);
 const late=incoming(side);late.untilHit();late.step(4);assert(late.g.strike(side,late.r),'late grace');assert.equal(late.s.strikes[side].last,'PERFECT');assert(late.b.attackFactor>1.45);assert(!late.g.strike(side,late.r),'late cannot double hit');
 const expired=incoming(side);expired.untilHit();expired.step(18);assert(!expired.g.strike(side,expired.r),'expired grace');assert.equal(expired.s.strikes[side].last,'RETURN');
 const mis=incoming(side,.05,true);mis.s.strikes[side].resonance=80;assert(mis.g.strike(side,mis.r));mis.step(100);assert.equal(mis.s.score[1-side],1);assert.equal(mis.s.strikes[side].resonance,46);assert.equal(mis.s.strikes[side].hits,0);
 const paused=incoming(side);assert(paused.g.strike(side,paused.r));paused.g.pause();assert(!paused.b.strikeAttempt);assert(!paused.g.strike(side,paused.r));paused.g.reset();assert.equal(paused.s.strikes[side].resonance,0);
}
const p=S.fresh();for(let i=0;i<100;i++)S.resolve(p,'PERFECT');assert.equal(p.resonance,100);assert.equal(p.combo,100);assert(S.resolve(p,'PERFECT').factor<=1.75);S.miss(p);assert.equal(p.resonance,66);assert.equal(p.combo,0);
console.log('PASS both sides: perfect, good, early penalty, late grace, anti-spam, passive return, miss, pause/reset, persistent flight power, bounded charge.');
let totalTicks=0,totalHits=0,perfects=0,contacts=0,locked=0,plans=0;
for(const t of window.EODCatalog.tracks){
 const energy=Uint8Array.from(Buffer.from(t.energy,'base64')),intensityMap=Uint8Array.from(Buffer.from(t.intensity,'base64'));
 const g=createGame(()=>.5),s=g.state;g.reset('local',false,'track');g.start();
 const r={enabled:true,time:0,rate:1,revision:1,bpm:t.bpm,energy,energyHz:t.energyHz,cues:t.cues,beats:t.beats,transients:t.transients,intensityMap,intensityHz:t.intensityHz};
 let hitCount=0,perfect=0,n=0,yes=0,planned=0;
 for(let i=0;i<120*60;i++){
  r.time=s.elapsed;const b=s.balls[0],q=b.rhythmPlan,imp=H.nextImpact(b,C,.001),targets=[Math.max(-4,Math.min(4,b.z-.55)),Math.max(-4,Math.min(4,b.z+.55))];
  if(s.phase==='play'&&S.realCue(q)&&q.side==='paddle'&&imp?.side==='paddle'&&q.target-r.time<=.045&&q.target-r.time>=-.025)g.strike(b.vx<0?0:1,r);
  g.step(C.step,{targets,keys:[0,0],rhythm:r});totalTicks++;
  for(const e of g.drain()){if(e.type==='strikeResult'&&['PERFECT','BEAT'].includes(e.grade)){hitCount++;if(e.grade==='PERFECT')perfect++;}if(e.main&&(e.type==='wall'||e.type==='hit')){n++;if(e.cue){planned++;if(e.synced)yes++;}}}
  assert(s.balls.every(x=>Number.isFinite(x.x)&&Number.isFinite(x.z)&&Math.hypot(x.vx,x.vz)<=C.harmonicMaxSpeed+.001));
  assert(s.strikes.every(p=>p.resonance>=0&&p.resonance<=100&&p.hits<=p.opportunities&&p.perfects<=p.hits));
 }
 assert(hitCount>=2,t.title+' no usable strike windows');assert(planned>0&&yes/planned>.9,t.title+' timing '+yes+'/'+planned);
 totalHits+=hitCount;perfects+=perfect;contacts+=n;plans+=planned;locked+=yes;
 console.log(t.title,hitCount+' scored strikes / '+perfect+' perfect; '+yes+'/'+planned+' timed impacts');
}
console.log({totalTicks,totalHits,perfects,contacts,locked,plans});
assert(totalHits>200&&locked/plans>.94);
console.log('PASS active beat strikes exercised with all 22 tracks; timing and speed caps preserved.');
