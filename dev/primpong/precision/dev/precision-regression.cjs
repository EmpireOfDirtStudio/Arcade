'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'games/prim-pong/index.html','utf8'),window={},env=vm.createContext({window,URL,atob,Blob});
for(const id of ['harmonic-rules','rules','catalog-rules'])vm.runInContext(html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1],env);
const {C,createGame}=window.PrimPongConcept,P=window.PrimPrecision,H=window.PrimHarmonic;
assert.equal(C.ball,.33);assert.equal(C.paddleHalf,1.18);assert(window.PrimPower.kinds.includes('precision'));
for(const side of [0,1])for(let z=-5.5;z<=5.5;z+=.5)for(let angle=-P.MAX_AIM;angle<=P.MAX_AIM;angle+=.04){
 const hold=P.catchPrim(C,side,z);hold.angle=angle;const {points,bounce,edge}=P.guide(C,hold),d=P.direction(side,angle),a=points[0],b=points[1],L=C.halfZ-C.ball;
 assert(points.length===(bounce?3:2));assert(points.every(p=>Number.isFinite(p.x)&&Math.abs(p.z)<=L+1e-8));
 assert(Math.abs((b.z-a.z)/(b.x-a.x)-d.vz/d.vx)<1e-7||Math.abs(b.x-a.x)<1e-8);
 if(bounce){assert(Math.abs(Math.abs(b.z)-L)<1e-8);const c=points[2];assert(Math.abs((c.z-b.z)/(c.x-b.x)+d.vz/d.vx)<1e-7||Math.abs(c.x-b.x)<1e-8);}
 if(edge)assert(Math.abs(points.at(-1).x-P.face(C,1-side))<1e-7);
}
console.log('PASS first-reflection geometry across both players and full aim range; no second-bounce preview, finite legal endpoints.');
const game=createGame(()=>.5),s=game.state,step=(targets=[null,null],keys=[0,0],rhythm)=>game.step(C.step,{targets,keys,rhythm});
function start(mode='local'){game.reset(mode,false,'track');game.start();s.phase='play';game.drain();}
function incoming(side,z=0,main=true){const b=main?s.balls[0]:{...s.balls[0],main:false};const dir=side?1:-1;Object.assign(b,{x:P.face(C,side)-dir*.09,z,vx:dir*20,vz:0,main});return b;}
function acquire(side){const b=s.balls[0],dir=side?-1:1;Object.assign(b,{x:-dir*.2,z:0,vx:dir*20,vz:0,lastHit:side});s.power.pickup={kind:'precision',x:0,z:0,radius:.75,spawned:s.elapsed,expires:s.elapsed+6};step();assert.equal(s.power.active?.kind,'precision');assert.equal(s.power.active.owner,side);assert.equal(s.power.active.target,side);assert.equal(s.arcade[side].points,200);game.drain();}
for(const side of [0,1]){
 start();acquire(side);const opponent=1-side;
 incoming(opponent);step([0,0]);assert.equal(s.precision,null,'opponent cannot steal catch');game.drain();
 incoming(side);step([0,0]);assert.equal(s.precision.owner,side);const b=s.balls[0],old={x:b.x,z:b.z},score=s.arcade[side].points;
 assert.equal(score,300);assert.equal(b.vx,0);assert.equal(game.trigger('grief',true),false);assert.equal(game.releasePrecision(opponent,null),false);
 assert(game.aimPrecision(side,C.halfZ*.8));const aim=s.precision.angle,path=P.guide(C,s.precision);
 assert(path.bounce);for(let i=0;i<10;i++)step();assert.equal(b.x,old.x);assert.equal(b.z,old.z);assert.equal(s.arcade[side].points,score);
 const left=s.precision.remaining;game.pause();for(let i=0;i<90;i++)step();assert.equal(s.precision.remaining,left);assert.equal(game.releasePrecision(side,null),false);game.pause();
 assert(game.releasePrecision(side,null));assert.equal(s.precision,null);assert.equal(s.power.active,null);assert.equal(s.arcade[side].points,score);
 assert(Math.abs(Math.atan2(b.vz,Math.abs(b.vx))-aim)<1e-8);assert.equal(game.releasePrecision(side,null),false);
 const e=game.drain();assert.equal(e.filter(q=>q.type==='precisionCatch').length,1);assert.equal(e.filter(q=>q.type==='precisionRelease').length,1);
 let closest=Infinity;for(let i=0;i<300;i++){step([0,0]);const wall=game.drain().find(q=>q.type==='wall'&&q.main);if(wall){closest=Math.abs(wall.x-path.points[1].x);break;}}
 assert(closest<C.startSpeed*1.15*C.step+.001,'actual bounce matches guide');
}
start();acquire(0);incoming(0,C.paddleHalf+C.ball*.7+.15);step([0,0]);assert.equal(s.precision,null);assert.equal(s.power.active.kind,'precision');incoming(0);step([0,0]);assert(s.precision);for(let i=0;i<Math.ceil(P.HOLD/C.step)+2&&s.precision;i++)step();assert.equal(s.precision,null);
start('bot');acquire(1);incoming(1);s.paddles[1].z=0;step([0,null]);assert.equal(s.precision.owner,1);for(let i=0;i<150&&s.precision;i++)step();assert.equal(s.precision,null);
start();acquire(0);incoming(0);step([0,0]);assert(s.precision);game.finish('track');assert.equal(s.precision,null);assert.equal(s.phase,'over');game.reset();assert.equal(s.precision,null);
assert.equal(window.PrimRecords.KEY,'elsweyr.primpong.precision.top5.v1');
console.log('PASS collection ownership, physical catch only, no duplicate score, stationary hold, pause, timeout, aim/release, bot, finish/reset, and isolated records.');
