(function(root){
'use strict';
const LIMIT=5,KEY='elsweyr.primpong.precision.top5.v1',LEGACY='elsweyr.primpong.precision.legacy.none';
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const clip=(x,n)=>typeof x==='string'?x.replace(/[\p{Cc}\p{Cf}]/gu,'').trim().slice(0,n):'';
const MAX_RECORD_CHARS=32768;
// Names are display data, never markup; reject invisible controls and syntax.
function cleanName(x){
 if(typeof x!=='string'||x.length>80||/[\p{Cc}\p{Cf}]/u.test(x))return '';
 const n=x.normalize('NFKC').trim().replace(/ +/g,' ');
 return n.length<=20&&/[\p{L}\p{N}]/u.test(n)&&/^[\p{L}\p{M}\p{N} ._'’-]+$/u.test(n)?n:'';
}
function clean(r){
 if(!r||typeof r!=='object'||Array.isArray(r)||!Object.prototype.hasOwnProperty.call(r,'name'))return null;
 const legacy=r.won===undefined&&integer(r.conceded,0,6);
 const name=cleanName(r.name),won=legacy?7:r.won,lost=r.conceded,rally=r.rally,hits=legacy?0:r.hits,attempts=legacy?0:r.attempts;
 const mode=legacy?'classic':r.mode,rule=legacy?'seven':r.rule,reason=legacy?'seven':r.reason,arcade=r.arcade??0,combo=r.combo??0;
 // Existing schema/wins migrate in-place. A complete track may be survived with
 // a draw or deficit, but an early loss at seven remains unranked.
 if(!name||!integer(won,0,100000)||!integer(lost,0,100000)||!integer(rally,0,100000)||!integer(attempts,0,100000)||!integer(hits,0,attempts)||!integer(arcade,0,999999999)||!integer(combo,0,100000)||!['rhythm','classic'].includes(mode)||!['seven','track'].includes(rule)||!['seven','track'].includes(reason)||reason==='seven'&&(rule!=='seven'||won!==7||lost>=won)||rule==='seven'&&reason==='track'&&(won>=7||lost>=7)||mode==='classic'&&(hits||attempts))return null;
 // Legacy invalid/empty results aren't promoted to survival records.
 if(reason==='track'&&won<=lost&&r.arcade===undefined)return null;
 return {name,won,conceded:lost,rally,hits,attempts,mode,rule,reason,track:legacy?'Legacy match':clip(r.track,120)||'Unknown track',arcade,combo};
}
function share(r){return r.won+r.conceded?r.won/(r.won+r.conceded):0;}
function accuracy(r){return r.attempts?r.hits/r.attempts:0;}
function compare(a,b){return b.arcade-a.arcade||share(b)-share(a)||b.won-a.won||accuracy(b)-accuracy(a)||b.rally-a.rally;}
function top(list,entry){
 const rows=(Array.isArray(list)?list:[]).slice(0,1000).map(clean).filter(Boolean),newRow=clean(entry);if(newRow)rows.push(newRow);
 rows.sort(compare);const seen=new Set(),out=[];for(const r of rows){const alias=r.name.toLowerCase();if(seen.has(alias))continue;seen.add(alias);out.push(r);if(out.length===LIMIT)break;}return out;
}
function fromMatch(state,meta){
 if(!state||state.phase!=='over'||state.mode!=='bot'||state.tested||!state.chaos||!Array.isArray(state.score)||state.endReason!=='track'&&state.score[0]<=state.score[1])return null;
 const stat=state.strikes?.[0],arc=state.arcade?.[0];
 return clean({name:cleanName(meta.name)||'Guest',won:state.score[0],conceded:state.score[1],rally:state.best,hits:meta.rhythm?stat?.hits:0,attempts:meta.rhythm?stat?.opportunities:0,mode:meta.rhythm?'rhythm':'classic',rule:state.matchRule,reason:state.endReason,track:meta.track,arcade:arc?.points??0,combo:arc?.best??0});
}
function read(storage){
 try{
  const current=storage.getItem(KEY),raw=current===null?storage.getItem(LEGACY):current;
  if(raw===null)return {rows:[],persistent:true};
  if(typeof raw!=='string'||raw.length>MAX_RECORD_CHARS)return {rows:[],persistent:true};
  try{return {rows:top(JSON.parse(raw)),persistent:true};}catch{return {rows:[],persistent:true};}
 }catch{return {rows:[],persistent:false};}
}
function save(storage,previous,entry){
 const current=read(storage),rows=top([...current.rows,...(Array.isArray(previous)?previous.slice(0,LIMIT):[])],entry);
 try{storage.setItem(KEY,JSON.stringify(rows));return {rows,persistent:true};}catch{return {rows,persistent:false};}
}
root.PrimRecords=Object.freeze({KEY,LEGACY,LIMIT,cleanName,clean,top,fromMatch,read,save,share,accuracy});
})(typeof window==='object'?window:globalThis);
