'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm'), crypto=require('node:crypto');
const {create,adapt}=require('./subsonic');
const path=process.argv[2];
if(!path)throw new Error('Pass the exact integrated NEXT play.html file as argv[2].');
const html=fs.readFileSync(path,'utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
assert(scripts.length>=2);
for(const script of scripts.slice(0,2))
  assert(html.includes("'sha256-"+crypto.createHash('sha256').update(script).digest('base64')+"'"));
const vmCtx=vm.createContext({});
for(const script of scripts.slice(0,2))vm.runInContext(script, vmCtx);
const {createGame,C}=vmCtx.PrimPongConcept, game=createGame(()=>.5), s=game.state;
const fx=create(), events=[], batches=[];
let id=0, matchId='';
const project=(x,z)=>({x:(x+C.halfX)/(2*C.halfX),y:(z+C.halfZ)/(2*C.halfZ)});
function start(name){
  matchId=name; fx.start(matchId); game.reset('local',false); game.start(); s.phase='play'; drain();
}
function drain({reconcile=true}={}){
  const real=game.drain(), snapshot=JSON.stringify(s.power);
  const accepted=Array.from(real,event=>{
    const options={matchId,eventId:++id,project};
    const e=Object.freeze(JSON.parse(JSON.stringify(event)));
    events.push({e,options,normalized:adapt(e,options)});
    const ok=fx.accept(e,options);
    if(ok)assert.equal(fx.accept(e,options),false,'same event ID must never replay within the window');
    return {e,options,ok};
  });
  if(reconcile && !fx.metrics().ended)fx.reconcile(matchId,s.power);
  const batch=accepted.filter(x=>x.ok).map(({e,options})=>{
    const normalized=adapt(e,options);
    const names=['type','kind','abilityId','side','slot','target','owner','main','grade','powered','intensity'];
    return {...Object.fromEntries(names.filter(k=>Object.hasOwn(e,k)).map(k=>[k,e[k]])),
      point:{x:normalized.x,y:normalized.y}};
  });
  if(batch.length)batches.push({matchId, events:batch, slots:JSON.parse(snapshot).slots});
  assert.equal(JSON.stringify(s.power),snapshot,'FX must not edit production game state');
  return accepted;
}
function ball(props){return Object.assign(s.balls[0],props);}
function spawn(kind,side){
  ball({lastHit:side,x:0,z:0,vx:side?-8:8,vz:0});
  assert.equal(game.spawnPickup(kind),true);
  const e=drain().find(x=>x.e.type==='pickupSpawn');assert(e.ok);
  return s.power.pickup;
}
function pickup(kind,side){
  const q=spawn(kind,side);
  ball({x:q.x,z:q.z});
  game.step(.01);
  const e=drain().find(x=>x.e.type==='pickupCollect');assert(e.ok);
  assert.equal(e.e.side,side);
  return e;
}
start('match-A');
pickup('invert',1);
pickup('invert',1);
assert.deepEqual(fx.metrics().slots[1],['phys_grief','phys_grief']);
assert.equal(game.activate(1,1),true);
const power=drain({reconcile:false}).find(x=>x.e.type==='power');assert(power.ok);
assert.equal(power.e.owner,1);assert.equal(power.e.target,0);
assert.deepEqual(fx.metrics().activeTargets,[null,0]);
assert.deepEqual(fx.metrics().slots[1],power.e.slot===undefined?
  ['phys_grief','phys_grief']:['phys_grief',null],
  'without exact authoritative slot a legacy duplicate must not be guessed');
assert(fx.reconcile(matchId,s.power));assert.deepEqual(fx.metrics().slots[1],['phys_grief',null]);
for(let i=0;i<20;i++)fx.tick(.1);
assert.deepEqual(fx.metrics().active,[null,null],'decorative TTL cannot outlast visual budget');
s.power.active.remaining=.001;game.step(.01);
assert(drain().some(x=>x.e.type==='powerEnd'&&x.ok));
assert.deepEqual(fx.metrics().slots[1],['phys_grief',null],'expiry must not consume another stored copy');

spawn('particle',0);assert.equal(fx.metrics().pickup,'particle');
s.power.pickup.expires=s.elapsed-.1;game.step(.01);
assert(drain().some(x=>x.e.type==='pickupExpire'&&x.ok));assert.equal(fx.metrics().pickup,null);
spawn('phantom',0);ball({x:C.halfX+.62,z:1,vx:6,vz:0});game.step(.01);
const point=drain({reconcile:false});
assert(point.some(x=>x.e.type==='point'&&x.ok));assert(point.some(x=>x.e.type==='serve'&&x.ok));
const normalized=events.find(({e})=>e.type==='point').normalized;
assert.equal(normalized.side,0);assert(normalized.x>.96&&normalized.y>.5);
assert.equal(fx.metrics().pickup,null,'serve clears world pickup without a pickupExpire event');
assert.deepEqual(fx.metrics().slots[1],['phys_grief',null],'serve retains stored pickups');

s.phase='play';pickup('multi',0);
assert.equal(game.activate(0,0),true);drain();
const d=s.balls.find(b=>b.powerDecoy);
Object.assign(d,{x:0,z:C.halfZ-C.ball-.01,vx:6,vz:9});
game.step(.01);
assert(drain().some(x=>x.e.type==='wall'&&x.e.main===false&&!x.ok),'decoy walls must not draw real prim impact FX');
game.pause();fx.pause();
assert.equal(game.finish('track'),true);
assert(drain().some(x=>x.e.type==='over'&&x.ok),'track finish while paused must tear down');
assert.equal(fx.metrics().ended,true);
assert.equal(fx.metrics().particleCount+fx.metrics().transfers+fx.metrics().tags+fx.metrics().dedupe,0);

start('match-B');
for(const {e,options} of events.filter(x=>x.options.matchId==='match-A'))assert.equal(fx.accept(e,options),false);
assert.deepEqual(fx.metrics().slots,[[null,null],[null,null]]);
assert.equal(fx.reconcile('match-A',{slots:[['invert',null],[null,null]]}),false);
const fresh=pickup('phantom',0);assert.equal(fresh.e.side,0);
assert.deepEqual(fx.metrics().slots,[['phantom',null],[null,null]]);
assert.equal(fx.metrics().activeTargets[0],null);

const contact=s.balls[0], rhythm={enabled:true,time:1,rate:1,revision:4,bpm:120,offset:0};
s.arcade[0].spike=60;
contact.pendingStrike={side:0,x:0,z:0,time:1,cueTime:1,rate:1,revision:4,expires:10};
assert.equal(game.strike(0,rhythm,true),true);assert(drain().some(x=>x.e.type==='strikeResult'&&x.e.powered&&x.ok));
assert.deepEqual(fx.metrics().lastLabel,{text:'SPIKE',side:0});
const digest=crypto.createHash('sha256').update(html).digest('hex');
if(process.env.EXPORT_TRACE){
  const trace={sourceSha256:digest,batches};
  fs.writeFileSync(process.env.EXPORT_TRACE,
    '/* Generated by next-replay.test.cjs from real standalone simulation drain output. */\n'+
    'globalThis.PrimSubsonicTrace = '+JSON.stringify(trace,null,2)+';\n');
}
console.log('NEXT play.html sha256:',digest);
console.log('Production drain passed: duplicate slots, owner/target, ordinary expiry, point/serve cleanup, decoy filtering, paused track end, stale replay, fresh match and explicit spike.');
