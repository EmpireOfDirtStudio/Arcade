// Arcade points are distinct from match goals. Only real collision events award them.
(function(root){
'use strict';
const CAP=999999999,COST=60,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function fresh(){return {points:0,chain:0,best:0,multiplier:1,spike:0,lastAward:0,spikes:0};}
function changeChain(a,n){a.chain=clamp(n,0,100000);a.best=Math.max(a.best,a.chain);a.multiplier=1+Math.min(4,Math.floor(a.chain/2));}
function award(a,base,mult=1){const before=a.points;a.points=Math.min(CAP,a.points+base*mult);a.lastAward=a.points-before;return a.lastAward;}
function returned(a,{rhythm,human,synced}){
 if(!rhythm||!human){if(!rhythm||synced)changeChain(a,a.chain+1);else changeChain(a,0);return award(a,100,a.multiplier);}
 return award(a,100);
}
function strike(a,grade){
 if(grade==='FREE')return {points:0,powered:false,factor:1};
 if(!['PERFECT','BEAT'].includes(grade)){changeChain(a,0);a.spike=clamp(a.spike-(grade==='OFF BEAT'?10:0),0,100);return {points:0,powered:false,factor:1};}
 changeChain(a,a.chain+1);
 // Charge at the moment of the landed strike. A charged strike consumes 60;
 // the next confirmed rhythmic contacts refill it. No charge from empty clicks.
 const powered=a.spike>=COST;
 if(powered){a.spike-=COST;a.spikes++;}
 else a.spike=clamp(a.spike+(grade==='PERFECT'?24:16),0,100);
 return {points:award(a,(grade==='PERFECT'?250:150)+(powered?150:0),a.multiplier),powered,factor:powered?(grade==='PERFECT'?1.32:1.23):1};
}
function miss(a){changeChain(a,0);a.spike=clamp(a.spike-15,0,100);}
function pickup(a){return award(a,200,a.multiplier);}
function goal(a){return award(a,500,a.multiplier);}
root.PrimArcade=Object.freeze({CAP,COST,fresh,returned,strike,miss,pickup,goal});
})(typeof window==='object'?window:globalThis);
