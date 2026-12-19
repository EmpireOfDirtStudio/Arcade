// ORBIT impact renderer: bounded, presentation-only particles, not physics bodies.
// Existing illustrated atlas supplies the pickup cores. Each type has its own
// animated geometry, moving orbit fragments and acquisition effect.
const ImpactFX=(()=>{
 const bursts=[],shards=[],labels=[],kicks=[0,0];let ballKick=0;
 const tau=Math.PI*2,cap=(arr,item,n)=>{if(arr.length>=n)arr.shift();arr.push(item);};
 const palette={phantom:'#53f1de',multi:'#ff9443',invert:'#f94b96',particle:'#6e99ff',precision:'#d8ff46',spike:'#e4ff4d',hit:'#86d3ff',wall:'#7198ef',point:'#ff9e41'};
 const center=(x,z)=>proj(x,gameHeight(z),0);
 const diamond=(x,y,r,color,alpha=1)=>{ctx.globalAlpha=alpha;poly(ctx,[[x,y-r],[x+r*.66,y],[x,y+r],[x-r*.66,y]],color);};
 function shard(x,y,color,angle,speed,size,life){
  cap(shards,{x,y,px:x,py:y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,angle,spin:(rand()-.5)*14,size,age:0,life,color},72);
 }
 function burstAt(x,z,kind,count=10,extra={}){
  const q=center(x,z),color=palette[kind]||palette.hit;
  cap(bursts,{x:q[0],y:q[1],kind,color,age:0,life:kind==='spike'?.62:kind==='wall'?.32:.72,...extra},12);
  for(let i=0;i<count;i++)shard(...q,color,i*tau/count+(rand()-.5)*.5,80+rand()*(kind==='spike'?520:270),2+rand()*4,.25+rand()*.5);
 }
 function score(side,amount,mult,x,z){
  if(!amount||side===1&&s.mode==='bot')return;
  const q=center(clamp(x??(side===0?-C.paddleX:C.paddleX),-C.paddleX,C.paddleX),clamp(z??0,-4,4));
  const recent=labels.find(f=>f.side===side&&f.age<.18&&Math.hypot(f.x-q[0],f.y-q[1])<70);if(recent){recent.amount+=amount;recent.mult=Math.max(recent.mult,mult||1);return;}cap(labels,{x:clamp(q[0],80,W-80),y:clamp(q[1],45,H-55),amount,mult:mult||1,age:0,side},8);
 }
 function on(e){
  if(e.type==='hit'&&e.main){kicks[e.side]=1;ballKick=.85;burstAt(e.x,e.z,'hit',6);score(e.side,e.arcadePoints,e.multiplier,e.x,e.z);}
  if(e.type==='wall'&&e.main&&e.synced){ballKick=Math.max(ballKick,.55);burstAt(e.x,e.z,'wall',4);}
  if(e.type==='pickupSpawn'){burstAt(e.x,e.z,e.kind,5,{life:.42,spawn:true});}
  if(e.type==='pickupExpire'){burstAt(e.x,e.z,e.kind,4,{life:.32});}
  if(e.type==='power'){ballKick=1;burstAt(e.x,e.z,e.kind,16,{target:e.target,life:.85});score(e.owner,e.arcadePoints,s.arcade[e.owner].multiplier,e.x,e.z);}
  if(e.type==='strikeResult'){if(e.powered){ballKick=1;kicks[e.side]=1;burstAt(e.x,e.z,'spike',20,{target:1-e.side,life:.66,spike:true});}else if(e.arcadePoints){burstAt(e.x,e.z,'hit',6);}score(e.side,e.arcadePoints,e.multiplier,e.x,e.z);}
  if(e.type==='point'){burstAt(clamp(e.miss.x,-C.paddleX,C.paddleX),clamp(e.miss.z,-C.halfZ,C.halfZ),'point',12);score(e.side,e.arcadePoints,e.multiplier,e.side===0?-C.paddleX:C.paddleX,0);}
  if(e.type==='precisionCatch'){kicks[e.side]=.7;ballKick=.7;burstAt(e.x,e.z,'precision',12);}
  if(e.type==='precisionRelease'){kicks[e.side]=1;ballKick=1;burstAt(e.x,e.z,'precision',20,{life:.6,spike:true});}
  if(e.type==='phantomPass')burstAt(e.x,e.z,'phantom',8);
 }
 function clear(){bursts.length=shards.length=labels.length=0;kicks.fill(0);ballKick=0;}
 function update(dt){for(let i=0;i<2;i++)kicks[i]=Math.max(0,kicks[i]-dt*5);ballKick=Math.max(0,ballKick-dt*4.7);
  for(let i=shards.length-1;i>=0;i--){const p=shards[i];p.age+=dt;if(p.age>=p.life){shards.splice(i,1);continue;}p.px=p.x;p.py=p.y;p.vx*=Math.exp(-dt*2.6);p.vy=p.vy*Math.exp(-dt*2.2)+dt*180;p.x+=p.vx*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt;}
  for(const a of [bursts,labels])for(let i=a.length-1;i>=0;i--){a[i].age+=dt;if(a[i].age>=(a[i].life||.95))a.splice(i,1);}
 }
 function pickup(p){
  const q=center(p.x,p.z),r=p.radius*VIEW.sx,kind=p.kind,c=palette[kind],t=s.elapsed-(p.spawned??s.elapsed),enter=clamp(t/.28,0,1),expire=clamp((p.expires-s.elapsed)/.45,0,1),ease=1-Math.pow(1-enter,3);
  const tilt=Math.sin(t*2.2),bob=Math.sin(t*3)*3*ease,index=Power.kinds.indexOf(kind),scale=(.77+.23*ease)*(1+.045*beatPulse),f=scale*r;
  ctx.save();ctx.translate(q[0],q[1]);ctx.globalAlpha=.75;ctx.fillStyle='#050716';ctx.beginPath();ctx.ellipse(0,r*.88,f*1.1,f*.21,0,0,tau);ctx.fill();
  ctx.globalAlpha=expire;ctx.strokeStyle=c;ctx.lineWidth=1.3;ctx.beginPath();ctx.ellipse(0,0,r*(1.10+.05*Math.sin(t*3)),r*.46,t*.42,0,tau);ctx.stroke();
  // Anchor marks describe the actual collider, independent of cosmetic bob/spin.
  for(let k=0;k<4;k++){const a=k*Math.PI/2+t*.75;ctx.globalAlpha=.48*expire;line(ctx,[Math.cos(a)*r*1.15,Math.sin(a)*r*1.15],[Math.cos(a)*r*1.32,Math.sin(a)*r*1.32],c,2);}
  ctx.globalAlpha=expire;ctx.translate(0,bob);ctx.rotate(tilt*.17+(kind==='invert'?t*.65:0));ctx.scale((.90+.1*Math.cos(t*2.1)),1);
  if(kind==='precision'){
    ctx.rotate(t*.4);poly(ctx,[[-f*.65,-f*.32],[0,-f*.74],[f*.65,-f*.32],[f*.65,f*.32],[0,f*.74],[-f*.65,f*.32]],'#142530',c,2);
    poly(ctx,[[-f*.55,f*.20],[-f*.04,-f*.30],[f*.31,.03*f],[f*.64,-f*.31]],null,'#edffb6',2.8);KineticFX.glyph(1,f*.66,c,t);
  }else if(!griefSprite(index,0,0,f*2.8,f*2.8,1)){ctx.strokeStyle=c;ctx.strokeRect(-f*.65,-f*.65,f*1.3,f*1.3);}
  ctx.restore();
  ctx.save();ctx.translate(...q);ctx.strokeStyle=c;ctx.lineWidth=2;ctx.shadowBlur=7;ctx.shadowColor=c;
  if(kind==='phantom'){for(let i=0;i<3;i++){const a=t*1.6+i*tau/3;ctx.globalAlpha=.55*expire;ctx.beginPath();ctx.ellipse(0,0,r*1.29,r*.66,a,0,Math.PI*1.25);ctx.stroke();}}
  if(kind==='multi'){for(let i=0;i<3;i++){const a=t*2.9+i*tau/3;diamond(Math.cos(a)*r*1.45,Math.sin(a)*r*.89,5+2*Math.sin(a),c,.9*expire);}}
  if(kind==='invert'){for(let i=0;i<2;i++){const a=t*3.3+i*Math.PI;ctx.globalAlpha=.9*expire;ctx.beginPath();ctx.arc(0,0,r*1.36,a,a+1.7);ctx.stroke();const u=a+1.7;poly(ctx,[[Math.cos(u)*r*1.36,Math.sin(u)*r*1.36],[Math.cos(u-.19)*r*1.60,Math.sin(u-.19)*r*1.60],[Math.cos(u-.24)*r*1.13,Math.sin(u-.24)*r*1.13]],c);}}
  if(kind==='particle'){for(let i=0;i<9;i++){const a=t*2+i*tau/9,d=r*(1.05+.40*((t*1.6+i*.31)%1));diamond(Math.cos(a)*d,Math.sin(a)*d,2+i%3,c,expire*(.35+.5*((i%3)/2)));}}
  ctx.restore();ctx.save();ctx.textAlign='center';ctx.font='bold 13px monospace';ctx.fillStyle=c;ctx.shadowColor='#040714';ctx.shadowBlur=5;ctx.globalAlpha=expire;ctx.fillText(Power.spec[kind].name,q[0],q[1]-r-20);ctx.restore();
 }
 function draw(){
  ctx.save();
  for(const b of bursts){
   const t=clamp(b.age/b.life,0,1),a=(1-t)*(1-t),r=10+110*(1-Math.pow(1-t,2));ctx.globalAlpha=a*.84;ctx.strokeStyle=b.color;ctx.lineWidth=1+3*a;
   // Fragmented hexagonal bloom plus asymmetric speed wedges; short-lived and sparse.
   for(let j=0;j<6;j++){const theta=j*tau/6+b.age*.6,n=theta+.32;ctx.globalAlpha=a*(j%2?.64:.92);line(ctx,[b.x+Math.cos(theta)*r*.59,b.y+Math.sin(theta)*r*.59],[b.x+Math.cos(n)*r,b.y+Math.sin(n)*r],b.color,1+a*3);const u=theta+.12;poly(ctx,[[b.x+Math.cos(u)*r*.74,b.y+Math.sin(u)*r*.74],[b.x+Math.cos(u+.09)*r*1.22,b.y+Math.sin(u+.09)*r*1.22],[b.x+Math.cos(u-.035)*r*1.06,b.y+Math.sin(u-.035)*r*1.06]],j%3===0?'#eef9ee':b.color);}
   if(Number.isInteger(b.target)){
    const p=s.paddles[b.target],q=center(b.target===0?-C.paddleX:C.paddleX,p.z),f=clamp(t*1.8,0,1),x=b.x+(q[0]-b.x)*f,y=b.y+(q[1]-b.y)*f-Math.sin(f*Math.PI)*55;
    ctx.globalAlpha=a*.85;ctx.strokeStyle=b.color;ctx.lineWidth=b.spike?5:2.5;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.quadraticCurveTo((b.x+x)/2,(b.y+y)/2-22,x,y);ctx.stroke();
    if(b.kind==='precision'){ctx.save();ctx.translate(x,y);KineticFX.glyph(1,22*(1-t)+8,b.color,t);ctx.restore();}else if(!b.spike)griefSprite(Power.kinds.indexOf(b.kind),x,y,42*(1-t)+12,42*(1-t)+12,a);
    else orbitSprite(1,x,y,90,48,a,'screen');
    if(t>.4){ctx.globalAlpha=(1-t)*.7;ctx.beginPath();ctx.ellipse(q[0],q[1],13+80*(t-.4),19+110*(t-.4),0,0,tau);ctx.stroke();}
   }
  }
  for(const p of shards){const a=1-p.age/p.life,v=Math.hypot(p.vx,p.vy),angle=Math.atan2(p.vy,p.vx);ctx.globalAlpha=a*.78;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);const l=4+Math.min(30,v*.07);poly(ctx,[[-l,0],[-p.size,-p.size*.60],[p.size*2,0],[-p.size,p.size*.60]],p.color);ctx.globalAlpha=a*.9;line(ctx,[-l*.85,0],[p.size,0],'#ecf8df',.8);ctx.restore();}
  for(const f of labels){const a=1-f.age/.95;ctx.globalAlpha=clamp(a*2.4,0,1);ctx.font='bold 19px monospace';ctx.textAlign='center';ctx.shadowBlur=5;ctx.shadowColor='#071020';ctx.fillStyle=f.mult>1?'#ffdc83':'#e3f0ff';ctx.fillText('+'+f.amount.toLocaleString()+(f.mult>1?'  ×'+f.mult:''),f.x,f.y-22-f.age*55);}
  ctx.restore();
 }
 function active(a){if(!a)return;const q=center(a.target===0?-C.paddleX:C.paddleX,s.paddles[a.target].z),t=s.elapsed,k=a.kind,c=palette[k],h=game.half(a.target)*VIEW.sy;
  ctx.save();ctx.strokeStyle=c;ctx.globalAlpha=.64;ctx.lineWidth=2;
  if(k==='precision'){ctx.save();ctx.translate(...q);KineticFX.glyph(1,26,c,t*2);ctx.restore();}
  if(k==='phantom'){ctx.setLineDash([5,8]);ctx.strokeRect(q[0]-18,q[1]-h,36,h*2);ctx.setLineDash([]);}
  if(k==='invert'){for(let i=0;i<4;i++){const y=q[1]+((t*90+i*h*.5)%(h*2))-h;poly(ctx,[[q[0]-22,y],[q[0]-12,y-6],[q[0]-12,y+6]],c);poly(ctx,[[q[0]+22,y],[q[0]+12,y-6],[q[0]+12,y+6]],c);}}
  if(k==='multi'||k==='particle'){for(let i=0;i<(k==='multi'?3:7);i++){const a=t*3+i*tau/(k==='multi'?3:7);diamond(q[0]+Math.cos(a)*25,q[1]+Math.sin(a)*h,3+i%3,c,.75);}}
  ctx.restore();
 }
 return {on,update,draw,pickup,active,clear,kicks,get ballKick(){return ballKick;},counts:()=>[bursts.length,shards.length,labels.length]};
})();
