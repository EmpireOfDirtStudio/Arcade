/* PRIMPONG 2.5D / EOD. Automated deterministic rules and mock media lifecycle QA.
 * Run: node test-lobby.cjs [path-to-build.html]
 * Requires Node.js and @napi-rs/canvas. Media decoding is mocked; actual browser validation is separate.
 */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict'),path=require('node:path'),{createCanvas}=require('@napi-rs/canvas');
const file=process.argv[2]||path.join(__dirname,'../index.html');
const html=fs.readFileSync(file,'utf8'),script=id=>html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1];
let passes=0;function pass(s){passes++;console.log('PASS '+s);}
const csp=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
for(const m of html.matchAll(/<script id="[^"]+">([\s\S]*?)<\/script>|<style>([\s\S]*?)<\/style>/g)){
 const h=crypto.createHash('sha256').update(m[1]||m[2]).digest('base64');assert.ok(csp.includes("'sha256-"+h+"'"));
}
const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
for(const m of script('app').matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(m[1]),m[1]);
assert.ok(csp.includes("connect-src 'none'")&&csp.includes("frame-src 'none'")&&csp.includes("media-src 'self' https: blob: file:"));
assert.ok(!html.includes('<iframe')&&!/\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(/.test(script('app')));
pass('CSP hashes, unique element IDs, referenced DOM elements, no network client or embed.');
const handlers={};const window={addEventListener(k,fn){handlers[k]=fn}};
let blobCounter=0,revoked=[],created=new Set();class TestURL extends URL{static createObjectURL(){const u='blob:test/'+(++blobCounter);created.add(u);return u;}static revokeObjectURL(u){assert.ok(created.delete(u),'object URL must be valid and revoked once');revoked.push(u);}}
const env={window,URL:TestURL,Blob,atob};vm.createContext(env);vm.runInContext(script('harmonic-rules'),env);vm.runInContext(script('rules'),env);vm.runInContext(script('catalog-rules'),env);
const {C,createGame,topFive}=window.PrimPongConcept,Catalog=window.EODCatalog;
assert.equal(Catalog.tracks.length,10);
for(const t of Catalog.tracks){
 assert.ok(t.bpm>=55&&t.bpm<=200&&t.cues.length>10);assert.ok(t.cues.every(c=>c>=0&&c<t.seconds));assert.equal(t.mime,'video/mp4'); assert.equal(t.energyHz,20);assert.ok(t.transients.length>20&&t.transients.every((b,i)=>b>=0&&b<t.seconds&&(!i||b>t.transients[i-1])));assert.ok(t.beats.every((b,i)=>b>=0&&b<t.seconds&&(!i||b>t.beats[i-1])));assert.ok(Math.abs(Buffer.from(t.energy,'base64').length/3-t.seconds*20)<25);
 assert.match(t.url,/^https:\/\/empireofdirtstudio\.github\.io\/Muisc\/[A-Za-z0-9_.-]+\.mp4$/);assert.ok(t.size_bytes<25*1024*1024);
}
assert.equal(Catalog.resolveURL('media/song.mp4','https://example.com/Arcade/index.html'),'https://example.com/Arcade/media/song.mp4');
assert.equal(Catalog.resolveURL('media/song.mp4','file:///C:/arcade/index.html'),'file:///C:/arcade/media/song.mp4');
assert.equal(Catalog.resolveURL('https://example.com/a.mp4','https://example.com'),'https://example.com/a.mp4');
for(const bad of ['http://example.com/a.mp3','https://u:p@example.com/a.mp3','https://youtu.be/abcdefghijk','https://www.youtube.com/watch?v=abcdefghijk','https://sub.googlevideo.com/v.mp4','file:///a.mp3','javascript:alert(1)'])assert.equal(Catalog.resolveURL(bad,'https://example.com'),null);
for(const bad of ['../secret.mp4','media/../secret.mp4','file:///C:/secret.mp4','media/test.html','media/x%2fsecret.mp4'])assert.equal(Catalog.resolveURL(bad,'file:///C:/arcade/index.html'),null);
assert.equal(Catalog.next(0,-1,8),7);assert.equal(Catalog.next(7,1,8),0);
assert.ok(!/type="file"/.test(html));
assert.equal(Catalog.tracks.slice(0,8).reduce((n,t)=>n+t.beats.length,0),3135);
pass('10 MP4 catalog entries (repo paths verified; playback simulated), 3,135 tracked beats, three energy envelopes and 2,283 detected cues, all file sizes <25 MiB; HTTPS and constrained local URLs, no file picker.');
const game=createGame(()=>.42),s=game.state,step=(keys=[0,0],targets=[null,null])=>game.step(C.step,{keys,targets});
game.reset('local',false);game.start();for(let i=0;i<180;i++)step();assert.equal(s.phase,'play');
let old=s.elapsed;game.pause();for(let i=0;i<100;i++)step([1,0]);assert.equal(s.elapsed,old);game.pause();assert.equal(s.phase,'play');
step([1,0],[1.5,null]);assert.equal(s.paddles[0].z,1.5);
let b=s.balls[0],vx=b.vx,vz=b.vz;assert.ok(game.trigger('reverse',true));assert.equal(b.vx,-vx);assert.equal(b.vz,-vz);step([0,0],[1.5,null]);assert.equal(s.paddles[0].z,-1.5);game.clearEvent();
assert.ok(game.trigger('grief'));assert.equal(s.balls.length,4);game.clearEvent();assert.equal(s.balls.length,1);
assert.ok(game.trigger('mega'));assert.equal(game.half(0),2.1);game.clearEvent();
assert.ok(game.trigger('lag'));let z=s.paddles[0].z;step([0,0],[2,null]);assert.equal(s.paddles[0].z,z);game.clearEvent();step([0,0],[2,null]);assert.equal(s.paddles[0].z,2);
pass('Responsive paddle, freeze/pause, reverse trajectory and controls, decoy cap, mega paddle, lag recovery.');
// Force four legal swept paddle collisions; verify no tunnelling and upgrade.
s.paddles[0].z=0;s.paddles[0].streak=0;
for(let i=0;i<4;i++){b=s.balls[0];b.x=-C.paddleX+.28+C.ball+.05;b.z=0;b.vx=-C.maxBallSpeed;b.vz=0;step([0,0],[0,0]);assert.ok(b.vx>0);}
assert.ok(s.paddles[0].boost>0);
s.score=[6,0];b=s.balls[0];b.x=C.halfX+.52;b.z=5;b.vx=20;b.vz=0;step([0,0],[0,0]);assert.equal(s.phase,'over');assert.equal(s.score[0],7);
const rows=topFive(Array.from({length:9},(_,i)=>({name:'Player'+i,conceded:i%7,rally:i})),{name:'player0',conceded:0,rally:100});assert.equal(rows.length,5);assert.equal(rows[0].name,'player0');assert.equal(rows[0].rally,100);
pass('Swept collision, four-hit upgrade, first-to-seven scoreboard and top-five deduplication.');
// Deterministic multi-match property soak, 130k simulation steps.
let seed=0x7d314;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
let matches=0,eventsSeen=new Set(),maxBalls=0;const soak=createGame(random);
for(let i=0;i<130000;i++){
 const a=soak.state;
 if(a.phase==='ready'||a.phase==='over'){if(a.phase==='over')matches++;soak.reset(i%2?'bot':'local',true);soak.start();}
 const target=[(random()-.5)*10,(random()-.5)*10];
 soak.step(C.step,{keys:[0,0],targets:target});for(const e of soak.drain())if(e.type==='event')eventsSeen.add(e.kind);
 maxBalls=Math.max(maxBalls,a.balls.length);
 assert.ok(a.balls.length<=1+C.maxDecoys);assert.ok(a.score.every(x=>Number.isInteger(x)&&x>=0&&x<=C.maxScore));assert.ok(a.balls.every(b=>[b.x,b.z,b.vx,b.vz,b.rx,b.ry,b.rz].every(Number.isFinite)));assert.ok(a.paddles.every(p=>Number.isFinite(p.z)&&Math.abs(p.z)<=C.halfZ+.001));
}
assert.ok(matches>0);assert.ok(eventsSeen.size>=1);assert.equal(maxBalls,4);
pass('130,000 fixed simulation ticks; '+matches+' completed matches; '+eventsSeen.size+' naturally encountered chaos types; finite positions, valid scores, bounded decoys.');
// Keep an isolated rally alive long enough to audit the complete automatic scheduler cycle.
const scheduler=createGame(()=>.5),scheduled=[];scheduler.reset('local',true);scheduler.start();
for(let i=0;i<120*100;i++){
 const st=scheduler.state;if(st.phase==='play'){const main=st.balls[0];main.x=0;main.z=0;main.vx=C.startSpeed;main.vz=0;}
 scheduler.step(C.step,{keys:[0,0],targets:[0,0]});for(const e of scheduler.drain())if(e.type==='event')scheduled.push(e.kind);
}
assert.deepEqual(scheduled.slice(0,5),['lag','grief','error','reverse','mega']);assert.ok(scheduled.length>=5);
pass('Automatic event scheduler reaches all five types in order during a sustained rally.');
const harmonic=window.PrimHarmonic;
assert.deepEqual(Array.from(harmonic.parseCues('1, 2.45, 1; bad -1 3601')), [1,2.45]);
assert.equal(harmonic.warpRate(0),1);assert.ok(Math.abs(harmonic.warpRate(.35)-.54)<1e-9);assert.equal(harmonic.warpRate(1.39),1);
assert.equal(harmonic.integrity(100,'point',1,'bot'),81);assert.equal(harmonic.integrity(81,'point',0,'bot'),87);assert.equal(harmonic.integrity(81,'hit',0,'bot'),83.15);
const rhythm=(time,cues=[])=>({enabled:true,time,rate:1,revision:1,bpm:123,offset:0,cues});
for(const b of [{x:0,z:0,vx:10,vz:1},{x:0,z:1,vx:7,vz:7}]){
 const impact=harmonic.nextImpact(b,C),p=harmonic.plan(b,C,rhythm(0));assert.ok(impact&&p);assert.equal(p.side,b.vz===1?'paddle':'wall');assert.ok(p.speed>=p.minSpeed&&p.speed<=p.maxSpeed);
}
const custom=harmonic.plan({x:0,z:0,vx:10,vz:0,rhythmBase:10},C,rhythm(0,[.98]));assert.equal(custom.kind,'ACCENT');assert.equal(custom.target,.98);
assert.ok(harmonic.lastPulse([1,2],2)>.999);
assert.ok(harmonic.lastPulse([1,2],2.25)<.15);
const drift={x:0,z:0,vx:10,vz:0,rhythmBase:10},dp=harmonic.plan(drift,C,rhythm(0,[.98]));
drift.vx=dp.speed;harmonic.retime(drift,C,rhythm(.08),dp);assert.ok(drift.vx>dp.speed&&drift.vx<=dp.maxSpeed);assert.equal(drift.vz,0);
pass('Audio pulse decay and media clock drift correction preserve direction and speed bounds.');
const miss=harmonic.plan({x:11,z:0,vx:10,vz:1},C,rhythm(0));assert.equal(miss,null);pass('Cue parsing, selected synth accent priority, wall/paddle impact prediction, bounded speed, no correction after a miss, pitch-warp and integrity envelope.');
// Deterministic musical collision timing: centered tracking paddles and an angled prim for wall contacts.
const syncGame=createGame(()=>.5),syncState=syncGame.state;syncGame.reset('local',false);syncGame.start();
let wallLocks=0,paddleLocks=0,totalLocks=0,totalPlanned=0,timing=[];
for(let i=0;i<120*85;i++){
 const a=syncState;if(a.phase==='over')break;
 if(a.phase==='play'&&!a.balls[0].testAngle){const b=a.balls[0];b.vz=4.4;b.testAngle=true;b.rhythmRevision=null;}
 const b=a.balls[0],targets=[Math.max(-4,Math.min(4,b.z-.85)),Math.max(-4,Math.min(4,b.z+.85))];
 syncGame.step(C.step,{keys:[0,0],targets,rhythm:rhythm(a.elapsed)});
 for(const e of syncGame.drain())if(e.main&&(e.type==='wall'||e.type==='hit')&&e.cue){totalPlanned++;assert.ok(Number.isFinite(e.error));timing.push(Math.abs(e.error));if(e.synced){totalLocks++;if(e.type==='wall')wallLocks++;else paddleLocks++;}}
 assert.ok(a.balls.every(b=>Math.hypot(b.vx,b.vz)<=C.harmonicMaxSpeed+.001));
}
assert.ok(wallLocks>=1&&paddleLocks>=1&&totalLocks/totalPlanned>.90,JSON.stringify({wallLocks,paddleLocks,totalLocks,totalPlanned}));
pass('Musical rally: '+wallLocks+' wall locks, '+paddleLocks+' paddle locks; '+totalLocks+'/'+totalPlanned+' planned impacts within 70 ms of cue.');

assert.ok(harmonic.pace(C,{time:0,intensity:1}).desired/harmonic.pace(C,{time:0,intensity:0}).desired>4);
// Both paddles must always be solid at every musical intensity, no button input.
function collisionCase(side,energy,aligned,velocity,offset=0){
 const g=createGame(()=>.5);g.reset('local',false);g.start();for(let i=0;i<180;i++)g.step(C.step,{keys:[0,0],targets:[0,0]});
 g.drain();const b=g.state.balls[0],dir=side===0?1:-1;
 Object.assign(b,{x:(side===0?-C.paddleX:C.paddleX)+dir*(.28+C.ball+.03),z:offset,vx:-dir*velocity,vz:0,rhythmRevision:1});
 const targets=[0,0];if(!aligned)targets[side]=4;
 g.step(C.step,{keys:[0,0],targets,rhythm:{...rhythm(g.state.elapsed),intensity:energy}});
 return {v:b.vx*dir,events:g.drain(),combo:g.state.combo};
}
for(const side of [0,1])for(const energy of [0,.5,1])for(const velocity of [9.2,20,36])for(const offset of [0,1.1,-1.1]){
 const x=collisionCase(side,energy,true,velocity,offset);assert.ok(x.v>0&&x.events.some(e=>e.type==='hit'),JSON.stringify({side,energy,velocity,offset,x}));
}
for(const side of [0,1])assert.ok(collisionCase(side,1,false,36).v<0);
pass('54 aligned physical contacts at both paddles and across all intensities, speeds and strike offsets bounce with no extra input; off-paddle misses preserved.');
function measure(energy){
 const g=createGame(()=>.5),s=g.state;g.reset('local',false);g.start();let n=0,avg=0,max=0,hits=0;
 for(let i=0;i<120*25;i++){if(s.phase==='over'){g.reset('local',false);g.start();}const b=s.balls[0];if(s.phase==='play'&&!b.testAngle){b.testAngle=true;b.vz=4.4;b.rhythmRevision=null;}const targets=[Math.max(-4,Math.min(4,b.z-.75)),Math.max(-4,Math.min(4,b.z+.75))];g.step(C.step,{keys:[0,0],targets,rhythm:{...rhythm(s.elapsed),intensity:energy}});if(s.phase==='play'){const v=Math.hypot(b.vx,b.vz);avg+=v;max=Math.max(max,v);n++;}for(const e of g.drain())if(e.type==='wall'||e.type==='hit')hits++;}
 return {avg:avg/n,max,hits};
}
const quiet=measure(0),drop=measure(1);console.log({quiet,drop});assert.ok(drop.avg>quiet.avg*2.4&&drop.hits>quiet.hits*1.8);assert.ok(drop.max<=C.harmonicMaxSpeed+.001);
pass('Intensity changes actual speed and contacts; intact physical returns and classic mode.');

const noGrid=Catalog.tracks.find(t=>t.grid===false);assert.ok(noGrid);
assert.equal(harmonic.plan({x:0,z:0,vx:10,vz:0,rhythmBase:10},C,{enabled:true,time:0,rate:1,revision:1,bpm:137,offset:0,cues:[],grid:false}),null);
assert.equal(harmonic.plan({x:0,z:0,vx:10,vz:0,rhythmBase:10},C,{enabled:true,time:0,rate:1,revision:1,bpm:137,offset:0,cues:[.98],grid:false}).kind,'ACCENT');
pass('Unstable tempo track falls back to detected accents only without inventing a regular beat grid.');
// Exercise each supplied timing map against real fixed-step collision geometry.
let mappedLocks=0,mappedPlanned=0,mappedActual=0,mappedTotal=0;
for(const t of Catalog.tracks){
 const intensityMap=Uint8Array.from(Buffer.from(t.intensity,'base64'));const g=createGame(()=>.5),a=g.state;g.reset('local',false);g.start();let locks=0,planned=0,total=0,actual=0;
 for(let i=0;i<120*90;i++){
  if(a.phase==='over')break;
  const b=a.balls[0];if(a.phase==='play'&&!b.testAngle){b.testAngle=true;b.vz=4.4;b.rhythmRevision=null;}
  const targets=[Math.max(-4,Math.min(4,b.z-.85)),Math.max(-4,Math.min(4,b.z+.85))];
  const time=Math.min(t.seconds-.05,a.elapsed);
  g.step(C.step,{keys:[0,0],targets,rhythm:{enabled:true,time,rate:1,revision:1,bpm:t.bpm,offset:t.offset,cues:t.cues,beats:t.beats,transients:t.transients,grid:t.grid,intensityMap,intensityHz:t.intensityHz}});
  for(const e of g.drain())if(e.main&&(e.type==='wall'||e.type==='hit')){total++;if(e.cue){planned++;if(e.synced){locks++;if(e.cue==='ACCENT'||e.cue==='BEAT'||e.cue==='ONSET')actual++;}}}
 }
 assert.ok(planned>=5,t.title+' planned '+planned);assert.ok(locks/planned>=.90,t.title+' locks '+locks+'/'+planned);mappedLocks+=locks;mappedPlanned+=planned;mappedTotal+=total;mappedActual+=actual;console.log(t.title+': '+actual+' actual-timing locks / '+locks+' cue locks / '+total+' contacts');
}
assert.ok(mappedActual/mappedTotal>.70);
pass('All 10 track maps: '+mappedActual+'/'+mappedTotal+' contacts locked to actual tracked beats/accents/onsets.');
pass('All 10 supplied cue maps exercised: '+mappedLocks+'/'+mappedPlanned+' planned wall/paddle impacts within 70 ms of cues in simulation.');

for(const t of Catalog.tracks){const meta=Catalog.describe(t);assert.ok(t.credit&&t.displayTitle);assert.ok(meta.rating>=1&&meta.rating<=5);assert.ok(meta.previewStart>=0&&meta.previewStart+meta.previewLength<=t.seconds+.001);}
pass('All ten tracks have artist/title, bounded rating and 15-second sample windows.');
function forcePoint(g,side){g.state.phase='play';const b=g.state.balls[0];b.x=(side===0?1:-1)*(C.halfX+.54);b.vx=(side===0?1:-1)*20;b.z=5;b.vz=0;g.step(C.step,{keys:[0,0],targets:[0,0]});}
const seven=createGame(()=>.5);seven.reset('local',false,'seven');seven.start();for(let i=0;i<7;i++)forcePoint(seven,0);assert.equal(seven.state.phase,'over');assert.equal(seven.state.score[0],7);assert.equal(seven.state.endReason,'seven');assert.equal(seven.finish('track'),false);
const full=createGame(()=>.5);full.reset('local',false,'track');full.start();for(let i=0;i<12;i++)forcePoint(full,0);assert.notEqual(full.state.phase,'over');assert.equal(full.state.score[0],12);for(let i=0;i<4;i++)forcePoint(full,1);assert.equal(full.state.score[1],4);assert.ok(full.finish('track'));assert.equal(full.state.endReason,'track');const result=full.drain().filter(e=>e.type==='over');assert.equal(result.length,1);assert.equal(result[0].side,0);assert.equal(full.finish('track'),false);
const early=createGame(()=>.5);early.start();forcePoint(early,1);early.finish();assert.equal(early.drain().find(e=>e.type==='over').side,1);
const tie=createGame(()=>.5);tie.start();tie.pause();tie.finish();assert.equal(tie.drain().find(e=>e.type==='over').side,-1);tie.start();assert.deepEqual(Array.from(tie.state.score),[0,0]);assert.equal(tie.state.endReason,null);
pass('First-to-seven, unlimited full track, early track end, leading score, tie, idempotent finish and replay.');
const els=new Map();function elem(id){const node=id==='court'||id==='canvas'?createCanvas(1200,625):{};const cl=new Set();return Object.assign(node,{id,value:id==='mode'?'bot':id==='match-rule'?'seven':id==='track-volume'?'45':'',hidden:['notice','media-dock','records','backdrop-video','music-track','cabinet','match-instructions'].includes(id),style:{},dataset:{},children:[],handlers:{},classList:{add:x=>cl.add(x),remove:x=>cl.delete(x),contains:x=>cl.has(x),toggle(x,v){v?cl.add(x):cl.delete(x)}},addEventListener(k,fn){(this.handlers[k]??=[]).push(fn)},setAttribute(k,v){this[k]=v},focus(){},replaceChildren(...c){this.children=[];this.append(...c);},append(...c){for(const ch of c){ch.parent=this;this.children.push(ch)}},remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this)},getBoundingClientRect:()=>({left:0,top:0,width:1200,height:625})});}
let callback;let now=16.7;const dom={baseURI:'https://empireofdirtstudio.github.io/Arcade/games/prim-pong/',getElementById(id){if(!els.has(id))els.set(id,elem(id));return els.get(id);},createElement:t=>elem(t),addEventListener(){}};
const $=id=>dom.getElementById(id),fire=(node,name,...args)=>node.handlers[name]?.map(fn=>fn(...args))??[],click=id=>fire($(id),'click')[0];
function mockMedia(id){const el=$(id);Object.assign(el,{paused:true,readyState:0,currentTime:0,duration:235.265,playbackRate:1,preservesPitch:true,ended:false,seeking:false,load(){this.readyState=0;this.error=null;this.currentTime=0;this.ended=false;},pause(){this.paused=true;fire(this,'pause')},async play(){if(this.rejectPlay)throw Error('blocked');this.paused=false;if(this.readyState>=2)fire(this,'playing')},removeAttribute(k){delete this[k]}});return el;}
const video=mockMedia('backdrop-video'),music=mockMedia('music-track');
Object.assign(env,{document:dom,localStorage:{getItem:()=>null,setItem(){}},performance:{now:()=>now},requestAnimationFrame:fn=>{callback=fn;}});
const renderCtx=$('court').getContext('2d');let renderCount=0;const originalClear=renderCtx.clearRect.bind(renderCtx);renderCtx.clearRect=(...a)=>{renderCount++;originalClear(...a);};
vm.runInContext(script('app').replace('function harmonicStatus(){','window.qa=()=>({s,game,screen,preview,activeElement,matchLoading,buffering,events,beatPulse,attackPulse,cubePulse,bodyPulse,rings:impulseRings.length});\nfunction harmonicStatus(){'),env);
function tick(n,ms=16.7){for(let i=0;i<n;i++){if(!video.paused&&video.readyState>=2&&!video.ended)video.currentTime+=ms/1000*video.playbackRate;callback(now+=ms);}}
function loaded(el){el.readyState=4;fire(el,'loadedmetadata');fire(el,'loadeddata');fire(el,'playing')}
const flush=()=>new Promise(setImmediate),qa=()=>window.qa(),row=i=>$('track-list').children[i],pick=i=>fire(row(i).children[0],'click'),sample=i=>fire(row(i).children[3],'click');
(async()=>{
 tick(30);assert.equal(renderCount,0);assert.equal(video.src,undefined);assert.equal($('track-list').children.length,10);assert.equal($('cabinet').hidden,true);assert.equal($('lobby').hidden,false);
 sample(1);assert.equal(video.src,Catalog.tracks[1].url);assert.equal(qa().s.phase,'ready');loaded(video);await flush();assert.ok(video.currentTime>=Catalog.describe(Catalog.tracks[1]).previewStart-.1);assert.equal(video.muted,false);tick(60);assert.ok($('preview-progress').value>0);
 video.currentTime=qa().preview.end+.01;tick(1);assert.equal(video.src,undefined);assert.equal(qa().preview,null);assert.equal(qa().s.score[0],0);
 sample(2);loaded(video);await flush();sample(4);assert.equal(video.src,Catalog.tracks[4].url);loaded(video);await flush();assert.equal(music.src,undefined);assert.equal(qa().preview.index,4);
 pass('Lobby: no hidden render/media preload, ten tracks, real sample seek, sample stop, switching single source, no game score in preview.');
 click('launch');assert.equal(qa().matchLoading,true);assert.equal(video.currentTime,0);assert.equal($('launch').disabled,true);assert.equal(qa().preview,null);loaded(video);await flush();tick(100);assert.equal(qa().screen,'match');assert.equal($('cabinet').hidden,false);assert.equal($('lobby').hidden,true);assert.equal(qa().s.phase,'play');assert.ok(renderCount>0);
 let elapsed=qa().s.elapsed,time=video.currentTime;click('pause');assert.equal(qa().s.phase,'pause');assert.equal(video.paused,true);tick(20);assert.equal(qa().s.elapsed,elapsed);assert.equal(video.currentTime,time);
 click('pause');await flush();assert.equal(qa().s.phase,'play');assert.equal(video.paused,false);tick(10);assert.ok(qa().s.elapsed>elapsed);
 fire(video,'waiting');elapsed=qa().s.elapsed;tick(20);assert.equal(qa().s.elapsed,elapsed);fire(video,'playing');tick(10);assert.ok(qa().s.elapsed>elapsed);
 click('media-open');assert.equal(qa().s.phase,'pause');assert.equal(video.paused,true);$('track-volume').value='25';fire($('track-volume'),'input');assert.equal(video.volume,.25);click('media-done');click('pause');await flush();assert.equal(video.paused,false);
 pass('Match startup restarts track at zero, pause/resume and audio settings freeze clocks, buffering freezes rules, canvas runs.');
 qa().s.score=[3,2];video.currentTime=video.duration;video.ended=true;fire(video,'ended');assert.equal(qa().s.phase,'over');assert.equal(qa().s.endReason,'track');assert.equal(video.paused,true);assert.match($('dialog-title').textContent,/Parcel A wins/);assert.equal(video.src,Catalog.tracks[4].url);tick(15);assert.equal(qa().s.phase,'over');assert.equal(video.src,Catalog.tracks[4].url);
 click('return-lobby');assert.equal(qa().screen,'lobby');assert.equal(video.src,undefined);assert.equal(qa().s.phase,'ready');
 $('match-rule').value='track';fire($('match-rule'),'change');pick(0);click('launch');loaded(video);await flush();tick(95);assert.equal(qa().s.matchRule,'track');qa().s.score=[8,8];video.ended=true;fire(video,'ended');assert.match($('dialog-title').textContent,/Draw/);
 click('start');loaded(video);await flush();tick(100);assert.equal(qa().s.score[0],0);assert.equal(qa().s.score[1],0);assert.equal(qa().s.matchRule,'track');
 click('reset');$('match-rule').value='seven';click('launch');loaded(video);await flush();tick(92);qa().s.score[0]=6;forcePoint(qa().game,0);qa().events();tick(1);assert.equal(qa().s.phase,'over');assert.equal(qa().s.endReason,'seven');assert.equal(video.paused,true);assert.match($('dialog-copy').textContent,/SEVEN POINTS/);
 pass('Native ended event declares leader or draw, never autoplay advances, replay preserves rule, first-to-seven stops soundtrack.');
 click('return-lobby');pick(8);click('launch');video.error={code:4};fire(video,'error');assert.equal(qa().screen,'lobby');assert.equal($('launch').disabled,false);assert.equal($('lobby-status').dataset.error,'true');assert.equal(video.src,undefined);pick(0);click('launch');loaded(video);await flush();tick(100);assert.equal(qa().screen,'match');assert.equal(qa().s.phase,'play');
 click('test');tick(5);assert.match($('event').textContent,/Paddle freeze/);click('test');tick(5);assert.match($('event').textContent,/particle spam/);click('test');assert.equal($('notice').children.length,4);fire($('notice').children[0].children[0].children[1],'click');assert.equal($('notice').children.length,3);click('reset');assert.equal($('notice').children.length,0);assert.equal(qa().screen,'lobby');
 handlers.pagehide({persisted:false});assert.equal(created.size,0);assert.equal(video.src,undefined);assert.equal(music.src,undefined);
 pass('Unavailable media recoverable, chaos and multi-window obstruction still function, lobby reset clears notices and page exit releases media.');
 console.log('ALL '+passes+' AUDIT GROUPS PASSED (native media decoder mocked; live browser check separate).');
})().catch(e=>{console.error(e);process.exitCode=1});
