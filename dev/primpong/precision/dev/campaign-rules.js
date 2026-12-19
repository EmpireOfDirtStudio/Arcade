(function(root){
'use strict';
const KEY='elsweyr.primpong.campaign.v1',MAX=131072,REQUIRED=2;
const tiers=Object.freeze([
 Object.freeze(['comtruisesubsonic','1800umenmadonna','frontierpyshxpumpupthevolume','blackmerlinxrythmdevice','no4matxaphextwin']),
 Object.freeze(['thompsontwinsxpumpupthejam','joshwinkxbloodrave','virtualself','flukeatombomb','gesaffelsteinhateorglory']),
 Object.freeze(['darudexdahool','onlyxcamebackhaunted','keifergr33njetset1999','fsolwehaveexplosive','simianmobilediscotitsandacidalteredstates']),
 Object.freeze(['danceinspace','graphics','egguwugyopticalinfinity','egguwugywhoamitoyou']),
 Object.freeze(['sebaxomnitrio','disturbedxnin','gloomcvlt'])
]);
const ids=Object.freeze(tiers.flat()), labels=Object.freeze(['INITIATE','INTERMEDIATE','ADVANCED','EXPERT','OVERDRIVE']);
function level(id){return tiers.findIndex(t=>t.includes(id))+1;}
function highest(cleared){let t=1;while(t<tiers.length&&tiers[t-1].filter(id=>cleared.includes(id)).length>=REQUIRED)t++;return t;}
function unlocked(data,id){const t=level(id);return t>0&&t<=highest(data.cleared);}
function create(catalog,records){
 const titles=new Map(catalog.map(t=>[t.id,t.displayTitle||t.title]));
 if(titles.size!==ids.length||ids.some(id=>!titles.has(id)))throw Error('Campaign catalog mismatch');
 function clean(raw){
  const clears=Array.isArray(raw?.cleared)?raw.cleared.filter(id=>ids.includes(id)):[],cleared=[];
  // Reject future-tier clears until their prerequisite tiers have actually been cleared.
  for(const tier of tiers){if(level(tier[0])>highest(cleared))break;for(const id of tier)if(clears.includes(id))cleared.push(id);}
  const boards=Object.create(null);
  for(const id of ids){
   const list=raw?.boards&&Object.prototype.hasOwnProperty.call(raw.boards,id)?raw.boards[id]:[];
   boards[id]=unlocked({cleared},id)?records.top((Array.isArray(list)?list.slice(0,25):[]).map(r=>records.clean(r)).filter(r=>r?.mode==='rhythm').map(r=>({...r,track:titles.get(id)}))):[];
  }
  return {cleared,boards};
 }
 function read(storage){try{const raw=storage.getItem(KEY);let data=null;if(typeof raw==='string'&&raw.length<=MAX){try{data=JSON.parse(raw);}catch{}}return {...clean(data),persistent:true};}catch{return {...clean(null),persistent:false};}}
 function merge(a,b){
  const out={cleared:[...a.cleared,...b.cleared],boards:Object.create(null)};
  for(const id of ids)out.boards[id]=[...a.boards[id],...b.boards[id]];
  return clean(out);
 }
 function record(storage,previous,id,entry,{clear=false}={}){
  const data=merge(read(storage),previous),r=records.clean(entry);
  if(unlocked(data,id)){
   if(clear&&!data.cleared.includes(id))data.cleared.push(id);
   if(r?.mode==='rhythm')data.boards[id]=records.top(data.boards[id],{...r,track:titles.get(id)});
  }
  try{storage.setItem(KEY,JSON.stringify(data));return {...data,persistent:true};}catch{return {...data,persistent:false};}
 }
 const global=data=>records.top(ids.flatMap(id=>data.boards[id]));
 const track=(data,id)=>data.boards[id]||[];
 function eligibleClear(entry){return !!entry&&entry.mode==='rhythm'&&entry.arcade>0&&entry.won>0&&(entry.won>entry.conceded||entry.reason==='track'&&entry.won===entry.conceded);}
 return Object.freeze({read,merge,record,global,track,eligibleClear});
}
root.PrimCampaign=Object.freeze({KEY,REQUIRED,tiers,ids,labels,level,highest,unlocked,create});
})(typeof window==='object'?window:globalThis);
