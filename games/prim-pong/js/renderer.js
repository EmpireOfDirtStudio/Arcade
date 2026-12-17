import {W,H,PW,PH,R,clamp} from './config.js';
import {makeSprites} from './meme-textures.js';
export function createRenderer(canvas,s){
const ctx=canvas.getContext('2d'),sprites=makeSprites();
function wood(x,y,s,angle){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle='#b78d50';ctx.fillRect(-s/2,-s/2,s,s);for(let i=1;i<7;i++){ctx.fillStyle=i%2?'#d5aa68':'#896436';ctx.fillRect(-s/2+2,-s/2+i*s/7,s-4,1+(i%2));}ctx.strokeStyle='#5e3a22';ctx.lineWidth=2;ctx.strokeRect(-s/2,-s/2,s,s);ctx.fillStyle='#f1cb86';ctx.fillRect(-s/2+2,-s/2+2,s-4,2);ctx.restore();}
function drawParticles(){
 if(!s.particles.length)return;
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.imageSmoothingEnabled=false;
 for(const q of s.particles){
  const a=clamp(q.life/q.maxLife,0,1);ctx.globalAlpha=.92*Math.min(1,a*2.5);
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.rotation);let size=q.size*(1.15-a*.24);ctx.drawImage(sprites[q.kind],-size/2,-size/2,size,size);ctx.restore();
 }
 ctx.restore();
}
const backdrop=document.createElement('canvas');backdrop.width=W;backdrop.height=H;
const bg=backdrop.getContext('2d');
 bg.fillStyle='#0f111c';bg.fillRect(0,0,W,H);
 bg.strokeStyle='#292b41';bg.lineWidth=1;
 for(let x=0;x<=W;x+=48){bg.beginPath();bg.moveTo(x,0);bg.lineTo(x,H);bg.stroke();}
 for(let y=0;y<=H;y+=43){bg.beginPath();bg.moveTo(0,y);bg.lineTo(W,y);bg.stroke();}
 bg.strokeStyle='#47485b';bg.setLineDash([7,9]);bg.lineWidth=2;bg.beginPath();bg.moveTo(W/2,0);bg.lineTo(W/2,H);bg.stroke();bg.setLineDash([]);
 bg.strokeStyle='#383951';bg.lineWidth=2;bg.beginPath();bg.arc(W/2,H/2,65,0,Math.PI*2);bg.stroke();
 bg.fillStyle='#262840';bg.font='bold 28px Courier New';bg.textAlign='center';bg.fillText('SANDBOX',W/2,H/2-93);bg.font='bold 16px Courier New';bg.fillText('PLEASE CLEAN UP YOUR OBJECTS',W/2,H/2+101);
const scanlines=document.createElement('canvas');scanlines.width=W;scanlines.height=H;
const scan=scanlines.getContext('2d');scan.fillStyle='#00000020';for(let y=0;y<H;y+=4)scan.fillRect(0,y,W,1);
function render(){
 ctx.textAlign="center";
 ctx.drawImage(backdrop,0,0);
 drawParticles();
 const h=s.eventName==='MEGAPRIM INCIDENT'?128:PH;
 if(s.lagGhost){ctx.save();ctx.setLineDash([5,5]);ctx.globalAlpha=clamp(s.lagGhost.life/.30,0,1)*.8;ctx.lineWidth=2;for(let i=0;i<2;i++){const x=i===0?35:W-35,y=s.lagGhost.positions[i];ctx.strokeStyle=i===0?'#74b9ff':'#ef76c6';ctx.strokeRect(x-PW/2,y-h/2,PW,h);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,s.p[i]);ctx.stroke();}ctx.restore();}
 for(let i=0;i<2;i++){const x=i===0?35:W-35,y=s.p[i];let c=i===0?'#74b9ff':'#ef76c6';ctx.shadowBlur=12;ctx.shadowColor=c;ctx.fillStyle=c;ctx.fillRect(x-PW/2,y-h/2,PW,h);ctx.shadowBlur=0;ctx.fillStyle=i===0?'#c3e4ff':'#ffd2f1';ctx.fillRect(x-PW/2+2,y-h/2+2,3,h-4);ctx.fillStyle='#191725';ctx.fillRect(x-PW/2+7,y-h/2+5,7,h-10);ctx.fillStyle=c;for(let yy=y-h/2+9;yy<y+h/2-5;yy+=12)ctx.fillRect(x-PW/2+8,yy,5,2);}
 if(s.phase==='play'&&s.serve>0){ctx.fillStyle='#ffe169';ctx.font='bold 15px Courier New';ctx.fillText('REZZING...',W/2,H/2-31);}
 for(const copy of s.copies){ctx.save();ctx.globalAlpha=.68;wood(copy.x,copy.y,R*2,copy.angle);ctx.restore();}
 wood(s.ball.x,s.ball.y,R*2,s.ball.angle);
 if(s.copies.length){ctx.strokeStyle='#fff2ad';ctx.lineWidth=2;ctx.strokeRect(s.ball.x-R-5,s.ball.y-R-5,2*R+10,2*R+10);}
 if(s.flash>0){ctx.fillStyle='rgba(255,225,110,'+(s.flash*.2)+')';ctx.fillRect(0,0,W,H);}
 if(s.eventTime>0){ctx.fillStyle='#1b1325';ctx.fillRect(W/2-170,12,340,32);ctx.strokeStyle='#fb70d1';ctx.strokeRect(W/2-170,12,340,32);ctx.fillStyle='#ff94d8';ctx.font='bold 15px Courier New';ctx.fillText(s.eventName==='GRIEFER IN PARCEL'?'GRIEFER / OUTLINED CUBE SCORES':s.eventName==='SCRIPT ERROR'?'SCRIPT ERRORS // DEBUG':s.eventName==='PHYS GRIEF'?'PHYS GRIEF / CONTROLS REVERSED':s.eventName,W/2,33);}
 ctx.drawImage(scanlines,0,0);
 if(s.eventName==='SCRIPT ERROR'){ctx.fillStyle='#ff88cf45';ctx.fillRect(0,Math.floor(s.elapsed*90)%H,W,2);}
}
return {render};
}
