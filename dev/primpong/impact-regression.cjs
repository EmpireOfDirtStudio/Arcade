'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../../games/prim-pong/play.html'),'utf8'),window={},env=vm.createContext({window,URL,atob,Blob});
for(const id of ['harmonic-rules','rules','catalog-rules'])vm.runInContext(html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1],env);
const A=window.PrimArcade,R=window.PrimRecords,{C,createGame}=window.PrimPongConcept;
let a=A.fresh();assert.equal(a.multiplier,1);assert.equal(A.strike(a,'PERFECT').powered,false);assert.equal(a.spike,24);assert.equal(a.points,250);
assert.equal(A.strike(a,'PERFECT').powered,false);assert.equal(a.spike,48);assert.equal(a.multiplier,2);assert.equal(a.points,750);
assert.equal(A.strike(a,'PERFECT').powered,false);assert.equal(a.spike,72);const charge=a.spike,score=a.points;
const power=A.strike(a,'PERFECT',true);assert(power.powered&&power.factor>1);assert.equal(a.spike,charge-A.COST);assert.equal(a.points-score,400*3);
assert.equal(a.spikes,1);assert.equal(a.multiplier,3);assert.equal(A.strike(a,'BEAT').powered,false);assert.equal(a.spike,28);A.miss(a);assert.equal(a.spike,13);assert.equal(a.chain,0);assert.equal(a.multiplier,1);
for(let i=0;i<500;i++)A.strike(a,'PERFECT');assert.equal(a.multiplier,5);assert(a.spike>=0&&a.spike<=100);
a.points=A.CAP-2;A.goal(a);assert.equal(a.points,A.CAP);assert.equal(a.lastAward,2);
console.log('PASS charge/spike consumption, rhythmic refill, capped 5x combo/score, miss breaks chain.');
const g=createGame(()=>.5),s=g.state;g.reset('local',false,'track');g.start();s.phase='play';
function incoming(side,main=true){
 const b=main?s.balls[0]:{...s.balls[0],main:false};
 const dir=side?1:-1;Object.assign(b,{x:dir*(C.paddleX-.28-C.ball-.09),z:0,vx:dir*20,vz:0,main});return b;
}
const step=r=>g.step(C.step,{targets:[0,0],keys:[0,0],rhythm:r});
for(let n=0;n<4;n++){incoming(0);step();assert.equal(s.arcade[1].points,0);}
assert.equal(s.arcade[0].chain,4);assert.equal(s.arcade[0].multiplier,3);assert.equal(s.arcade[0].points,800);
incoming(1);step();assert.equal(s.arcade[1].points,100);assert.equal(s.arcade[0].points,800);
const decoy=incoming(1,false);s.balls.push(decoy);Object.assign(s.balls[0],{x:0,z:0,vx:8,vz:0});step();assert.equal(s.arcade[1].points,100);s.balls=s.balls.filter(b=>b.main);
const q=s.balls[0];Object.assign(q,{x:-.2,z:0,vx:20,vz:0,lastHit:0});s.power.pickup={kind:'invert',x:0,z:0,radius:.75,spawned:s.elapsed,expires:s.elapsed+6};step();const collectedPoints=g.activate?800:1400;assert.equal(s.arcade[0].points,collectedPoints);
if(g.activate){
 assert.equal(s.power.active,null);assert.equal(s.power.slots[0][0],'invert');
 assert.equal(g.drain().filter(e=>e.type==='pickupCollect').length,1);
 assert(g.activate(0,0));assert.equal(s.arcade[0].points,collectedPoints);
}
step();assert.equal(s.arcade[0].points,collectedPoints);assert.equal(g.drain().filter(e=>e.type==='power').length,1);
q.x=12.6;q.z=5;q.vx=20;step();assert.equal(s.score[0],1);assert.equal(s.arcade[0].points,collectedPoints+(g.activate?2250:1500));assert.equal(s.arcade[1].chain,0);
g.reset();assert.equal(s.arcade[0].points,0);assert.equal(s.arcade[1].multiplier,1);
console.log('PASS physically swept returns, independent side scores, decoys excluded, retained pickup, activated goal bonus, reset.');
// Run the actual timed strike path repeatedly; only a valid contact can spend charge.
g.reset('local',false,'track');g.start();s.phase='play';let physicalSpikes=0,previous=0;
for(let n=0;n<5;n++){
 const b=s.balls[0],time=10+n*2,dir=-1,face=dir*(C.paddleX-.28-C.ball),delta=.05;
 Object.assign(b,{x:face-dir*16*delta,z:0,vx:-16,vz:0,attackFactor:1,rhythmRevision:1,lastPlanAt:s.elapsed,rhythmPlan:{target:time+delta,kind:'ONSET',side:'paddle',minSpeed:4.5,maxSpeed:36,intensity:.6},pendingStrike:null,strikeAttempt:null});
 const r={enabled:true,time,rate:1,revision:1,bpm:120,intensity:.6,cues:[],beats:[],transients:[time+delta]};
 const spike=n===3;assert(g.strike(0,r,spike));assert(!g.strike(0,r,spike));
 let finished=false;
 for(let i=0;i<60&&!finished;i++){step(r);r.time+=C.step;for(const e of g.drain())if(e.type==='strikeResult'){assert.equal(e.grade,'PERFECT');if(e.powered){physicalSpikes++;assert.equal(s.arcade[0].spike,previous-60);assert(e.factor>1.75);}finished=true;}}
 assert(finished);previous=s.arcade[0].spike;
}
assert.equal(physicalSpikes,1);assert.equal(s.arcade[1].spike,0);
console.log('PASS actual strike physics consumes one charge, no input spam, P2 independent.');
const disk=new Map(),storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)};
disk.set(R.LEGACY,JSON.stringify([{name:'Legacy',conceded:2,rally:8}]));
assert.equal(R.read(storage).rows[0].arcade,0);
const match=(name,score,arcade,opts={})=>{const g=createGame(()=>.5);g.reset(opts.mode||'bot',opts.chaos??true,opts.rule||'track');g.start();Object.assign(g.state,{score,tested:!!opts.test});g.state.arcade[0].points=arcade;g.state.arcade[0].best=7;g.finish(opts.reason||'track');return R.fromMatch(g.state,{name,rhythm:true,track:'Test'});};
const win=match('Winner',[7,2],2400,{rule:'seven',reason:'seven'}),surv=match('Survivor',[2,5],5000),draw=match('Tie',[3,3],4000);
assert(win&&surv&&draw);assert.equal(surv.conceded,5);assert.equal(surv.arcade,5000);assert.equal(R.top([win,draw,surv])[0].name,'Survivor');
assert.equal(match('Early loss',[2,7],9999,{rule:'seven',reason:'seven'}),null);
for(const opts of [{test:true},{chaos:false},{mode:'local'}])assert.equal(match('Unranked',[2,5],9999,opts),null);
for(const x of [win,surv,draw,...Array.from({length:15},(_,i)=>match('P'+i,[1,4],100+i))])R.save(storage,R.read(storage).rows,x);
assert.equal(R.read(storage).rows.length,5);
assert.equal(R.read(storage).rows[0].name,'Survivor');assert.equal(R.read(storage).rows[0].combo,7);
assert.equal(R.clean({...surv,arcade:Infinity}),null);assert.equal(R.clean({...surv,combo:-1}),null);
assert.equal(R.save({getItem(){throw Error()},setItem(){throw Error()}},[],surv).persistent,false);
console.log('PASS high-score ordering, survivor/draw, exclusions, migration, top-five cap and denied storage.');
