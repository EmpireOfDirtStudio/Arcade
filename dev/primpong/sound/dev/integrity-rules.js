(function(root){
'use strict';
const CM=root.PrimCollisionMusic,H=root.PrimHarmonic;
const realCues=new Set(['WOOD','KICK','HAT','ACCENT','BEAT','ONSET']);
// Keep the mapped GLOOMCVLT routing distinct from the general dropout timeline.
// The other tracks use their existing detected transients; no synthetic grid.
function timeline(settings){
 if(settings.collisionMap)return settings.collisionMap;
 const list=settings.transients?.length?settings.transients:settings.beats?.length?settings.beats:settings.cues||[];
 return {times:[...new Set(list.filter(x=>Number.isFinite(x)&&x>=0))].sort((a,b)=>a-b)};
}
function restore(value,e,mapped=false){
 if(e.kind==='RETURN'||e.kind==='WALL'){
  const valid=mapped?!!e.percussion:realCues.has(e.cue);
  return CM.restore(value,{...e,percussion:valid});
 }
 return CM.restore(value,e);
}
function audio(value,age,time,map){return CM.audio(value,age,time,map,H.warpRate);}
root.PrimIntegrity={timeline,restore,audio};
})(typeof window==='object'?window:globalThis);
