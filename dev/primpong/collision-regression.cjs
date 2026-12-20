'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../../games/prim-pong/play.html'),'utf8'),window={},env=vm.createContext({window,URL,atob,Blob});
for(const id of ['harmonic-rules','rules','catalog-rules'])vm.runInContext(html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1],env);
const {C,createGame}=window.PrimPongConcept,H=window.PrimHarmonic,CM=window.PrimCollisionMusic,S=window.PrimStrike,tracks=window.EODCatalog.tracks;
const t=tracks.find(x=>x.id==='gloomcvlt'),map=CM.prepare(t.percussion);
assert.equal(tracks.filter(x=>x.percussion).length,1);
assert(map.hits.length>900&&map.wood.length>500);
assert(map.hits.every((v,i)=>v[0]<t.seconds&&(!i||v[0]>map.hits[i-1][0])));
assert(map.wood.filter(x=>x>=140&&x<160).length>75);
const clean=CM.audio(100,Infinity,144,map,H.warpRate);assert.equal(clean.rate,1);assert.equal(clean.gain,1);
let integrity=100;for(let i=0;i<4;i++)integrity=CM.restore(integrity,{kind:'MISS'});assert.equal(integrity,4);
let minGain=1,minRate=1;for(let i=0;i<600;i++){let fx=CM.audio(integrity,Infinity,142+i*.01,map,H.warpRate);minGain=Math.min(minGain,fx.gain);minRate=Math.min(minRate,fx.rate);assert(fx.rate>=.54&&fx.rate<=1&&fx.gain>=.16&&fx.gain<=1);}
assert(minGain<.55&&minRate<.86);for(let i=0;i<24;i++)integrity=CM.restore(integrity,{kind:'RETURN',synced:true,percussion:true});assert.equal(integrity,100);assert.equal(CM.audio(integrity,Infinity,144,map,H.warpRate).rate,1);
function simulate(damage){
 const g=createGame(()=>.5);g.reset('local',false,'track');g.start();const s=g.state,x={enabled:true,time:138,rate:1,revision:1,bpm:t.bpm,offset:t.offset,cues:t.cues,beats:t.beats,transients:t.transients,grid:t.grid,energy:Uint8Array.from(atob(t.energy),c=>c.charCodeAt(0)),energyHz:t.energyHz,intensityMap:Uint8Array.from(atob(t.intensity),c=>c.charCodeAt(0)),intensityHz:t.intensityHz,collisionMap:map};
 let health=100,lowHealth=100,warpAge=Infinity,mapped=0,locks=0,wood=0,routed=0,wall=0,misses=0,lowestRate=1,lowestGain=1,recovered=false,stop=0;
 for(let i=0;i<120*100&&x.time<235;i++){
  if(warpAge<1.38)warpAge+=C.step;
  const fx=CM.audio(health,warpAge,x.time,map,H.warpRate);x.rate=damage?fx.rate:1;lowestRate=Math.min(lowestRate,x.rate);lowestGain=Math.min(lowestGain,fx.gain);const b=s.balls[0],q=b.rhythmPlan,imp=H.nextImpact(b,C,.001),side=b.vx<0?0:1;
  let targets=[Math.max(-4,Math.min(4,b.z+.65)),Math.max(-4,Math.min(4,b.z-.65))];
  const fail=damage&&s.elapsed>8&&s.elapsed<33;
  if(fail)targets[side]=b.z<0?4:-4;
  if(!fail&&s.phase==='play'&&S.realCue(q)&&q.side==='paddle'&&imp?.side==='paddle'&&(q.target-x.time)/x.rate<=.07&&(q.target-x.time)/x.rate>=-.02)g.strike(side,x);
  g.step(C.step,{targets,keys:[0,0],rhythm:x});x.time+=C.step*x.rate;
  for(const e of g.drain()){
   if(e.main&&['hit','wall'].includes(e.type)){
    if(e.percussion){mapped++;if(e.synced)locks++;if(e.type==='wall'&&e.cue==='WOOD'&&e.synced)wood++;}
    if(e.type==='wall'){wall++;health=CM.restore(health,{kind:'WALL',...e});}else{health=CM.restore(health,{kind:'RETURN',...e});if(e.routed)routed++;}
   }
   if(e.type==='strikeResult')health=CM.restore(health,{kind:'STRIKE',grade:e.grade});
   if(e.type==='point'){misses++;health=CM.restore(health,{kind:'MISS'});warpAge=0;}
  }
  lowHealth=Math.min(lowHealth,health);if(damage&&lowHealth<55&&health>80)recovered=true;
  assert(s.balls.every(b=>[b.x,b.z,b.vx,b.vz].every(Number.isFinite)&&Math.hypot(b.vx,b.vz)<=C.harmonicMaxSpeed+.001));assert(health>=0&&health<=100);stop++;
 }
 return {damage,mapped,locks,wood,routed,wall,misses,lowHealth,health,lowestRate,lowestGain,recovered,stop};
}
const a=simulate(false),b=simulate(true);console.log(a,b);
assert(a.mapped>=25&&a.locks/a.mapped>.90&&a.wood>=8);
assert(b.mapped>=20&&b.locks/b.mapped>.85&&b.wood>=5&&b.lowHealth<55&&b.lowestRate<.7&&b.lowestGain<.7&&b.recovered);
console.log('PASS original timestamp attacks, feasible wood wall locks, transport degradation and collision-driven recovery; physically capped speed and map isolation.');
