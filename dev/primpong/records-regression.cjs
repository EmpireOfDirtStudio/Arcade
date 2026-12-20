'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../../games/prim-pong/play.html'),'utf8'),window={},env=vm.createContext({window,URL,atob,Blob});
for(const id of ['harmonic-rules','rules'])vm.runInContext(html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1],env);
const R=window.PrimRecords,{createGame,C}=window.PrimPongConcept,plain=x=>JSON.parse(JSON.stringify(x));
const example=(name,overrides={})=>({name,won:7,conceded:3,rally:11,hits:8,attempts:10,mode:'rhythm',rule:'seven',reason:'seven',track:'Example',...overrides});
const old=[{name:'Porter',conceded:2,rally:8},{name:'guest',conceded:6,rally:2}];
const disk=new Map([[R.LEGACY,JSON.stringify(old)]]),storage={getItem:k=>disk.has(k)?disk.get(k):null,setItem:(k,v)=>disk.set(k,v)};
assert.equal(R.read(storage).rows[0].mode,'classic');assert.equal(R.read(storage).rows[0].won,7);assert.equal(R.read(storage).rows[0].track,'Legacy match');
let saved=R.save(storage,R.read(storage).rows,example('PORTER',{conceded:1}));assert.equal(saved.rows.length,2);assert.equal(saved.rows[0].name,'PORTER');assert.equal(saved.persistent,true);
for(let i=0;i<50;i++)saved=R.save(storage,saved.rows,example('P'+i,{conceded:i%7,rally:i}));
assert.equal(saved.rows.length,5);assert.equal(JSON.parse(disk.get(R.KEY)).length,5);assert.deepEqual(plain(R.read(storage).rows),plain(saved.rows));
assert.equal(disk.get(R.LEGACY),JSON.stringify(old),'legacy backup unchanged');assert.equal(new Set(saved.rows.map(x=>x.name.toLowerCase())).size,5);
assert.equal(R.top([example('One',{won:1,conceded:0,reason:'track'}),example('Seven',{conceded:0}),example('Full',{won:12,conceded:0,rule:'track',reason:'track'})])[0].name,'Full');
assert.equal(R.top([example('A',{conceded:0,hits:5}),example('B',{conceded:0,hits:8})])[0].name,'B');
assert.equal(R.top([example('B',{conceded:0,hits:8,rally:99}),example('C',{conceded:0,hits:8,rally:100})])[0].name,'C');
for(const bad of [null,{},example('',{}),example('Bad',{hits:11}),example('Bad',{won:1,conceded:2}),example('Bad',{mode:'classic'}),example('Bad',{won:8}),example('Bad',{won:8,rule:'seven',reason:'track'}),example('Bad',{rally:Infinity}),example('Bad',{attempts:-1})])assert.equal(R.clean(bad),null);
const blocked={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};assert.equal(R.read(blocked).persistent,false);const temp=R.save(blocked,[],example('Guest'));assert.equal(temp.persistent,false);assert.equal(temp.rows.length,1);
const corrupt={getItem:()=>'{unclean',setItem(){}};assert.equal(R.read(corrupt).rows.length,0);assert.equal(R.save(corrupt,[],example('New')).rows.length,1);
function match(rule,score,rhythm=true,options={}){const g=createGame(()=>.5);g.reset(options.mode||'bot',options.chaos??true,rule);g.start();g.state.score=score;g.state.tested=!!options.test;g.state.best=16;g.state.strikes[0].hits=12;g.state.strikes[0].opportunities=15;g.finish(options.reason||(rule==='track'||score[0]<7?'track':'seven'));return R.fromMatch(g.state,{name:' Player ',rhythm,track:'Real track'});}
for(const [rule,score,reason] of [['seven',[7,2],'seven'],['seven',[3,2],'track'],['track',[15,8],'track']]){const r=match(rule,score);assert.equal(r.won,score[0]);assert.equal(r.conceded,score[1]);assert.equal(r.reason,reason);assert.equal(r.hits,12);assert.equal(r.attempts,15);assert.equal(r.name,'Player');}
assert.equal(match('seven',[7,3],false).mode,'classic');assert.equal(match('seven',[7,3],false).attempts,0);
for(const options of [{mode:'local'},{chaos:false},{test:true}])assert.equal(match('seven',[7,3],true,options),null);
for(const [rule,score] of [['track',[3,3]],['track',[2,3]],['seven',[2,3]]]){const r=match(rule,score);assert.equal(r.reason,'track');assert.equal(r.won,score[0]);assert.equal(r.conceded,score[1]);}
assert.equal(match('seven',[2,7],true,{reason:'seven'}),null);
const incomplete=createGame(()=>.5);incomplete.start();assert.equal(R.fromMatch(incomplete.state,{name:'Guest',rhythm:true,track:'Test'}),null);
console.log('PASS migration, five-row cap and eviction, distinct aliases, stable ranking, invalid rows, storage denial and corrupt storage.');
console.log('PASS rhythm/classic, first-to-seven, early track end, track completion (including ties/deficits), early loss/local/test/grief-off exclusions, incomplete sessions.');
