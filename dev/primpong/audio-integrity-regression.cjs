'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../../games/prim-pong/play.html'),'utf8'),script=id=>html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1];
const created=[],instances=[];
class Node {connect(){}disconnect(){}}
class Audio extends Node {
 constructor(){super();this.state='running';this.currentTime=0;this.destination={};instances.push(this);}
 createGain(){return Object.assign(new Node(),{gain:{value:1}});}
 createDynamicsCompressor(){return Object.assign(new Node(),{threshold:{},knee:{},ratio:{}});}
 createStereoPanner(){return Object.assign(new Node(),{pan:{}});}
 createBuffer(n,size,rate){const data=new Float32Array(size);return {duration:size/rate,getChannelData:()=>data};}
 createBufferSource(){const a=Object.assign(new Node(),{playbackRate:{value:1},start(){created.push(this);},stop(){this.stopped=true;}});return a;}
 resume(){return Promise.resolve();}close(){this.state='closed';}
}
const disk=new Map(),storage={getItem:k=>disk.get(k)||null,setItem:(k,v)=>disk.set(k,v)};
const window={AudioContext:Audio};const env=vm.createContext({window,atob,URL,Blob,localStorage:storage});
for(const id of ['harmonic-rules','rules','catalog-rules'])vm.runInContext(script(id),env);
const app=script('app'),cut=app.indexOf('window.PrimAudio=window.PrimAudioFactory.create');assert(cut>0);
vm.runInContext(app.slice(0,cut),env);
const A=window.PrimAudioFactory,B=window.PrimSoundBank,S=A.create(window,B,storage);
assert.equal(Object.keys(B).length,35);
for(const [key,b64] of Object.entries(B)){const b=Buffer.from(b64,'base64');assert(b.length>1000&&b.length<3*A.RATE,key);assert(b.some(v=>v<40)&&b.some(v=>v>215),key);}
const state={mode:'bot',matchRule:'seven',score:[0,0]};const event=e=>S.event(e,state);
event({type:'serve'});assert.equal(created.length,0);S.reset();assert(S.unlock());assert.equal(instances.length,1);event({type:'serve'});assert(S.state().voice);S.go();assert.equal(S.state().voice,true);assert(created.some(x=>x.stopped));
const count=created.length;S.go();assert.equal(created.length,count); // repeated serve within same audio time
const advance=t=>{instances[0].currentTime+=t;for(const a of created)if(!a.stopped&&a.onended)a.onended();};
advance(3);event({type:'strikeResult',side:0,grade:'PERFECT',multiplier:2,powered:false});assert(S.state().voice&&S.state().crowd);
let base=created.length;event({type:'hit',main:false,side:0});event({type:'strikeResult',side:1,grade:'PERFECT',multiplier:5,powered:true});assert.equal(created.length,base);
advance(3);event({type:'strikeResult',side:0,grade:'PERFECT',multiplier:5,powered:true});assert(S.state().voice&&S.state().crowd);base=created.length;event({type:'over',reason:'track',side:0});assert(S.state().voice);assert(created.length>base);
for(let i=0;i<100;i++){instances[0].currentTime+=.07;event({type:'wall',main:true,synced:true,cue:'WOOD',x:0});event({type:'power',kind:'particle',x:0});assert(S.state().active<=A.LIMIT);}
S.setLevel('voice',0);assert(!S.state().voice);S.setEnabled(false);assert.equal(S.state().active,0);base=created.length;event({type:'point',side:0});assert.equal(created.length,base);S.menu('confirm',true);assert.equal(created.length,base+1);assert.equal(instances.length,1);S.clear();assert.equal(S.state().active,1);S.close();assert.equal(S.state().active,0);
const restored=A.create(window,B,storage);assert.equal(restored.state().enabled,false);assert.equal(restored.state().voice,false);assert.equal(restored.state().decoded,0);assert.equal(JSON.parse(disk.get(A.KEY)).voice,0);
console.log('PASS 35 nonempty bounded assets; gesture unlock; one shared context; voice preemption; crowd gating; decoy/bot exclusion; 12-voice cap; mute, pause/clear, menu independence, persisted settings and close.');
const I=window.PrimIntegrity,CM=window.PrimCollisionMusic,H=window.PrimHarmonic,tracks=window.EODCatalog.tracks;
for(const t of tracks){
 const mapped=!!t.percussion,collisionMap=mapped?CM.prepare(t.percussion):null,map=I.timeline({...t,collisionMap});assert(map.times.length>20);if(mapped)assert.equal(map,collisionMap);
 let integrity=100;assert.deepEqual({...I.audio(integrity,Infinity,0,map)},{rate:1,gain:1});
 for(let i=0;i<4;i++)integrity=I.restore(integrity,{kind:'MISS'},mapped);
 assert.equal(integrity,4);let lowGain=1,lowRate=1;
 for(const hit of map.times.slice(0,300))for(let dt=0;dt<.18;dt+=.015){const f=I.audio(integrity,Infinity,hit+dt,map);assert(f.rate>=.54&&f.rate<=1&&f.gain>=.16&&f.gain<=1);lowGain=Math.min(lowGain,f.gain);lowRate=Math.min(lowRate,f.rate);}
 assert(lowGain<.55&&lowRate<.90,t.title+' sustained effects');
 assert(I.audio(integrity,.35,0,map).rate<=.55);
 const wall={kind:'WALL',synced:true,cue:mapped?'WOOD':'ONSET',percussion:mapped};
 assert(I.restore(integrity,wall,mapped)>integrity);
 assert.equal(I.restore(integrity,{...wall,synced:false},mapped),integrity);
 assert.equal(I.restore(integrity,{...wall,cue:'SUBDIVISION',percussion:false},mapped),integrity);
 for(let i=0;i<20;i++)integrity=I.restore(integrity,{kind:'RETURN',synced:true,cue:mapped?'KICK':'ACCENT',percussion:mapped},mapped);
 assert.equal(integrity,100);assert.equal(I.audio(integrity,Infinity,1,map).gain,1);
}
console.log('PASS all '+tracks.length+' tracks: four-miss damage, sustained warp and real-cue dropout, valid collision/strike repair, synthetic subdivision exclusion, full recovery and GLOOMCVLT map isolation.');
