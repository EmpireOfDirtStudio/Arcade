// No database service. Protocol: top-level media navigation -> LSL -> snapshot URL.
// Only the in-world script writes the authoritative arcade leaderboard.
import {validResult} from './config.js';
export const MAX_ROWS=5;
export const MAX_DURATION=86400000;
export const validAlias=a=>typeof a==='string'&&a.length>=1&&a.length<=20&&a===a.trim()&&/^[A-Za-z0-9 ._-]+$/.test(a);
const validId=id=>typeof id==='string'&&/^[a-fA-F0-9-]{20,36}$/.test(id);
export function candidate(r){
 if(!validResult(r)||r.practice||r.mode!=='bot'||!r.chaos||r.score1!==7||!validAlias(r.p1))return null;
 return {name:r.p1,against:r.score2,ms:r.durationMs,id:r.id};
}
export function validEntry(r){return !!r&&validAlias(r.name)&&Number.isInteger(r.against)&&r.against>=0&&r.against<=6&&Number.isInteger(r.ms)&&r.ms>=0&&r.ms<=MAX_DURATION&&validId(r.id);}
export const compare=(a,b)=>a.against-b.against||a.ms-b.ms;
export function insertTopFive(rows,r){
 if(!validEntry(r))return {rows:rows.slice(0,5),status:'invalid'};
 const existing=rows.find(x=>x.id===r.id);
 if(existing)return {rows:rows.slice(0,5),status:packEntry(existing)===packEntry(r)?'saved':'invalid'};
 const same=rows.find(x=>x.name.toLowerCase()===r.name.toLowerCase());
 if(same&&compare(r,same)>=0)return {rows:rows.slice(0,5),status:'miss'};
 const next=rows.filter(x=>x!==same).concat(r).sort(compare).slice(0,5);
 return {rows:next,status:next.includes(r)?'saved':'miss'};
}
export const packEntry=r=>[r.id,r.name,r.against,r.ms].join('~');
export function unpackEntry(raw){
 const fields=String(raw??'').split('~');if(fields.length!==4||!/^\d+$/.test(fields[2])||!/^\d+$/.test(fields[3]))return null;
 const [id,name,against,ms]=fields,r={id,name,against:Number(against),ms:Number(ms)};
 return validEntry(r)?r:null;
}
export function parseBoard(raw){
 if(!raw)return [];
 const rows=String(raw).split('|').map(unpackEntry);
 if(rows.length>MAX_ROWS||rows.some(r=>!r)||new Set(rows.map(r=>r.name.toLowerCase())).size!==rows.length)return [];
 return rows.sort(compare);
}
export function readBridge(href){
 const url=new URL(href),q=url.searchParams;
 const machine=q.get('ppmachine')==='1'&&q.has('region')&&q.has('rez');
 return {machine,rows:machine?parseBoard(q.get('ppboard')):[],pending:machine&&(q.has('ppsubmit')||q.has('pprefresh')),ack:machine?q.get('ppack'):null};
}
// Avoid URLSearchParams' '+' representation; LSL decodes the URI components.
export function makeBridgeURL(href,command,value){
 const u=new URL(href),q=u.searchParams,base=u.origin+u.pathname;
 const enc=encodeURIComponent;
 if(!['ppsubmit','pprefresh'].includes(command)||!q.has('region')||!q.has('rez'))throw new Error('Arcade not configured');
 const next=base+'?region='+enc(q.get('region'))+'&rez='+enc(q.get('rez'))+'&ppmachine=1&'+command+'='+enc(value);
 if(next.length>1024)throw new Error('Media URL exceeds SL limit');return next;
}
export function makeCancelURL(href){
 const u=new URL(href),q=u.searchParams;
 return u.origin+u.pathname+'?region='+encodeURIComponent(q.get('region'))+'&rez='+encodeURIComponent(q.get('rez'))+'&ppmachine=1&ppack=cancelled';
}
