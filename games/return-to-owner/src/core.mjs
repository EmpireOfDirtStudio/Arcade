// Shared arcade helpers: bounded fixed-step timing, scores, movement, wave rules.
export const CFG = Object.freeze({ halfX:12, halfZ:8.5, step:1/60, maxBodies:48, maxSparks:72, maxBeams:10, maxSteps:5, speed:7.4, shotDelay:.2, maxRange:21, invuln:1.35, waveBreak:7, score:[0,100,60,30], halfSize:[0,.30,.50,.82] });
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const normalize=(x,z)=>{const d=Math.hypot(x,z);return d>1e-6?{x:x/d,z:z/d}:{x:0,z:0};};
export function movement(horizontal,vertical,forward,right){
 const scale=Math.max(1,Math.hypot(horizontal,vertical));
 return {x:(right.x*horizontal+forward.x*vertical)/scale,z:(right.z*horizontal+forward.z*vertical)/scale};
}
export function waveCount(wave){return Math.min(4+Math.floor(wave*1.15),13);}
export function splitTier(t){return t>1?t-1:0;}
export function safeAlias(name){return String(name||'').trim().replace(/\s+/g,' ').slice(0,20)||'Guest';}
export function topFive(list,entry){
 const valid=r=>r&&typeof r.name==='string'&&r.name.trim().length>0&&r.name.length<=20&&Number.isInteger(r.score)&&r.score>0&&r.score<=99999999;
 const rows=(Array.isArray(list)?list:[]).filter(valid);if(valid(entry))rows.push(entry);
 rows.sort((a,b)=>b.score-a.score);const seen=new Set();
 return rows.filter(r=>{const key=r.name.toLowerCase();if(seen.has(key))return false;seen.add(key);return true;}).slice(0,5);
}
export function createScoreStore(storage){
 const key='elsweyr.return-to-owner.3d.v1';let rows=[],persistent=false;
 try{rows=topFive(JSON.parse(storage.getItem(key)||'[]'));persistent=true;}catch{}
 return {get rows(){return rows.slice()},get persistent(){return persistent},save(name,score){rows=topFive(rows,{name:safeAlias(name),score});try{storage.setItem(key,JSON.stringify(rows));persistent=true;}catch{persistent=false;}return rows.slice();}};
}
export function createStepper(step=CFG.step,maxSteps=CFG.maxSteps){
 let accumulator=0,last=null;
 return {reset(){accumulator=0;last=null},tick(time,fn){if(last===null){last=time;return 0;}const dt=clamp((time-last)/1000,0,.10);last=time;accumulator=Math.min(accumulator+dt,step*maxSteps);let n=0;while(accumulator+1e-9>=step&&n<maxSteps){fn(step);accumulator=Math.max(0,accumulator-step);n++;}return n;}};
}
export function createInput(win,screen,onPause){
 const keys=new Set(),pointer={x:0,y:0,active:false,down:false,tap:null};let touchMove=null,touchAim=null;
 const blocked=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space']);
 const editable=t=>t&&(/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(t.tagName)||t.isContentEditable);
 win.addEventListener('keydown',e=>{if(editable(e.target)){if(e.code==='Escape')onPause();return;}if(e.code==='Escape'&&!e.repeat){onPause();return;}if(blocked.has(e.code))e.preventDefault();keys.add(e.code);});
 win.addEventListener('keyup',e=>keys.delete(e.code));
 const reset=()=>{keys.clear();pointer.down=false;pointer.active=false;pointer.tap=null;touchMove=null;touchAim=null;};
 const now=()=>win.performance?.now?.()??Date.now();
 win.addEventListener('blur',reset);
 const point=e=>{const r=screen.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}};
 screen.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;e.preventDefault();screen.focus({preventScroll:true});try{screen.setPointerCapture(e.pointerId);}catch{}const p=point(e);if(e.pointerType==='touch'&&p.x<.48){if(!touchMove)touchMove={id:e.pointerId,start:p,current:p};}else{if(e.pointerType==='touch')touchAim=e.pointerId;Object.assign(pointer,p,{active:true,down:true,tap:{...p,at:now()}});}});
 screen.addEventListener('pointermove',e=>{const p=point(e);if(touchMove?.id===e.pointerId)touchMove.current=p;else if(e.pointerType==='mouse'||e.pointerId===touchAim)Object.assign(pointer,p,{active:true});});
 const end=e=>{if(touchMove?.id===e.pointerId)touchMove=null;else if(e.pointerType==='mouse'||e.pointerId===touchAim){pointer.down=false;touchAim=null;if(e.type==='pointercancel')pointer.tap=null;}};
 screen.addEventListener('pointerup',end);screen.addEventListener('pointercancel',end);screen.addEventListener('lostpointercapture',end);
 return {reset,consumeTap(){pointer.tap=null;},read(){if(pointer.tap&&now()-pointer.tap.at>280)pointer.tap=null;const tap=pointer.tap;let x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),z=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));if(touchMove){x=clamp((touchMove.current.x-touchMove.start.x)*8,-1,1);z=clamp((touchMove.start.y-touchMove.current.y)*8,-1,1);}return {x,z,fire:!!tap||pointer.down||keys.has('Space'),manual:!!tap||(pointer.down&&pointer.active),single:!!tap,pointer:tap?{x:tap.x,y:tap.y}:{x:pointer.x,y:pointer.y}};}};
}
