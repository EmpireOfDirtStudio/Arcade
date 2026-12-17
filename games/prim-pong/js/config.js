// The rules and the cross-module data contract. No browser or server dependencies.
export const W=960,H=430,PW=18,PH=88,R=13,FIRST=7,PLAYER_SPEED=820;
export const MAX_PARTICLES=140,MAX_COPIES=3,MEME_COUNT=6;
export const STEP=1/120;
export const EVENT_NAMES=['SIM LAG','GRIEFER IN PARCEL','SCRIPT ERROR','PHYS GRIEF','MEGAPRIM INCIDENT'];
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const choose=(items,random=Math.random)=>items[Math.floor(random()*items.length)];
export const emptyBall=()=>({x:W/2,y:H/2,vx:0,vy:0,angle:0});
export function makeId(){
  if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();
  const bytes=new Uint8Array(16);
  if(globalThis.crypto?.getRandomValues)globalThis.crypto.getRandomValues(bytes);else for(let i=0;i<16;i++)bytes[i]=Math.floor(Math.random()*256);
  return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}
export const cleanAlias=value=>String(value??'').trim().replace(/\s+/g,' ').slice(0,24);
export function createState(){
 return {mode:'bot',chaos:true,sfx:false,phase:'ready',names:['',''],match:null,scores:[0,0],p:[H/2,H/2],pv:[0,0],ball:emptyBall(),serve:0,nextDir:1,rally:0,elapsed:0,flash:0,aiTarget:H/2,aiClock:0,
 keys:new Set(),pointers:new Map(),eventName:'',eventTime:0,chaosClock:0,chaosIndex:0,nextChaos:5.5,lagTick:0,lagHold:0,lagHistory:[],lagSample:0,lagGhost:null,copies:[],particles:[],particleBudget:0,griefX:W/2,griefY:H/2,errorElapsed:0,errorSpawnIndex:0};
}
export function validResult(r){
 return !!r&&typeof r.id==='string'&&/^[a-f0-9-]{20,64}$/i.test(r.id)&&['bot','local'].includes(r.mode)&&
 typeof r.p1==='string'&&r.p1.length<=24&&typeof r.p2==='string'&&r.p2.length<=24&&
 Number.isInteger(r.score1)&&Number.isInteger(r.score2)&&r.score1>=0&&r.score2>=0&&r.score1<=FIRST&&r.score2<=FIRST&&((r.score1===FIRST)!==(r.score2===FIRST))&&
 typeof r.chaos==='boolean'&&typeof r.practice==='boolean'&&Number.isInteger(r.durationMs)&&r.durationMs>=0&&r.durationMs<=86400000&&typeof r.finishedAt==='string'&&Number.isFinite(Date.parse(r.finishedAt));
}
export function normalizeScope(region,rez){
 region=String(region??'').trim().replace(/\s+/g,' ');
 rez=String(rez??'').trim().toLowerCase();
 if(!region||region.length>64||/[\u0000-\u001f\u007f|]/.test(region)||!/^[a-z0-9_-]{1,64}$/.test(rez))return null;
 return {region,rez,key:region.toLowerCase()+'|'+rez};
}
export function scopeFromQuery(search){
 const q=new URLSearchParams(search||'');
 // The explicit default is confined to installations launched for local testing.
 if(!q.has('region')&&!q.has('rez'))return normalizeScope('LOCAL TEST','arcade-01');
 return normalizeScope(q.get('region'),q.get('rez'))||{region:'INVALID SCOPE',rez:'local-only',key:'invalid|local-only',shared:false};
}
