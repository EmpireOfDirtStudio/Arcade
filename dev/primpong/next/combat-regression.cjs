'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const html=fs.readFileSync(process.argv[2]==='-'?0:process.argv[2]||'games/prim-pong/play.html','utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
assert.equal(scripts.length,6);
for(const src of scripts){new vm.Script(src);assert(html.includes("'sha256-"+crypto.createHash('sha256').update(src).digest('base64')+"'"));}
const ctx=vm.createContext({});for(const script of scripts.slice(0,2))vm.runInContext(script,ctx);
const {createGame,C}=ctx.PrimPongConcept, game=createGame(()=>.5), s=game.state;
function ball(props){return Object.assign(s.balls[0],props);}
function pickup(kind){s.power.pickup={kind,x:0,z:0,radius:.75,expires:s.elapsed+60};}
game.reset('local');s.phase='play';ball({lastHit:0,x:0,z:0,vx:6,vz:0});pickup('invert');game.step(.01);
assert.equal(s.power.slots[0][0],'invert');assert.equal(s.power.active,null);assert.equal(s.arcade[0].points,0);
assert.equal(game.activate(1,0),false);assert.equal(game.activate(0,0),true);assert.equal(game.activate(0,0),false);
assert.equal(s.power.active.target,1);
const collected=game.drain().filter(x=>x.type==='pickupCollect');assert.equal(collected.length,1);assert.equal(collected[0].abilityId,'phys_grief');
game.pause();game.step(5);assert.equal(s.power.active.remaining,3.4);assert.equal(game.activate(0,1),false);game.pause();
ball({x:C.paddleX-.28-C.ball-.02,z:0,vx:8,vz:0});game.step(.01);
const hit=game.drain().find(x=>x.type==='hit'&&x.main);assert.equal(hit.side,1);assert.equal(hit.arcadePoints,200);assert.equal(hit.effectIds[0],'phys_grief');assert.equal(s.score[1],0);
game.reset('local');s.phase='play';ball({lastHit:1,x:0,z:0,vx:-6,vz:0});
s.power.slots[1][0]='multi';s.power.slots[1][1]='phantom';pickup('invert');game.step(.01);
assert.equal(s.power.pickup.kind,'invert');assert.equal(game.activate(1,0),true);assert.equal(s.balls.filter(b=>b.powerDecoy).length,C.maxDecoys);
assert.equal(game.activate(1,1),false);game.finish();assert.equal(s.power.slots[1][1],null);assert.equal(s.balls.length,1);assert.equal(s.power.active,null);
console.log('Combat: six CSP-verified scripts, inventory, real-return scoring, pause, local P2, decoys, and match cleanup passed.');

game.reset('local');s.phase='play';const shot=s.balls[0];Object.assign(shot,{vx:8,vz:0});const a=s.arcade[0],rhythm={enabled:true,time:1,rate:1,revision:4,bpm:120,offset:0};
const contact=()=>{shot.pendingStrike={side:0,x:0,z:0,time:1,cueTime:1,rate:1,revision:4,expires:10};};
a.spike=60;contact();assert.equal(game.strike(0,rhythm),true);assert.equal(a.spike,84);assert.equal(a.spikes,0);
contact();assert.equal(game.strike(0,rhythm,true),true);assert.equal(a.spike,24);assert.equal(a.spikes,1);assert.equal(game.drain().filter(e=>e.type==='strikeResult'&&e.powered).length,1);
contact();assert.equal(game.strike(0,rhythm,true),false);assert.equal(a.spike,24);
a.spike=60;contact();assert.equal(game.strike(0,{...rhythm,time:1.5},true),false);assert.equal(a.spike,60);
assert(html.includes("e.code==='ShiftLeft'||e.code==='ShiftRight'"));assert(html.includes("id=\"spike-button-1\""));assert(html.includes("id=\"spike-button-2\""));
console.log('Explicit spike: normal strike retains charge, only intentional timed contact spends it, and off-beat/low-charge inputs do not spend.');

function captureAt(side){
 game.reset('local');s.phase='play';const sign=side===0?-1:1;
 ball({lastHit:1-side,x:sign*(C.paddleX-.28-C.ball-.02),z:0,vx:8*sign,vz:0});s.power.slots[side][0]='precision_serve';
 assert.equal(game.activate(side,0),true);assert.equal(s.power.slots[side][0],null);game.step(C.step);
 assert.equal(s.precision.owner,side);assert.equal(s.balls[0].vx,0);assert.equal(s.score[0]+s.score[1],0);assert.equal(s.arcade[side].points,0);
 assert.equal(game.drain().filter(e=>e.type==='precisionCapture').length,1);
}
captureAt(0);const held=s.precision,bx=s.balls[0].x;
assert.equal(game.releasePrecision(1),false);game.step(C.step,{keys:[0,0],targets:[4,null]});assert(s.precision.angle>0);
const guide=game.precisionGuide();assert(guide.length===2||guide.length===3);assert(guide.every(p=>Number.isFinite(p.x)&&Math.abs(p.z)<=C.halfZ-C.ball+1e-8));
game.pause();const remaining=held.remaining;game.step(.25);assert.equal(held.remaining,remaining);assert.equal(s.balls[0].x,bx);
assert.equal(game.releasePrecision(0),false);game.pause();assert.equal(game.releasePrecision(0),true);assert(s.balls[0].vx>0&&s.balls[0].vz>0);
assert.equal(game.releasePrecision(0),false);assert.equal(game.drain().filter(e=>e.type==='precisionRelease').length,1);
captureAt(1);for(let i=0;i<400&&s.precision;i++)game.step(C.step);assert.equal(s.precision,null);assert(s.balls[0].vx<0);
assert.equal(game.drain().find(e=>e.type==='precisionRelease').reason,'timeout');
captureAt(0);game.finish();assert.equal(s.precision,null);game.reset();assert.equal(s.precision,null);
console.log('Precision Serve: captures on real own return, bounds aim guide, rejects wrong/canceled release, pauses, releases on input and timeout, resets on end.');

game.reset('local');s.phase='play';ball({lastHit:0,x:0,z:0,vx:8,vz:0});s.power.slots[0][0]=s.power.slots[0][1]='invert';
assert.equal(game.activate(0,1),true);assert.equal(s.power.slots[0][0],'invert');assert.equal(s.power.slots[0][1],null);
assert.equal(game.drain().find(e=>e.type==='power').slot,1);
console.log('Activation reports the exact slot even with identical abilities.');

game.reset('local',false,'track');s.phase='play';
ball({x:C.halfX+.54,z:0,vx:20,vz:0,lastHit:0});
s.power.slots[0][0]='precision_serve';
assert(game.activate(0,0));
game.step(.01);
assert.equal(s.score[0],1);
assert.equal(s.arcade[0].points,500,'arming without capture earns ordinary point only');
assert.equal(game.drain().some(e=>e.type==='precisionCapture'),false);
console.log('PASS no automatic bonus from armed-but-not-executed Precision Serve');
