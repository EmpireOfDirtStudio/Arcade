(function(root){
'use strict';
const kinds=['phantom','multi','invert','particle','precision'];
const spec=Object.freeze({
 phantom:{name:'PHANTOM PRIM',color:'#a8f0ff',duration:8,detail:'Top edge only'},
 multi:{name:'MULTISHOT',color:'#ffd07b',duration:4.8,detail:'Track the outlined solid prim'},
 invert:{name:'PHYS GRIEF',color:'#ed96ed',duration:3.4,detail:'Receiver controls reversed'},
 particle:{name:'PARTICLE EMITTER',color:'#b8e589',duration:4.2,detail:'Receiver-side particle spam'},
 precision:{name:'PRECISION SERVE',color:'#d8ff46',duration:12,detail:'Next real return catches the prim; aim and release'}
});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function create(C,random,state,events,createBall){
 const p={pickup:null,active:null,next:5,index:0};
 function clear(delay=2.8){if(p.active){events.push({type:'powerEnd',kind:p.active.kind});state.balls=state.balls.filter(b=>!b.powerDecoy);}p.active=null;p.pickup=null;p.next=state.elapsed+delay;}
 function reset(){p.active=null;p.pickup=null;p.next=5;p.index=0;}
 function reflected(z,L){z=((z+L)%(4*L)+4*L)%(4*L)-L;return z>L?2*L-z:z;}
 function spawn(kind=kinds[p.index%kinds.length],test=false){
  const b=state.balls[0];if(!spec[kind]||state.phase!=='play'||p.active||p.pickup||state.event||!b||!Number.isInteger(b.lastHit))return false;
  const dir=Math.sign(b.vx),L=C.halfZ-C.ball;if(!dir)return false;
  let x,z;
  if(test){
   x=clamp(b.x+dir*3,-5.8,5.8);if((x-b.x)*dir<1.8)return false;
   z=reflected(b.z+b.vz*(x-b.x)/b.vx,L);
  }else{
   // Put the target behind the outgoing shot, on the return lane. The next
   // receiving player can aim at it through their actual paddle strike.
   x=-dir*(1.8+random()*2.1);if((b.x-x)*dir<1.8)return false;
   const face=dir*(C.paddleX-.28-C.ball);
   const expected=reflected(b.z+b.vz*Math.max(0,(face-b.x)/b.vx),L);
   z=expected+(random()-.5)*4.0;
  }
  z=clamp(z,-L+.3,L-.3);
  p.pickup={kind,x,z,radius:.75,spawned:state.elapsed,expires:state.elapsed+6};p.index++;
  if(test)state.tested=true;events.push({type:'pickupSpawn',kind,x,z});return true;
 }
 function update(dt,spectral,enabled){
  if(p.active){p.active.remaining-=dt;if(p.active.remaining<=0)clear();}
  if(p.pickup&&state.elapsed>=p.pickup.expires){events.push({type:'pickupExpire',kind:p.pickup.kind,x:p.pickup.x,z:p.pickup.z});p.pickup=null;p.next=state.elapsed+2;}
  if(enabled&&!p.pickup&&!p.active&&!state.event&&state.elapsed>=p.next&&(spectral.pulse>.6||state.elapsed>=p.next+1.6))spawn();
 }
 function hit(b,x,z){
  const q=p.pickup;if(!q||!b.main||!Number.isInteger(b.lastHit)||p.active)return;
  const dx=b.x-x,dz=b.z-z,t=clamp(((q.x-x)*dx+(q.z-z)*dz)/(dx*dx+dz*dz||1),0,1);
  if(Math.hypot(q.x-x-dx*t,q.z-z-dz*t)>q.radius+C.ball)return;
  const owner=b.lastHit,target=1-owner;if((target===1?1:-1)*b.vx<=0)return;
  p.active={kind:q.kind,owner,target:q.kind==='precision'?owner:target,remaining:spec[q.kind].duration};p.pickup=null;
  if(q.kind==='multi')for(let i=0;i<C.maxDecoys;i++){
   const d=createBall(false,Math.sign(b.vx));const angle=Math.atan2(b.vz,b.vx)+(i-1)*.23+.09,spd=Math.hypot(b.vx,b.vz)*(.87+i*.07);
   Object.assign(d,{x:b.x,z:clamp(b.z+(i-1)*.58,-C.halfZ+C.ball,C.halfZ-C.ball),vx:Math.cos(angle)*spd,vz:Math.sin(angle)*spd,powerDecoy:true});state.balls.push(d);
  }
  const event={type:'power',kind:q.kind,owner,target:p.active.target,x:q.x,z:q.z};events.push(event);return event;
 }
 function affects(kind,side){return p.active?.kind===kind&&p.active.target===side;}
 function accepts(b,side,offset){return !b.main||!affects('phantom',side)||offset<=-.55;}
 function contact(b,side){if(b.main&&affects('phantom',side))clear();}
 return {state:p,reset,clear,spawn,update,hit,affects,accepts,contact};
}
root.PrimPower={kinds,spec,create};
})(typeof window==='object'?window:globalThis);
