// Collectible power-ups are simulated on the fixed game clock. No extra dynamic rigid bodies.
import {CFG,clamp} from './core.mjs';
import {difficultyForWave} from './difficulty.mjs';
export const POWERS=Object.freeze({
 boost:Object.freeze({name:'SCRIPT BOOST',short:'BOOST',glyph:'»',color:0xe8ba72,duration:8,detail:'Return rate ×2.5 for 8 seconds.'}),
 shield:Object.freeze({name:'PARCEL SHIELD',short:'SHIELD',glyph:'◇',color:0x78c9c0,duration:8,detail:'Collision damage disabled for 8 seconds.'}),
 pulse:Object.freeze({name:'REGION RETURN',short:'RETURN',glyph:'↶',color:0xd99579,duration:0,radius:7,detail:'Return nearby objects in a single pulse.'}),
 repair:Object.freeze({name:'INTEGRITY PATCH',short:'PATCH',glyph:'+',color:0xb7cf9b,duration:0,detail:'Restore one integrity point; bonus score at full health.'})
});
export const POWER_LIMITS=Object.freeze({max:2,lifetime:15,first:4.5,minSpawn:9,maxSpawn:13,collectRadius:1.05,pulseCap:6});
export function createPowerSystem({random=Math.random,emit=()=>{},apply=()=>{}}={}){
 const L=POWER_LIMITS,pickups=new Map(),timers={boost:0,shield:0};let clock=0,nextAt=L.first,id=0,deck=[],profile=difficultyForWave(1);
 const randomBetween=(a,b)=>a+(b-a)*random();
 function drawKind(){if(!deck.length){deck=Object.keys(POWERS);for(let i=deck.length-1;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[deck[i],deck[j]]=[deck[j],deck[i]];}}return deck.pop();}
 function reset(){pickups.clear();clock=0;nextAt=L.first;id=0;deck=[];profile=difficultyForWave(1);timers.boost=0;timers.shield=0;}
 function onWave(wave){profile=difficultyForWave(wave);if(wave>1)nextAt=Math.min(nextAt,clock+Math.max(2.25,3.5-.125*profile.level));}
 function remove(p){pickups.delete(p.id);emit('powerRemove',p.id);}
 function advance(dt){
  clock+=dt;for(const k of Object.keys(timers))timers[k]=Math.max(0,timers[k]-dt);
  for(const p of [...pickups.values()])if(p.expires<=clock)remove(p);
 }
 function makePickup(player,hazards){
  for(let i=0;i<24;i++){
   const a=randomBetween(0,Math.PI*2),distance=randomBetween(3.0,7.3);
   const x=clamp(player.x+Math.cos(a)*distance,-CFG.halfX+1.2,CFG.halfX-1.2),z=clamp(player.z+Math.sin(a)*distance,-CFG.halfZ+1.2,CFG.halfZ-1.2);
   if(Math.hypot(x-player.x,z-player.z)<2.5)continue;
   if([...pickups.values()].some(p=>Math.hypot(x-p.x,z-p.z)<2.5))continue;
   if(hazards.some(j=>Math.hypot(x-j.x,z-j.z)<(j.h??.8)+1.2))continue;
   const kind=drawKind(),p={id:++id,kind,x,z,born:clock,expires:clock+L.lifetime};pickups.set(id,p);emit('powerSpawn',p);return p;
  }
  return null;
 }
 function check(player,hazards=[],allowSpawn=true){
  if(allowSpawn&&clock>=nextAt&&pickups.size<L.max){const p=makePickup(player,typeof hazards==='function'?hazards():hazards);nextAt=clock+(p?randomBetween(profile.dropMin,profile.dropMax):1.2);}
  // Remove before applying a power so an instant effect cannot re-enter collection.
  for(const p of [...pickups.values()]){
   if(Math.hypot(player.x-p.x,player.z-p.z)>L.collectRadius)continue;
   remove(p);const spec=POWERS[p.kind];
   if(spec.duration)timers[p.kind]=Math.max(timers[p.kind]||0,profile.powerDuration);
   const result=apply(p.kind,player,profile)||{};
   const detail=spec.duration?(p.kind==='boost'?'Return rate ×2.5 for ':'Collision damage disabled for ')+Number(profile.powerDuration.toFixed(1))+' seconds.':spec.detail;
   emit('powerCollect',{...p,...result,name:spec.name,detail:result.detail||detail});
  }
 }
 return {reset,onWave,advance,check,pickups,timers,active:kind=>(timers[kind]||0)>0,get clock(){return clock;}};
}
