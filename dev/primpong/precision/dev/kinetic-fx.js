// Original vector-like graphics: sparse graphic shards, hard-edged speed wedges and
// offset print layers. Painted into the existing canvas; no extra physics or resources.
const KineticFX=(()=>{
 const ink=['#e7ff48','#51f6e8','#ff396f','#ff9841','#6388ff'];
 function glyph(k,r,c,phase=0){
  ctx.save();ctx.strokeStyle=c;ctx.lineWidth=Math.max(1,r*.035);
  if(k===0){poly(ctx,[[-r*.8,-r*.10],[r*.28,-r*.46],[r*.72,-r*.14],[r*.10,r*.12],[-r*.08,r*.35],[-r*.58,r*.28]],c);poly(ctx,[[-r*.75,r*.25],[r*.20,-r*.06],[r*.38,r*.02],[-r*.30,r*.39]],'#080d1c');}
  else if(k===1){for(let j=0;j<3;j++){const a=j*2.094+phase;ctx.save();ctx.rotate(a);poly(ctx,[[r*.10,-r*.17],[r*.92,-r*.05],[r*.46,r*.19],[r*.10,r*.08]],c);ctx.restore();}ctx.strokeRect(-r*.12,-r*.12,r*.24,r*.24);}
  else if(k===2){for(let j=0;j<3;j++){const x=(j-1)*r*.25;poly(ctx,[[x-r*.25,-r*.39],[x+r*.10,-r*.39],[x+r*.44,0],[x+r*.10,r*.39],[x-r*.25,r*.39],[x+r*.08,0]],c);}}
  else {ctx.rotate(phase*.3);poly(ctx,[[-r*.7,-r*.45],[-r*.15,-r*.45],[r*.7,r*.45],[r*.15,r*.45]],c);poly(ctx,[[-r*.05,-r*.6],[r*.42,-r*.6],[r*.7,-r*.32],[r*.25,-r*.32]],c);line(ctx,[-r*.6,r*.5],[r*.2,r*.5],c,2);}
  ctx.restore();
 }
 function spam(p){const r=p.size*.58,c=ink[p.k];ctx.save();ctx.translate(4,3);ctx.globalAlpha*=.62;glyph(p.k,r,'#070b23',p.phase);ctx.restore();glyph(p.k,r,c,p.phase);ctx.save();ctx.globalAlpha*=.7;line(ctx,[-r*.7,r*.55],[-r*.25,r*.55],'#f8f9db',2);ctx.restore();}
 function ribbon(trail,main){
  if(!main||trail.length<2||s.precision)return;
  const pts=trail.map(b=>proj(b.x,gameHeight(b.z),0)),speed=Math.hypot(main.vx,main.vz),end=pts[pts.length-1];
  ctx.save();
  for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i],t=i/pts.length,dx=q[0]-p[0],dy=q[1]-p[1],m=Math.hypot(dx,dy)||1,nx=-dy/m,ny=dx/m,w=(2+speed*.15)*t;ctx.globalAlpha=t*.53;poly(ctx,[[p[0]-nx*w*.35,p[1]-ny*w*.35],[q[0]-nx*w,q[1]-ny*w],[q[0]+nx*w,q[1]+ny*w],[p[0]+nx*w*.35,p[1]+ny*w*.35]],i%3===0?'#deff47':'#2bacf2');ctx.globalAlpha=t*.72;line(ctx,[p[0]+nx*w*1.75,p[1]+ny*w*1.75],[q[0]+nx*w*1.75,q[1]+ny*w*1.75],'#daefff',.8);}
  ctx.restore();
 }
 function precisionGuide(){
  const h=s.precision;if(!h)return;
  const path=window.PrimPrecision.guide(C,h),pts=path.points.map(p=>proj(p.x,gameHeight(p.z),0)),owner=h.owner,ink=owner===0?'#deff49':'#ffce59',time=h.remaining;
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  // Clear dark backing is legible over video, corruption and light spill.
  ctx.strokeStyle='#070a17';ctx.lineWidth=8;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke();
  for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i],dx=q[0]-p[0],dy=q[1]-p[1],m=Math.hypot(dx,dy)||1,nx=-dy/m,ny=dx/m;ctx.globalAlpha=i===1?.95:.68;line(ctx,p,q,ink,i===1?2.6:1.8);ctx.setLineDash([2,11]);ctx.lineDashOffset=-s.elapsed*32;line(ctx,[p[0]+nx*6,p[1]+ny*6],[q[0]+nx*6,q[1]+ny*6],'#eafaf8',1);ctx.setLineDash([]);for(let d=42;d<m-12;d+=70){const x=p[0]+dx*d/m,y=p[1]+dy*d/m;poly(ctx,[[x+dx/m*8,y+dy/m*8],[x-dx/m*5+nx*4,y-dy/m*5+ny*4],[x-dx/m*5-nx*4,y-dy/m*5-ny*4]],ink);}}
  ctx.globalAlpha=1;
  if(path.bounce){const [x,y]=pts[1];poly(ctx,[[x,y-9],[x+9,y],[x,y+9],[x-9,y]],'#091422',ink,2);line(ctx,[x-18,y],[x+18,y],ink,.8);}
  const [ex,ey]=pts[pts.length-1];ctx.strokeStyle=ink;ctx.lineWidth=1.8;ctx.strokeRect(ex-6,ey-6,12,12);
  const [x,y]=pts[0];const w=155,px=owner===0?x+21:x-w-21,py=clamp(y-50,18,H-100);
  poly(ctx,[[px,py],[px+w,py],[px+w,py+31],[px+w-9,py+40],[px,py+40]],'#0a1129',ink,1);
  ctx.fillStyle=ink;ctx.font='bold 13px monospace';ctx.textAlign='left';ctx.fillText('PRECISION / '+time.toFixed(1)+'s',px+8,py+15);
  ctx.fillStyle='#c4e0ea';ctx.font='10px monospace';ctx.fillText(owner===1&&s.mode==='bot'?'BOT AIMING':owner===0?'AIM  ·  SPACE RELEASE':'AIM  ·  ENTER RELEASE',px+8,py+29);
  ctx.fillStyle=ink;ctx.fillRect(px+2,py+36,(w-4)*clamp(time/window.PrimPrecision.HOLD,0,1),2);
  ctx.restore();
 }
 return {glyph,spam,ribbon,precisionGuide,ink};
})();
