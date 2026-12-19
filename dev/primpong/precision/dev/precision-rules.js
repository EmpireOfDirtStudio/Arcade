(function(root){
'use strict';
const HOLD=3.2,MAX_AIM=1.04,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function fromTarget(z,C){return clamp((z/C.halfZ)*MAX_AIM,-MAX_AIM,MAX_AIM);}
function face(C,side){return (side===0?-1:1)*(C.paddleX-.28-C.ball);}
function direction(side,angle){angle=clamp(angle,-MAX_AIM,MAX_AIM);return {vx:(side===0?1:-1)*Math.cos(angle),vz:Math.sin(angle)};}
function catchPrim(C,side,z){return {owner:side,x:face(C,side)+(side===0?.015:-.015),z:clamp(z,-C.halfZ+C.ball,C.halfZ-C.ball),angle:0,remaining:HOLD};}
// Exact centerline through the first reflection. Stops before a second reflection.
function guide(C,h){
 const {vx,vz}=direction(h.owner,h.angle),L=C.halfZ-C.ball,dest=face(C,1-h.owner),tx=(dest-h.x)/vx;
 const wall=vz>0?L:-L,tz=Math.abs(vz)>.000001?(wall-h.z)/vz:Infinity;
 const start={x:h.x,z:h.z};
 if(tz>=tx||tz<0)return {points:[start,{x:dest,z:clamp(h.z+vz*tx,-L,L)}],bounce:false,edge:true};
 const first={x:h.x+vx*tz,z:wall},nextWall=2*L/Math.abs(vz),left=tx-tz,t=Math.min(left,nextWall*.80);
 return {points:[start,first,{x:first.x+vx*t,z:wall-vz*t}],bounce:true,edge:left<=nextWall*.80};
}
root.PrimPrecision=Object.freeze({HOLD,MAX_AIM,fromTarget,face,direction,catchPrim,guide});
})(typeof window==='object'?window:globalThis);
