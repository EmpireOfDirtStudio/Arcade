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
