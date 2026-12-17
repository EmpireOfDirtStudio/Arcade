// Keyboard, pointer and viewer-focus handling, isolated from match rules.
import {W,H,clamp} from './config.js';
export function bindControls(canvas,s,engine,{checkpoint=()=>{},startAction=()=>engine.start()}={}){
 function pos(e){const r=canvas.getBoundingClientRect();return{x:clamp((e.clientX-r.left)/r.width*W,0,W),y:clamp((e.clientY-r.top)/r.height*H,0,H)};}
 canvas.addEventListener('pointerdown',e=>{if(s.phase!=='play')return;const v=pos(e);s.pointers.set(e.pointerId,{side:s.mode==='local'&&v.x>W/2?1:0,y:v.y});try{canvas.setPointerCapture(e.pointerId)}catch{}canvas.focus();e.preventDefault();});
 canvas.addEventListener('pointermove',e=>{if(s.phase!=='play')return;const v=pos(e),p=s.pointers.get(e.pointerId);if(p)p.y=v.y;else if(s.mode==='bot'&&e.pointerType==='mouse')s.pointers.set(e.pointerId,{side:0,y:v.y,hover:true});});
 const release=e=>s.pointers.delete(e.pointerId);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release);
 canvas.addEventListener('pointerleave',e=>{if(s.pointers.get(e.pointerId)?.hover)release(e);});
 window.addEventListener('keydown',e=>{
  if(/^(SELECT|BUTTON|INPUT|TEXTAREA)$/.test(e.target?.tagName||''))return;
  if(!['KeyW','KeyS','ArrowUp','ArrowDown','Space','Escape'].includes(e.code))return;
  e.preventDefault();
  if(e.code==='Space'){if(!e.repeat){if(s.phase==='ready'||s.phase==='over')startAction();else engine.pause();canvas.focus();}return;}
  if(e.code==='Escape'){if(!e.repeat)engine.pause();return;}
  s.keys.add(e.code);if(s.mode==='bot')for(const [id,v] of s.pointers)if(v.hover)s.pointers.delete(id);
 });
 window.addEventListener('keyup',e=>s.keys.delete(e.code));
 window.addEventListener('blur',()=>{engine.clearInput();if(s.phase==='play')engine.pause();checkpoint();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(s.phase==='play')engine.pause();checkpoint();}});
 window.addEventListener('pagehide',checkpoint);
}
