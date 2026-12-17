// Only five scores; no match history, SQL, write queue or third-party API.
import {cleanAlias,validResult,makeId,FIRST} from './config.js';
import {candidate,insertTopFive,validEntry,readBridge,packEntry,makeBridgeURL,makeCancelURL} from './arcade-board.js';
function validCheckpoint(c){
 const m=c?.match;return !!m&&typeof m.id==='string'&&['bot','local'].includes(m.mode)&&Array.isArray(c.scores)&&c.scores.length===2&&c.scores.every(x=>Number.isInteger(x)&&x>=0&&x<FIRST)&&typeof c.chaos==='boolean';
}
export function createScoreStore(scope,{storage,href=globalThis.location?.href||'https://example.invalid/',navigate=url=>globalThis.location.replace(url)}={}){
 if(storage===undefined){try{storage=globalThis.localStorage;}catch{storage=null;}}
 const bridge=readBridge(href),machine=bridge.machine&&scope.shared!==false;
 const key='primpong:v06:'+encodeURIComponent(scope.key);
 let persistent=!!storage,data={rows:[],checkpoint:null,settings:null};
 try{const x=JSON.parse(storage?.getItem(key)||'null');if(x){data.rows=Array.isArray(x.rows)?x.rows.filter(validEntry).slice(0,5):[];data.checkpoint=validCheckpoint(x.checkpoint)?x.checkpoint:null;data.settings=x.settings||null;}}catch{persistent=false;}
 if(machine)data.rows=[];
 const save=()=>{try{if(!storage){persistent=false;return;}storage.setItem(key,JSON.stringify(data));persistent=true;}catch{persistent=false;}};
 const settings=()=>{const x=data.settings||{};return {mode:x.mode==='local'?'local':'bot',chaos:typeof x.chaos==='boolean'?x.chaos:true,sfx:!!x.sfx,names:Array.isArray(x.names)?[cleanAlias(x.names[0]),cleanAlias(x.names[1])]:['','']};};
 function saveSettings(s){data.settings={mode:s.mode,chaos:!!s.chaos,sfx:!!s.sfx,names:s.names.map(cleanAlias)};save();}
 function checkpoint(s){data.checkpoint=s.match&&['play','paused'].includes(s.phase)?{match:{...s.match},scores:s.scores.slice(),chaos:s.chaos}:null;save();}
 const readCheckpoint=()=>data.checkpoint?JSON.parse(JSON.stringify(data.checkpoint)):null;
 let pending=null,lastStatus=bridge.ack;
 function record(result){
  if(!validResult(result))return false;
  data.checkpoint=null;pending=null;lastStatus=null;save();
  const r=candidate(result);if(!r)return false;
  if(machine){pending=r;lastStatus='ready';return true;}
  const next=insertTopFive(data.rows,r);data.rows=next.rows;lastStatus=next.status;save();return true;
 }
 function submit(){
  if(!machine||!pending)return false;
  const url=makeBridgeURL(href,'ppsubmit',packEntry(pending));navigate(url);return true;
 }
 function refresh(){if(!machine)return false;navigate(makeBridgeURL(href,'pprefresh',makeId()));return true;}
 function retry(){
  if(!machine||!bridge.pending)return false;
  const u=new URL(href),cmd=u.searchParams.has('ppsubmit')?'ppsubmit':'pprefresh';
  // Navigate away first if a viewer suppresses same-URL navigation; explicit refresh button after cancel remains available.
  const url=makeBridgeURL(href,cmd,u.searchParams.get(cmd))+'&retry='+encodeURIComponent(makeId());if(url.length>1024)return false;navigate(url);return true;
 }
 function cancel(){if(machine)navigate(makeCancelURL(href));}
 return {settings,saveSettings,checkpoint,readCheckpoint,record,submit,refresh,retry,cancel,discard:()=>{pending=null;lastStatus=null;},hasPending:()=>!!pending,
  leaderboard:()=>({rows:machine?bridge.rows:data.rows,source:machine?'arcade':persistent?'local':'temporary'}),
  status:()=>({machine,persistent,pending:machine&&bridge.pending,ack:lastStatus}),
 };
}
