'use strict';
// Offline catalog calibration: spectral speed profile used by actual gameplay.
const fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(process.argv[2]||'games/prim-pong/index.html','utf8'),window={},env=vm.createContext({window,URL,atob,Blob});
for(const id of ['harmonic-rules','rules','catalog-rules'])vm.runInContext(html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1],env);
const H=window.PrimHarmonic,C=window.PrimPongConcept.C,output={};
const avg=a=>a.reduce((s,x)=>s+x,0)/Math.max(1,a.length),q=(a,n)=>a.length?a.slice().sort((a,b)=>a-b)[Math.min(a.length-1,Math.floor(a.length*n))]:0;
const unit=x=>Math.min(1,Math.max(0,x));
const calibration={disturbedxnin:5,joshwinkxbloodrave:3};
for(const t of window.EODCatalog.tracks){
 const x={...t,energy:Uint8Array.from(atob(t.energy||''),c=>c.charCodeAt(0)),intensityMap:Uint8Array.from(atob(t.intensity||''),c=>c.charCodeAt(0))},values=[],deltas=[];let prev=null;
 for(let tm=.125;tm<t.seconds;tm+=.25){const p=H.pace(C,x,tm);values.push(p.e);if(prev!==null)deltas.push(Math.abs(p.e-prev));prev=p.e;}
 const mean=avg(values),peak=q(values,.9),change=q(deltas,.9),density=t.transients.length/Math.max(1,t.seconds);
 const score=.40*mean+.37*peak+.12*unit(change/.30)+.11*unit(density/5.5);
 const estimated=score<.43?1:score<.51?2:score<.57?3:score<.63?4:5;
 output[t.id]={rating:calibration[t.id]??estimated,estimated,score:Number(score.toFixed(3)),calibrated:Object.hasOwn(calibration,t.id)};
}
console.log(JSON.stringify(output,null,2));
