
(()=>{
'use strict';
const {C,clamp,spec,createGame,topFive}=window.PrimPongConcept,$=id=>document.getElementById(id);
const Power=window.PrimPower,game=createGame(),s=game.state,cv=$('court'),ctx=cv.getContext('2d'),W=cv.width,H=cv.height;
const keys=new Set(),targets=[null,null],particles=[],sparks=[];const pointers=new Map();let chaos=true,mode='bot',last=performance.now(),acc=0,recorded=false,mediaEditing=false,mediaActive=false;let screen='lobby',matchRule='seven',matchLoading=false,buffering=false,preview=null,matchEndTime=0,matchGeneration=0,loadDeadline=0;
 const video=$('backdrop-video'),music=$('music-track');
// Presentation-only safeguards; native media stays embedded in the court.
for(const media of [video,music]){
 media.controls=false;
 media.addEventListener('contextmenu',e=>e.preventDefault());
 media.addEventListener('dragstart',e=>e.preventDefault());
}
$('stage').addEventListener('contextmenu',e=>{if(e.target===cv||e.target===video||e.target===$('stage'))e.preventDefault();});
let seed=0x81ad99;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const VIEW=Object.freeze({cx:W/2,cy:302,eye:6.4,sx:43,sy:37,depth:29});
function proj(x,y,z){const k=VIEW.depth/Math.max(7,VIEW.depth+z);return [VIEW.cx+x*VIEW.sx*k,VIEW.cy+(VIEW.eye-y)*VIEW.sy*k];}
function gameHeight(z){return VIEW.eye-z;}
function screenToZ(py){return clamp((py-VIEW.cy)/VIEW.sy,-C.halfZ,C.halfZ);}
function poly(g,pts,fill,stroke=null,width=1){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}}
function quad(g,x1,z1,x2,z2,y,fill,stroke=null,width=1){poly(g,[proj(x1,y,z1),proj(x2,y,z1),proj(x2,y,z2),proj(x1,y,z2)],fill,stroke,width);}
function line(g,a,b,color,width=1){g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=color;g.lineWidth=width;g.stroke();}
function rgb(hex){const n=parseInt(hex.slice(1),16);return[n>>16,(n>>8)&255,n&255];}
function tint(hex,f){return 'rgb('+rgb(hex).map(x=>Math.round(clamp(x*f,0,255))).join(',')+')';}
function rotate(x,y,z,r){const [a,b,c]=r;let u=x,v=y,w=z;[v,w]=[v*Math.cos(a)-w*Math.sin(a),v*Math.sin(a)+w*Math.cos(a)];[u,w]=[u*Math.cos(b)+w*Math.sin(b),-u*Math.sin(b)+w*Math.cos(b)];[u,v]=[u*Math.cos(c)-v*Math.sin(c),u*Math.sin(c)+v*Math.cos(c)];return [u,v,w];}
const faces=[[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[0,3,7,4],[1,5,6,2]];
function bilerp(q,u,v){return [(1-v)*(q[0][0]+(q[1][0]-q[0][0])*u)+v*(q[3][0]+(q[2][0]-q[3][0])*u),(1-v)*(q[0][1]+(q[1][1]-q[0][1])*u)+v*(q[3][1]+(q[2][1]-q[3][1])*u)];}
// These procedural diffuse maps are generated once and shared by all geometry.
const MAP=192;
function hash2(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul((h^(h>>>13)),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function smoothNoise(x,y){const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,tx=u*u*(3-2*u),ty=v*v*(3-2*v);return (hash2(a,b)*(1-tx)+hash2(a+1,b)*tx)*(1-ty)+(hash2(a,b+1)*(1-tx)+hash2(a+1,b+1)*tx)*ty;}
function makeMap(kind){
 const tile=document.createElement('canvas');tile.width=tile.height=MAP;const m=tile.getContext('2d'),d=m.createImageData(MAP,MAP);
 const base={ply:[211,191,156],metal:[59,76,111],lit:[225,236,247],stone:[28,32,50]}[kind];
 for(let y=0;y<MAP;y++)for(let x=0;x<MAP;x++){
   const u=x/MAP,v=y/MAP,k=(y*MAP+x)*4,coarse=smoothNoise(u*5.8+7,v*5.6+4),mid=smoothNoise(u*19+12,v*19+9),fine=hash2(x+237,y+122)-.5;
   let value=0;
   if(kind==='ply'){
     const dx=(u-.66),dy=(v-.45)*1.7,dist=Math.hypot(dx,dy),warp=(smoothNoise(u*4,v*6)-.5)*.07+.038*Math.sin(dist*27)*Math.exp(-dist*5);
     const grain=smoothNoise(u*6,(v+warp)*88),stripe=Math.sin((v+warp)*212+Math.sin(u*12)*1.8);
     const knot=Math.exp(-dist*18)*(-29+Math.sin(dist*153)*12);
     const edge=Math.min(u,v,1-u,1-v);
     value=(coarse-.5)*27+(mid-.5)*15+(grain-.5)*26+stripe*3.2+fine*12+knot-(edge<.012?26:0);
   }else if(kind==='stone'){value=(coarse-.5)*14+(mid-.5)*10+fine*12+Math.max(0,smoothNoise(u*45,v*45)-.77)*13;}
   else {
     const oxidation=smoothNoise(u*4.8+23,v*8.3+16),abrasion=smoothNoise(u*70,v*3.2+4);
     value=(coarse-.5)*(kind==='lit'?25:36)+(mid-.5)*15+fine*10+(abrasion-.5)*10+(oxidation<.20?-13:0);
   }
   for(let c=0;c<3;c++)d.data[k+c]=clamp(base[c]+value,0,255);d.data[k+3]=255;
 }
 m.putImageData(d,0,0);
 // Fine wear, scoring, knots and slab seams. All original generated texels.
 let n=kind==='ply'?47:kind==='stone'?86:28;
 for(let i=0;i<n;i++){const x=hash2(i+17,71)*MAP,y=hash2(i+59,82)*MAP,len=2+hash2(i+122,92)*(kind==='ply'?28:11);m.strokeStyle=i%4?'rgba(32,27,18,.17)':'rgba(240,227,190,.21)';m.lineWidth=i%6===0?1.3:.5;m.beginPath();m.moveTo(x,y);m.lineTo(x+(kind==='ply'?len:len*.17),y+(kind==='ply'?(hash2(i,20)-.5)*2:len));m.stroke();}
 if(kind==='ply'){m.strokeStyle='rgba(46,33,20,.45)';m.lineWidth=1.4;m.strokeRect(1,1,MAP-2,MAP-2);for(let j=1;j<=4;j++){m.strokeStyle='rgba(69,48,24,.32)';m.lineWidth=.75;m.beginPath();m.ellipse(MAP*.66,MAP*.45,2+j*1.8,1+j*1.2,.22,0,Math.PI*2);m.stroke();}}
 return tile;
}
const materials={ply:makeMap('ply'),metal:makeMap('metal'),lit:makeMap('lit'),stone:makeMap('stone')};
function texFace(g,p,t){
 const m=t.width;
 // Each triangle's affine mapping is isolated by a clip. Valid for rotated quads.
 function tri(a,b,c,xx,xy){g.save();g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);g.closePath();g.clip();g.transform(xx[0]/m,xx[1]/m,xy[0]/m,xy[1]/m,p[0][0],p[0][1]);g.drawImage(t,0,0,m,m);g.restore();}
 tri(p[0],p[1],p[2],[p[1][0]-p[0][0],p[1][1]-p[0][1]],[p[2][0]-p[1][0],p[2][1]-p[1][1]]);
 tri(p[0],p[2],p[3],[p[2][0]-p[3][0],p[2][1]-p[3][1]],[p[3][0]-p[0][0],p[3][1]-p[0][1]]);
}
function boxPoints(x,y,z,w,h,d,r){const pts=[];for(const yy of [-1,1])for(const [xx,zz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=rotate(xx*w/2,yy*h/2,zz*d/2,r);pts.push([p[0]+x,p[1]+y,p[2]+z]);}return pts;}
const KEY={x:-2.6,y:22,z:8.5};
function lightPool(g,x,y,rx,ry,alpha,color='255,220,150'){
 g.save();g.translate(x,y);g.scale(rx,Math.max(1,ry));const v=g.createRadialGradient(0,0,0,0,0,1);v.addColorStop(0,'rgba('+color+','+alpha+')');v.addColorStop(.35,'rgba('+color+','+(alpha*.5)+')');v.addColorStop(1,'rgba('+color+',0)');g.fillStyle=v;g.fillRect(-1,-1,2,2);g.restore();
}
function paddleHalo(g,x,h,z,paddleH,boost){
 const center=proj(x,h,z),top=proj(x,h+paddleH/2,z),bottom=proj(x,h-paddleH/2,z),height=bottom[1]-top[1];
 // Tall soft spill, then the smaller bright core; no hard luminous outline.
 lightPool(g,center[0],center[1],51,height*.73+8,boost?.27:.14,x<0?'78,192,255':'255,160,56');
 lightPool(g,center[0],center[1],24,height*.65+6,boost?.39:.22,x<0?'158,233,255':'255,221,146');
}
function box(g,x,y,z,w,h,d,color,r=[0,0,0],wood=false,outline=false,paddle=false){
 const pts=boxPoints(x,y,z,w,h,d,r);
 const polygons=faces.map((f,i)=>({p:f.map(j=>pts[j]),i})).sort((a,b)=>b.p.reduce((n,p)=>n+p[2],0)-a.p.reduce((n,p)=>n+p[2],0));
 for(const {p,i} of polygons){
   const a=p[0],b=p[1],c=p[2],u=b.map((v,j)=>v-a[j]),v=c.map((v,j)=>v-a[j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],mag=Math.hypot(...n)||1;
   const center=p.reduce((sum,q)=>sum.map((v,j)=>v+q[j]/4),[0,0,0]),toCamera=[-center[0],VIEW.eye-center[1],-VIEW.depth-center[2]];
   if(n.reduce((q,v,j)=>q+v*toCamera[j],0)<=0)continue;
   // Warm front-left soft source, dark side walls and contact-facing underside.
   const light=clamp((n[0]*-.53+n[1]*.47+n[2]*-.70)/mag,0,1),shade=.22+light*.99;
   const pp=p.map(q=>proj(...q)),isLit=paddle&&((x<0&&i===5)||(x>0&&i===4));
   if(wood){
     const texture=paddle?(isLit?materials.lit:materials.metal):materials.ply;
     poly(g,pp,paddle?(isLit?'#e7d3ab':'#4a473d'):'#b89a67');
     texFace(g,pp,texture);
     const f=paddle?(isLit?1.06:.48+shade*.30):shade;
     poly(g,pp,f<1?'rgba(7,8,6,'+(1-f)+')':'rgba(255,237,191,'+Math.min(.16,(f-1)*.5)+')');
     // Directional edge highlights / aged corners, no glowing outline on the wood.
     for(let e=0;e<4;e++)line(g,pp[e],pp[(e+1)%4],e===0||e===3?(isLit?'#fff2d2d0':'#eddbac85'):'#161711b0',isLit?.9:.58);
     if(outline&&!paddle){
       // The prim retains physical shading, with a worn identification stripe and inset panel.
       const q=(a,b)=>bilerp(pp,a,b);
       poly(g,[q(.04,.13),q(.96,.13),q(.96,.24),q(.04,.24)],'rgba(56,56,105,.48)');
       poly(g,[q(.04,.15),q(.96,.15),q(.96,.18),q(.04,.18)],'rgba(251,175,42,.80)');
       poly(g,[q(.41,.44),q(.69,.44),q(.69,.68),q(.41,.68)],'rgba(38,42,59,.52)','#ead6aa95',.5);
       poly(g,pp,null,'#ead8a680',.75);
     }else if(paddle&&isLit){
       const q=(a,b)=>bilerp(pp,a,b),rgb=x<0?'63,186,251':'255,169,51';
       poly(g,[q(.08,.03),q(.92,.03),q(.92,.97),q(.08,.97)],'rgba('+rgb+',.18)');
       for(const t of [.07,.90])poly(g,[q(.06,t),q(.94,t),q(.94,t+.025),q(.06,t+.025)],'rgba('+rgb+',.68)');
     }
   }else{poly(g,pp,tint(color,shade),null);}
 }
}
function hull(points){
 const p=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
 const lo=[],hi=[];for(const q of p){while(lo.length>=2&&cross(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q);}
 for(let i=p.length-1;i>=0;i--){const q=p[i];while(hi.length>=2&&cross(hi[hi.length-2],hi[hi.length-1],q)<=0)hi.pop();hi.push(q);}return lo.slice(0,-1).concat(hi.slice(0,-1));
}
function shadow(g,x,y,z,w,h,d,r,opacity=.83){
 const vertices=boxPoints(x,y,z,w,h,d,r);
 const points=vertices.map(p=>{const f=KEY.y/Math.max(2,KEY.y-p[1]);return proj(KEY.x+(p[0]-KEY.x)*f,0,KEY.z+(p[2]-KEY.z)*f);});
 const shape=hull(points);if(shape.length<3)return;
 const cy=Math.min(H+80,Math.max(0,shape.reduce((a,p)=>a+p[1],0)/shape.length));
 if(cy<330)return;
 g.save();g.shadowColor='rgba(0,0,0,.56)';g.shadowBlur=4;poly(g,shape,'rgba(1,2,1,'+opacity+')');g.restore();
}
const bg=document.createElement('canvas');bg.width=W;bg.height=H;const g=bg.getContext('2d');
function makeBackground(){
 const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#060718');sky.addColorStop(.62,'#0d1025');sky.addColorStop(1,'#070914');g.fillStyle=sky;g.fillRect(0,0,W,H);
 // Chamber back edges are only faint construction lines.
 const wall=[proj(-16,0,17),proj(16,0,17),proj(16,15,17),proj(-16,15,17)];poly(g,wall,'#080b20','#394570',.65);
 line(g,wall[3],[-20,-30],'#343c65',.65);line(g,wall[2],[W+20,-30],'#343c65',.65);line(g,wall[0],[0,H],'#263153',.65);line(g,wall[1],[W,H],'#263153',.65);
 // Perspective floor, with warm pool of light and faint grid.
 const floor=[proj(-70,0,-11),proj(70,0,-11),proj(70,0,120),proj(-70,0,120)];g.save();g.beginPath();floor.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();
 // Tile-local stone material, projected to the floor in perspective.
 g.fillStyle='#171b31';g.fillRect(0,0,W,H);
 for(let z=-11;z<54;z+=2.8)for(let x=-45;x<45;x+=2.8){
   const q=[proj(x,0,z),proj(x+2.8,0,z),proj(x+2.8,0,z+2.8),proj(x,0,z+2.8)];
   if(Math.max(...q.map(p=>p[0]))<0||Math.min(...q.map(p=>p[0]))>W||Math.min(...q.map(p=>p[1]))>H)continue;
   texFace(g,q,materials.stone);
   const v=(hash2(Math.floor(x*10),Math.floor(z*10))-.5)*.13;poly(g,q,v<0?'rgba(1,1,0,'+(-v)+')':'rgba(155,185,242,'+v*.22+')');
 }
 const pool=g.createRadialGradient(W*.49,H*.86,11,W*.49,H*.87,W*.61);
 pool.addColorStop(0,'rgba(9,9,7,.04)');pool.addColorStop(.41,'rgba(8,8,6,.18)');pool.addColorStop(1,'rgba(4,5,3,.80)');
 g.fillStyle=pool;g.fillRect(0,0,W,H);
 for(let i=0;i<12000;i++){const x=rand()*W,y=rand()*H;g.fillStyle=rand()<.55?'rgba(0,0,0,.09)':'rgba(155,185,242,.033)';g.fillRect(x,y,rand()*2+.3,rand()*1.9+.3);}
 for(let x=-44;x<=44;x+=2.8){line(g,proj(x,0,-11),proj(x,0,12),'#8c88754a',.7);line(g,proj(x,0,12),proj(x,0,62),'#8c887522',.58);}
 for(let z=-11;z<=62;z+=2.8+Math.max(0,z)*.085)line(g,proj(-70,0,z),proj(70,0,z),z<12?'#8c88754a':'#8c887522',.7);
 quad(g,5,-3,7.3,-.7,0,'#b579255c','#daa75585',.7);const fog=g.createLinearGradient(0,344,0,434);fog.addColorStop(0,'rgba(8,11,29,1)');fog.addColorStop(.4,'rgba(8,11,29,.74)');fog.addColorStop(1,'rgba(8,11,29,0)');g.fillStyle=fog;g.fillRect(0,344,W,90);g.restore();
 // Minimal playable plane outline; intentionally no bright arcade court paint.
 const left=-C.halfX,right=C.halfX,top=gameHeight(-C.halfZ),bottom=gameHeight(C.halfZ);
 const frame=[proj(left,top,0),proj(right,top,0),proj(right,bottom,0),proj(left,bottom,0)];
 poly(g,frame,null,'#698bb996',.88);
 for(const z of [-C.halfZ,C.halfZ]){const y=gameHeight(z);line(g,proj(-C.halfX,y,0),proj(C.halfX,y,0),'#7188ca70',.95);}
 const v=g.createRadialGradient(W*.50,H*.48,H*.12,W*.50,H*.48,W*.69);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.28)');g.fillStyle=v;g.fillRect(0,0,W,H);
}
// Distinct chamber construction: quiet architectural panels and blue floor divisions.
makeBackground();
 const mediaBg=document.createElement('canvas');mediaBg.width=W;mediaBg.height=H;
 const mg=mediaBg.getContext('2d');mg.drawImage(bg,0,0);mg.globalCompositeOperation='destination-in';
 const mask=mg.createLinearGradient(0,0,0,H);mask.addColorStop(0,'rgba(0,0,0,.22)');mask.addColorStop(.55,'rgba(0,0,0,.22)');mask.addColorStop(.75,'rgba(0,0,0,.64)');mask.addColorStop(1,'rgba(0,0,0,.90)');
 mg.fillStyle=mask;mg.fillRect(0,0,W,H);mg.globalCompositeOperation='source-over';
 const Harm=window.PrimHarmonic,Strike=window.PrimStrike,CM=window.PrimCollisionMusic,Integrity=window.PrimIntegrity;
let intensityLevel=.42,returnFeedback='TRACK THE PRIM',returnFeedbackUntil=0;
let harmonicEnabled=true,integrity=100,warpAge=Infinity,missGhost=null,collisionText='AWAITING COLLISION',revision=1,lastClockSource=null,lastClockTime=null,settings={bpm:123,offset:0,cues:[],beats:[],transients:[],grid:true,energy:null,energyHz:20,intensityMap:null,intensityHz:5},lastWarpRate=1,integrityGain=1;
const LAB_START=138;let practiceMode=false,practiceSeek=false;
const collisionLab=()=>harmonicEnabled&&!!settings.collisionMap;
const impulseRings=[];let cubePulse=0,beatPulse=0,attackPulse=0,bodyPulse=0;
function configureTrack(track){
 settings={collisionMap:track.percussion?CM.prepare(track.percussion):null,bpm:clamp(Number(track.bpm)||123,55,200),offset:clamp(Number(track.offset)||0,0,3600),cues:Harm.parseCues((track.cues||[]).join(',')),beats:(track.beats||[]).filter(Number.isFinite).sort((a,b)=>a-b).slice(0,4096),transients:(track.transients||[]).filter(Number.isFinite).sort((a,b)=>a-b).slice(0,4096),grid:track.grid!==false,energy:null,energyHz:Number(track.energyHz)||20,intensityMap:null,intensityHz:track.intensityHz||5};
 if(track.energy){try{const raw=atob(track.energy),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);settings.energy=bytes;}catch{}}
 if(track.intensity){try{settings.intensityMap=Uint8Array.from(atob(track.intensity),c=>c.charCodeAt(0));}catch{}}
 settings.integrityMap=Integrity.timeline(settings);revision++;
}
function trackSource(){return screen==='match'&&activeElement&&!activeElement.paused&&!activeElement.ended&&activeElement.readyState>=2&&Number.isFinite(activeElement.currentTime)?activeElement:null;}
function setRate(rate){
 for(const el of [video,music]){try{el.preservesPitch=false;if('webkitPreservesPitch' in el)el.webkitPreservesPitch=false;if(Math.abs((el.playbackRate||1)-rate)>.008)el.playbackRate=rate;}catch{}}
 lastWarpRate=rate;
}
function clearHarmonic(){
 intensityLevel=.42;returnFeedback='TRACK THE PRIM';returnFeedbackUntil=0;integrity=100;warpAge=Infinity;missGhost=null;collisionText='AWAITING COLLISION';revision++;lastClockSource=null;lastClockTime=null;impulseRings.length=0;cubePulse=beatPulse=attackPulse=bodyPulse=0;integrityGain=1;setRate(1);if(activeElement)try{activeElement.volume=volume;}catch{}
}
function updateWarp(dt){
 if(screen!=='match'||!['serve','play'].includes(s.phase)||buffering)return;
 if(!harmonicEnabled){if(lastWarpRate!==1)setRate(1);return;}
 if(warpAge<1.38)warpAge+=dt;
 const source=trackSource(),clock=source?.currentTime??0,fx=Integrity.audio(integrity,warpAge,clock,settings.integrityMap);
 setRate(fx.rate);
 integrityGain+=(fx.gain-integrityGain)*Math.min(1,dt*22);
 if(source)try{const target=clamp(volume*integrityGain,0,1);if(Math.abs(source.volume-target)>.002)source.volume=target;}catch{}
}
function rhythmForStep(now,backlog){
 const el=trackSource(),rate=el?(Number(el.playbackRate)||1):1;
 let time=el?Math.max(0,el.currentTime-backlog*rate):s.elapsed;
 // Track switches, seek/loop, and large timeline jumps invalidate the current plan.
 if(el!==lastClockSource||(lastClockTime!==null&&Math.abs(time-lastClockTime)>0.24)){revision++;lastClockSource=el;}
 lastClockTime=time;
 return {enabled:harmonicEnabled,time,rate,revision,collisionMap:settings.collisionMap,bpm:settings.bpm,offset:settings.offset,cues:settings.cues,beats:settings.beats,transients:settings.transients,grid:settings.grid,intensityMap:settings.intensityMap,intensityHz:settings.intensityHz,energy:settings.energy,energyHz:settings.energyHz};
}
let bands={low:0,attack:0,body:0,pulse:0,density:0,drive:0};
function sampleReactivity(){
 if(!harmonicEnabled||s.phase==='ready'){beatPulse=attackPulse=bodyPulse=0;bands={low:0,attack:0,body:0,pulse:0,density:0,drive:0};return;}
 const el=trackSource(),time=el?el.currentTime:s.elapsed;
 bands=Harm.spectrum({...settings,time});intensityLevel=Harm.hasSpectrum(settings)?bands.drive:Harm.energyAt({...settings,time});
 beatPulse=clamp(bands.low*.73+bands.pulse*.27,0,1);attackPulse=clamp(Math.max(bands.pulse,bands.attack*.86),0,1);bodyPulse=bands.body;
}
function drawSpectrum(){
 if(!harmonicEnabled)return;
 const bars=[['LOW',bands.low,'#87c8ff'],['ATTACK',bands.attack,'#fdc27a'],['BODY',bands.body,'#bda9ff']];
 ctx.save();ctx.font='bold 12px monospace';ctx.textAlign='left';
 bars.forEach(([label,value,color],i)=>{const x=W/2-198+i*132,y=H-47;ctx.fillStyle='#070e19b8';ctx.fillRect(x,y,124,26);ctx.fillStyle=color;ctx.fillText(label,x+4,y+11);for(let j=0;j<18;j++){ctx.globalAlpha=j<value*18?.9:.12;ctx.fillRect(x+4+j*6.5,y+16,5,6);}ctx.globalAlpha=1;});ctx.restore();
}
const griefFX=$('orbit-grief-atlas');
/*__KINETIC_FX__*/
/*__IMPACT_FX__*/
function griefSprite(index,x,y,w,h,alpha=1){
 return atlasSprite(griefFX,4,2,index,x,y,w,h,alpha);
}
function drawPickup(){if(s.power.pickup)ImpactFX.pickup(s.power.pickup);}
function drawPowerReadout(){
 const a=s.power.active;if(!a)return;
 const spec=Power.spec[a.kind],p=s.paddles[a.target],x=a.target===0?-C.paddleX:C.paddleX,center=proj(x,gameHeight(p.z),0);
 ctx.save();ctx.strokeStyle=spec.color;ctx.fillStyle=spec.color;ctx.font='bold 14px monospace';ctx.textAlign=a.target===0?'left':'right';
 if(a.kind==='phantom'){
  const top=proj(x,gameHeight(p.z-game.half(a.target)),0),bottom=proj(x,gameHeight(p.z-game.half(a.target)*.55),0);
  ctx.shadowColor=spec.color;ctx.shadowBlur=9;ctx.lineWidth=5;line(ctx,top,bottom,spec.color,5);ctx.shadowBlur=0;
  ctx.fillText('TOP EDGE ONLY',center[0]+(a.target===0?18:-18),top[1]-9);
 }
 if(a.kind==='precision'&&!s.precision)ctx.fillText('CATCH ARMED',center[0]+(a.target===0?20:-20),center[1]-game.half(a.target)*VIEW.sy-8);
 if(a.kind==='invert')ctx.fillText('↑ = ↓   ↓ = ↑',center[0]+(a.target===0?20:-20),center[1]-game.half(a.target)*VIEW.sy-8);
 const b=s.balls[0];if(b&&(a.kind==='multi'||a.kind==='phantom')){
  const q=proj(b.x,gameHeight(b.z),0);ctx.globalAlpha=.95;ctx.lineWidth=2;ctx.strokeRect(q[0]-24,q[1]-24,48,48);ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText(a.kind==='multi'?'REAL':'PHANTOM',q[0],q[1]-31);
 }
 ctx.restore();
}
function impactPing(e){
 const lock=e.synced?1:.55;
 cubePulse=Math.max(cubePulse,lock);
 if(impulseRings.length>=8)impulseRings.shift();
 impulseRings.push({x:e.x,z:e.z,kind:e.type,age:0,lock,energy:intensityLevel,wood:!!e.percussion&&e.cue==='WOOD'});
}
const orbitFX=$('orbit-fx-atlas');
function atlasSprite(sheet,cols,rows,index,x,y,w,h,alpha=1,blend='source-over'){
 if(!sheet?.complete||!sheet.naturalWidth||!sheet.naturalHeight||index<0||index>=cols*rows)return false;
 const cw=sheet.naturalWidth/cols,ch=sheet.naturalHeight/rows,sx=Math.round((index%cols)*cw),sy=Math.round(Math.floor(index/cols)*ch),ex=Math.round((index%cols+1)*cw),ey=Math.round((Math.floor(index/cols)+1)*ch);
 ctx.save();ctx.globalAlpha*=alpha;ctx.globalCompositeOperation=blend;
 try{ctx.drawImage(sheet,sx,sy,ex-sx,ey-sy,x-w/2,y-h/2,w,h);}catch{ctx.restore();return false;}
 ctx.restore();return true;
}
function orbitSprite(index,x,y,w,h,alpha=1,blend='source-over'){return atlasSprite(orbitFX,4,3,index,x,y,w,h,alpha,blend);}
// A read-only musical light system, rendered below the actual paddles and ball.
function drawOrbitCourt(){
 const a=beatPulse,b=attackPulse,v=intensityLevel,active=s.phase==='play'||s.phase==='serve',level=active?(.14+a*.30+b*.12+v*.11):.12;
 ctx.save();
 for(const z of [-C.halfZ,C.halfZ]){
  const y=gameHeight(z),L=proj(-C.halfX,y,0),R=proj(C.halfX,y,0);
  ctx.globalAlpha=level;ctx.shadowColor='#508cfc';ctx.shadowBlur=7+a*14;line(ctx,L,R,'#9cc5ff',1+a*1.1);ctx.shadowBlur=0;
  for(let i=0;i<16;i++){const t=i/16,start=L[0]+t*(R[0]-L[0]),end=start+(R[0]-L[0])*.043,bright=(i%4===0?.6:.25)+a*.28+v*.1;
   ctx.globalAlpha=clamp(level*bright,0,1);line(ctx,[start,L[1]+(z<0?-8:8)],[end,L[1]+(z<0?-8:8)],i%4===0?'#ffc465':'#92bcff',3);}
 }
 // Thin colored goal markings, with floor-level perspective cast.
 for(let i=0;i<2;i++){
   const x=i===0?-C.paddleX:C.paddleX,c=i===0?'#77d9ff':'#ffc066';
   ctx.globalAlpha=.27+level*.48;line(ctx,proj(x,0,-4.8),proj(x,0,8.2),c,2.2);
   ctx.globalAlpha=.08+a*.08;quad(ctx,x-0.48,-4.8,x+.48,8.2,0,c);
 }
 ctx.restore();
}
function drawPings(dt){
 for(let i=impulseRings.length-1;i>=0;i--){
  const p=impulseRings[i];p.age+=dt;if(p.age>.48){impulseRings.splice(i,1);continue;}
  const pos=proj(p.x,gameHeight(p.z),0),f=p.age/.48,alpha=(1-f)*(1-f)*p.lock;
  // Each real collision emits its own short sprite, timed from the actual event.
  const isWall=p.kind==='wall',r=48+f*(133+p.energy*32);
  orbitSprite(isWall?0:1,pos[0],pos[1],r,isWall?r*.65:r,alpha*.88,'screen');
  if(p.lock>.9&&f<.5)orbitSprite(3,pos[0],pos[1],r*.65,r*.65,alpha*.65,'screen');
  ctx.save();ctx.globalAlpha=alpha*.72;ctx.strokeStyle=p.wood?'#f7ce83':isWall?'#91dcff':'#ffcf78';ctx.lineWidth=p.wood?2.5:1.25;ctx.shadowColor=p.wood?'#eeb566':isWall?'#8be0ff':'#ffd78b';ctx.shadowBlur=8;
  // Two sharp, expanding geometry rings make the contact read like a synth trigger.
  for(let k=0;k<2;k++){const radius=8+f*(76+p.energy*42)+k*11;ctx.beginPath();ctx.ellipse(pos[0],pos[1],radius,p.kind==='wall'?radius*.27:radius*.68,0,0,2*Math.PI);ctx.stroke();}
  ctx.globalAlpha=alpha*.65;ctx.lineWidth=2;
  if(p.kind==='wall')line(ctx,[pos[0]-35-f*55,pos[1]],[pos[0]+35+f*55,pos[1]],'#f1d49b',2);
  else line(ctx,[pos[0],pos[1]-30-f*37],[pos[0],pos[1]+30+f*37],'#f1d49b',2);
  ctx.restore();
 }
}
function receiving(){
 const b=s.balls[0],source=trackSource();if(!harmonicEnabled||s.precision||s.phase!=='play'||!b||!source||buffering)return null;
 const rate=Number(source.playbackRate)||1,clock=source.currentTime,pending=b.pendingStrike;
 if(pending&&pending.revision===revision&&s.elapsed<=pending.expires){
  const until=(pending.cueTime-clock)/pending.rate;
  if(until>=-Strike.W.late&&until<=Strike.W.early)return {side:pending.side,time:0,z:pending.z,aligned:true,cue:true,until,open:true,armed:false,late:true};
 }
 const imp=Harm.nextImpact(b,C,.001);if(!imp||imp.side!=='paddle')return null;
 const side=b.vx<0?0:1;if(side===1&&s.mode==='bot')return null;
 const plan=b.rhythmPlan,cue=b.rhythmRevision===revision&&Strike.realCue(plan)&&plan.side==='paddle',until=cue?(plan.target-clock)/rate:Infinity;
 const z=b.z+b.vz*imp.time,aligned=Math.abs(z-s.paddles[side].z)<=game.half(side)+C.ball*.7&&(!s.power.active||s.power.active.kind!=='phantom'||s.power.active.target!==side||(z-s.paddles[side].z)/game.half(side)<=-.55);
 return {side,time:imp.time,z,aligned,cue,until,open:cue&&until<=Strike.W.early&&until>=-Strike.W.late&&imp.time<=Strike.W.contact,armed:!!b.strikeAttempt,late:false};
}
function drawInterceptCue(){
 const r=receiving();if(!r||r.time>Strike.W.approach)return;
 const f=1-clamp(r.time/Strike.W.approach,0,1),p=proj(r.side===0?-C.paddleX:C.paddleX,gameHeight(r.z),0),ready=r.open&&r.aligned&&!r.armed;
 orbitSprite(ready?3:2,p[0],p[1],48+(1-f)*58,48+(1-f)*58,ready?.90:.46,'screen');
 ctx.save();ctx.strokeStyle=ready?'#fff4ae':r.armed?'#b7a4ff':r.aligned?'#83ccff':'#ff9c61';ctx.globalAlpha=r.open||r.armed?.96:.63;ctx.lineWidth=ready?3:1.6;
 ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=ready?18:3;
 ctx.beginPath();ctx.arc(p[0],p[1],12+(1-f)*42,0,2*Math.PI);ctx.stroke();
 ctx.beginPath();ctx.arc(p[0],p[1],17,-Math.PI/2,-Math.PI/2+Math.PI*2*f);ctx.stroke();
 ctx.globalAlpha=1;ctx.fillStyle=ctx.strokeStyle;ctx.font='bold 15px monospace';ctx.textAlign=r.side===0?'left':'right';
 const label=r.armed?'STRIKE ARMED':!r.aligned?'ALIGN PADDLE':!r.cue?'FREE RETURN':r.open?'STRIKE NOW':'STRIKE IN '+Math.max(0,Math.ceil((r.until-Strike.W.early)*1000))+' ms';
 ctx.fillText(label,p[0]+(r.side===0?25:-25),p[1]-23);ctx.restore();
}
function strikeInput(side){
 if(!canAdvance()||s.phase!=='play'||mediaEditing)return false;
 const el=trackSource();if(!el)return false;
 const args={...settings,enabled:harmonicEnabled,time:el.currentTime,rate:Number(el.playbackRate)||1,revision};
 const accepted=s.precision?game.releasePrecision(side,args):harmonicEnabled?game.strike(side,args):false;
 events();return accepted;
}
function syncStrikeDeck(r){
 const deck=$('strike-deck'),side2=$('strike-side2'),spikeDeck=$('spike-deck');spikeDeck.hidden=!harmonicEnabled;$('spike-side2').hidden=s.mode!=='local';if(deck.hidden===harmonicEnabled)deck.hidden=!harmonicEnabled;if(side2.hidden===(s.mode==='local'))side2.hidden=s.mode!=='local';
 for(let i=0;i<2;i++){
  const stat=s.strikes[i],n=i+1,button=$(i===0?'strike-p1':'strike-p2'),active=r?.side===i&&r.open&&r.aligned&&!r.armed,disabled=!harmonicEnabled||!canAdvance()||s.phase!=='play';
  const put=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value;};
  const a=s.arcade[i],charge=a.spike/60*100,charged=a.spike>=60;put('spike-label-'+n,charged?'SPIKE READY':Math.round(a.spike/60*100)+'%');const fill=$('spike-fill-'+n);fill.style.width=Math.min(100,charge)+'%';fill.dataset.ready=String(charged);
  put('resonance-'+n,Math.round(stat.resonance)+'%');const bar=$('resonance-bar-'+n),width=stat.resonance+'%';if(bar.style.width!==width)bar.style.width=width;
  put('strike-combo-'+n,stat.combo+'× · '+(stat.opportunities?Math.round(stat.hits/stat.opportunities*100)+'% HIT':'— HIT'));
  const delta=stat.lastDelta||0,grade=stat.last==='READY'?'READY':stat.last+(delta?' '+(delta>0?'+':'')+delta+'%':'');
  put('strike-grade-'+n,active?(charged?'SPIKE NOW':'STRIKE NOW'):r?.side===i&&r.armed?'ARMED':grade);
  const gradeEl=$('strike-grade-'+n),good=String(active||delta>0);if(gradeEl.dataset.good!==good)gradeEl.dataset.good=good;
  if(button.disabled!==disabled)button.disabled=disabled;const flag=String(!!active);if(button.dataset.open!==flag)button.dataset.open=flag;
 }
}
function harmonicStatus(){
 const r=receiving(),open=!!(r?.open&&r.aligned&&!r.armed);
 $('intensity-number').textContent=harmonicEnabled?Math.round(intensityLevel*100)+'% · '+Math.hypot(s.balls[0]?.vx||0,s.balls[0]?.vz||0).toFixed(1)+' u/s':'CLASSIC';
 $('intensity-bar').style.width=(harmonicEnabled?intensityLevel*100:0)+'%';
 $('rhythm-strike').textContent=s.precision?'PRECISION / AIM & RELEASE':!harmonicEnabled?'CLASSIC RETURN':r?.armed?'STRIKE ARMED':open?'STRIKE NOW':s.elapsed<returnFeedbackUntil?returnFeedback:r&&r.time<.85?(r.cue?'WAIT FOR CUE':'FREE RETURN'):'TRACK THE PRIM';
 $('rhythm-strike').dataset.open=String(open); 
 $('harmonic-clock').textContent=collisionLab()?'COLLISION LAB / '+(integrity<50?'SIGNAL DEGRADED':integrity<80?'RECONSTRUCTING':'PERCUSSION SYNC'):harmonicEnabled?'SPECTRAL / '+(integrity<50?'SIGNAL DEGRADED':integrity<80?'RECONSTRUCTING':Harm.hasSpectrum(settings)?'LOW · ATTACK · BODY':'ACCENT MAP'):'CLASSIC MODE';
 const p=s.balls[0]?.rhythmPlan,clock=trackSource()?.currentTime??s.elapsed;
 $('harmonic-collision').textContent=harmonicEnabled?(p&&s.phase==='play'?collisionText+' · NEXT '+p.kind+' '+Math.max(0,p.target-clock).toFixed(2)+'s':collisionText):'STANDARD PHYSICS';
 $('integrity-number').textContent=Math.round(integrity)+'%';$('integrity-bar').style.width=integrity+'%';$('integrity-bar').style.background=integrity<35?'#f86f97':integrity<65?'#efa751':'#a2e69a';
 $('arena-beat').value=harmonicEnabled?beatPulse:0;
}
const trail=[];let trailClock=0;
function addSparks(x,z){for(let i=0;i<7;i++){if(sparks.length>=56)sparks.shift();sparks.push({x,z,y:.65,vx:(rand()-.5)*6,vz:(rand()-.5)*6,vy:rand()*3+.5,life:.35+rand()*.28});}}
// New bitmap sprites: 4 intentionally degraded texture fragments, shared by both
// random regional particle interference and the targeted emitter pickup.
function particleBurst(side=null){while(particles.length<(side===null?32:20)){particles.push({side,x:side===null?rand()*W:(side===0?0:W/2)+rand()*W/2,y:rand()*H,size:65+rand()*100,vx:(rand()-.5)*75,vy:(rand()-.5)*62,phase:rand()*6.28,spin:(rand()-.5)*1.5,age:0,life:2.4+rand()*2.2,k:Math.floor(rand()*4)});}}
const staleBuffer=document.createElement('canvas');staleBuffer.width=300;staleBuffer.height=156;const staleCtx=staleBuffer.getContext('2d');let staleAt=-100;
const artifactBuffer=document.createElement('canvas');artifactBuffer.width=W;artifactBuffer.height=H;const artifactCtx=artifactBuffer.getContext('2d');
let artifactGate=-1,artifactBands=[],artifactBlocks=[];
function drawArtifacts(){
 const damage=harmonicEnabled?(100-integrity)/100:0,warp=harmonicEnabled&&warpAge<1.38;
 const ordinary=!!s.event&&s.phase==='play'&&s.event!=='mega';
 if(!ordinary&&!warp&&damage<.18)return;
 if(s.phase==='ready')return;
 // Discrete, short corruption bursts. A low duty cycle avoids a strobe or total loss of view.
 const clock=warp?warpAge:ordinary?Math.max(0,({lag:3.6,grief:5.2,error:5}[s.event]||0)-s.eventLeft):s.elapsed,gate=Math.floor(clock*(damage>.60?2:4)),phase=clock*4-Math.floor(clock*4);
 if(!warp&&damage<.44&&(phase>.56&&s.event!=='grief'||s.event==='grief'&&phase>.32))return;
 if(gate!==artifactGate){
  artifactGate=gate;artifactBands=[];artifactBlocks=[];
  const count=Math.min(6,Math.max(warp?5:0,ordinary?(s.event==='lag'?6:s.event==='error'?3:2):1,Math.ceil(damage*6)));
  // Anchor the first three tears to visible scene geometry, including the cube.
  const targets=[s.balls[0]?proj(s.balls[0].x,gameHeight(s.balls[0].z),0):[W/2,H/2],proj(-C.paddleX,gameHeight(s.paddles[0].z),0),proj(C.paddleX,gameHeight(s.paddles[1].z),0)];
  for(let i=0;i<count;i++){
   const a=targets[i],h=8+Math.floor(rand()*(19+damage*18)),shift=(rand()<.5?-1:1)*(24+Math.floor(rand()*(78+damage*55)));
   const y=a?clamp(Math.floor(a[1]-h/2+(rand()-.5)*22),0,H-h):Math.floor(rand()*(H-h));
   const x=a?clamp(Math.floor(a[0]-65-rand()*90),0,W-140):Math.floor(rand()*W*.27),w=Math.min(W-x,a?140+Math.floor(rand()*170):Math.floor(W*(.35+rand()*.58)));
   artifactBands.push({x,y,w,h,shift,i});
  }
  for(let i=0;i<4;i++){const x=Math.floor(rand()*W/12)*12,y=Math.floor(rand()*H/8)*8,w=12+Math.floor(rand()*6)*12,h=4+Math.floor(rand()*5)*4;artifactBlocks.push({x,y,w,h,i});}
 }
 artifactCtx.clearRect(0,0,W,H);artifactCtx.drawImage(cv,0,0);
 for(const {x,y,w,h,shift,i} of artifactBands){ctx.save();ctx.globalAlpha=.76;ctx.fillStyle='#11120e';ctx.fillRect(x,y,w,h);ctx.globalAlpha=.91;ctx.drawImage(artifactBuffer,x,y,w,h,x+shift,y,w,h);ctx.globalAlpha=.22;ctx.fillStyle=i%2?'#ab427d':'#437fc0';ctx.fillRect(x+shift,y,w,h);ctx.restore();}
 for(const {x,y,w,h,i} of artifactBlocks){ctx.globalAlpha=.42;ctx.fillStyle=i%3===0?'#c66aba':'#21294f';ctx.fillRect(x,y,w,h);}ctx.globalAlpha=1;
 // Small atlas fragments are anchored to the existing corruption bands: no new strobe.
 for(const band of artifactBands.slice(0,2))orbitSprite(band.i%2?6:4,clamp(band.x+band.shift+band.w*.5,45,W-45),band.y+band.h*.5,Math.min(160,band.w*.85),38+damage*30,.24+damage*.20,'screen');
}
function draw(dt){
 ImpactFX.update(dt);ctx.clearRect(0,0,W,H);ctx.drawImage(mediaActive?mediaBg:bg,0,0);sampleReactivity();cubePulse=Math.max(0,cubePulse-dt*3.4);const damage=harmonicEnabled?(100-integrity)/100:0;
 drawOrbitCourt();drawSpectrum();drawPickup();
 const ready=s.phase==='ready',live=s.phase==='play';
 const main=s.balls[0];
 if(!live&&s.phase!=='pause'){trail.length=0;trailClock=0;}
 if(s.precision){trail.length=0;trailClock=0;}
 if(live&&main&&!s.precision){trailClock+=dt;if(trailClock>=.038){trailClock%=.038;trail.push({x:main.x,z:main.z,rx:main.rx,ry:main.ry,rz:main.rz});if(trail.length>7)trail.shift();}}
 // A slightly larger title-screen still previews the reference composition.
 const intro=ready?{x:1.25,z:-.48,rx:.40,ry:-.49,rz:-.29,main:true}:null;
 const bodies=ready?[intro]:s.balls;
 // Paddles cast light into the small floor pool. Actual projected silhouettes
 // stretch outward from the chamber's overhead key source.
 for(let i=0;i<2;i++){
  const p=s.paddles[i],x=i===0?-C.paddleX:C.paddleX,z=ready?(i===0?.1:1.75):p.z,h=ready?(i===0?6.4:5.9):game.half(i)*2,gy=gameHeight(z),r=[0,i===0?(ready?.29:.22):-(ready?.29:.22),0],depth=ready?1.31:.70;
  const f=proj(x,0,-.3),distance=Math.max(.1,gy-h/2);
  lightPool(ctx,f[0],f[1],105/(1+distance*.11),26+distance*6,(.13+beatPulse*.28+attackPulse*.12+bodyPulse*.045+intensityLevel*.12)/(1+distance*.17));
  shadow(ctx,x+(damage>.52?(i?-1:1)*damage*.9:0),gy,0,.54,h,depth,r,.88);
 }
 for(const b of bodies){const size=ready?2.65:(C.ball*2)*(1+(b.main?beatPulse*.10+cubePulse*.10:0));shadow(ctx,b.x,gameHeight(b.z),0,size,size,size,[b.rx,b.ry,b.rz],b.main?.91:.35);}
 // Fading cuboid afterimages show motion without adding scoring objects.
 const ghosts=ready?Array.from({length:8},(_,i)=>({x:-7.5+i*1.08,z:2.4-2.65*(i/7),rx:.1+i*.042,ry:-.15-i*.049,rz:.1-i*.047})):trail;
 if(!ready)KineticFX.ribbon(ghosts,main);
 if(ready)for(let i=0;i<ghosts.length;i++){const b=ghosts[i];ctx.save();ctx.globalAlpha=.022+(i/Math.max(1,ghosts.length-1))*(.17+attackPulse*.23+cubePulse*.13+intensityLevel*.17);const size=ready?2.65:.81;box(ctx,b.x,gameHeight(b.z),.12,size,size,size,'#819dd0',[b.rx,b.ry,b.rz],false);ctx.restore();}
 for(let i=0;i<2;i++){
  const p=s.paddles[i],x=i===0?-C.paddleX:C.paddleX,z=ready?(i===0?.1:1.75):p.z,h=ready?(i===0?6.4:5.9):game.half(i)*2,base=i===0?'#e0d0aa':'#dec499',depth=ready?1.31:.70,yaw=i===0?(ready?.29:.22):-(ready?.29:.22);
  if(damage>.50){ctx.save();ctx.globalAlpha=.10+damage*.13;box(ctx,x+(i?-1:1)*.36,gameHeight(z)+Math.sin(s.elapsed*.9+i)*damage*.8,0,.54,h,depth,'#918675',[0,yaw,0],true,false,true);ctx.restore();}
  ctx.save();ctx.globalAlpha=1-damage*.38;paddleHalo(ctx,x,gameHeight(z),-.15,h,p.boost>0);ctx.restore();
  box(ctx,x,gameHeight(z),0,.54*(1-ImpactFX.kicks[i]*.24),h,depth*(1+ImpactFX.kicks[i]*.22),base,[0,yaw,0],true,p.boost>0,true);
  // A very restrained warm edge glow, not a neon effect.
  const edge=rotate(i===0?.27:-.27,0,-depth/2,[0,yaw,0]),ex=x+edge[0],ez=edge[2];const a=proj(ex,gameHeight(z)-h/2,ez),b=proj(ex,gameHeight(z)+h/2,ez);
  ctx.save();ctx.shadowBlur=16+beatPulse*35+attackPulse*15;ctx.shadowColor=i===0?'#8ad9ff':'#ffd18a';line(ctx,a,b,i===0?'#dbf8ffdf':'#fff1cbdf',1.5+beatPulse*1.9);ctx.restore();
 }
 for(const b of bodies){ctx.save();if(!b.main)ctx.globalAlpha=.45;const pulse=b.main&&!ready?clamp(beatPulse*.45+attackPulse*.38+cubePulse*.65+bodyPulse*.08,0,1):0;const size=ready?2.65:C.ball*2*(1+pulse*.24);
 if(pulse>.12){const c=proj(b.x,gameHeight(b.z),0),r=29+pulse*27,glow=ctx.createRadialGradient(c[0],c[1],3,c[0],c[1],r);glow.addColorStop(0,'rgba(255,220,146,'+pulse*.28+')');glow.addColorStop(1,'rgba(255,220,146,0)');ctx.fillStyle=glow;ctx.fillRect(c[0]-r,c[1]-r,r*2,r*2);}
 box(ctx,b.x,gameHeight(b.z),0,size*(1-(b.main?ImpactFX.ballKick*.19:0)),size*(1+(b.main?ImpactFX.ballKick*.16:0)),size,b.main?'#d6b981':'#a8a18a',[b.rx,b.ry,b.rz],true,b.main);ctx.restore();}
 for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.life-=dt;if(p.life<=0){sparks.splice(i,1);continue;}p.x+=p.vx*dt;p.z+=p.vz*dt;p.y=Math.max(.06,p.y+p.vy*dt);p.vy-=6*dt;const [x,y]=proj(p.x,gameHeight(p.z),-.15);ctx.globalAlpha=clamp(p.life*2.2,0,1);ctx.fillStyle='#d8ff4c';poly(ctx,[[x-6,y],[x+5,y-2],[x+1,y+2]],'#d8ff4c');}ctx.globalAlpha=1;
 if(missGhost&&warpAge<1.38){ctx.save();ctx.globalAlpha=(1-warpAge/1.38)*.46;const x=clamp(missGhost.x,-C.halfX,C.halfX);for(let i=1;i<5;i++)box(ctx,x-Math.sign(missGhost.vx)*i*.36,gameHeight(clamp(missGhost.z,-C.halfZ,C.halfZ)),0,C.ball*2,C.ball*2,C.ball*2,'#aa9675',[missGhost.rx+i*.2,missGhost.ry,missGhost.rz],false);ctx.restore();}
 if(damage>.52){if(s.elapsed-staleAt>1.9){staleCtx.clearRect(0,0,300,156);staleCtx.drawImage(cv,0,0,300,156);staleAt=s.elapsed;}ctx.save();ctx.globalAlpha=.15+damage*.18;ctx.imageSmoothingEnabled=false;ctx.drawImage(staleBuffer,22,40,92,15,96,160,368,60);ctx.drawImage(staleBuffer,186,86,34,22,736,350,136,88);ctx.restore();}
 if(s.event==='grief'&&s.phase==='play'&&particles.length<18)particleBurst();
 if(s.power.active?.kind==='particle'&&s.phase==='play'&&particles.length<12)particleBurst(s.power.active.target);
 drawPings(dt);
 drawArtifacts();
 drawInterceptCue();
 for(let i=particles.length-1;i>=0;i--){
  const p=particles[i];p.life-=dt;p.age+=dt;p.vy=clamp(p.vy+dt*14,-90,90);p.phase+=p.spin*dt;if(p.life<=0){particles.splice(i,1);continue;}
  const width=p.side===null?W:W/2,left=p.side===1?W/2:0;p.x=left+((p.x-left+p.vx*dt)%width+width)%width;p.y=(p.y+p.vy*dt+H)%H;
  ctx.save();if(p.side!==null){ctx.beginPath();ctx.rect(left,0,width,H);ctx.clip();}ctx.translate(p.x,p.y);ctx.rotate(p.phase*.28+Math.sin(p.age*3)*.18);const appear=.65+.35*clamp(p.age/.22,0,1);ctx.scale(appear,appear);ctx.imageSmoothingEnabled=false;ctx.globalAlpha=Math.min(.58,p.life*.32)*clamp(p.age/.18,0,1);
  KineticFX.spam(p);ctx.restore();
 }
 drawPowerReadout();ImpactFX.active(s.power.active);ImpactFX.draw();KineticFX.precisionGuide();
}

const RecordRules=window.PrimRecords;
const storage={getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)};
let board,rankAlias='',pendingRecord=null,exhibition=false,roundExhibition=false,unlockNotice='';
function updateRecords(){
 const all=screen==='lobby',list=all?campaign.global(board):campaign.track(board,tracks[trackIndex].id);
 $('record-heading').textContent=all?'ALL-TIME / TOP FIVE':(tracks[trackIndex].displayTitle||tracks[trackIndex].title)+' / TOP FIVE';
 const rows=$('rows');rows.replaceChildren();
 $('record-storage').textContent=board.persistent?'Local campaign playtest records · not shared between visitors.':'Storage unavailable. Records last only for this session.';
 if(!list.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=6;td.textContent='No completed ranked solo scores.';tr.append(td);rows.append(tr);return;}
 list.forEach((r,i)=>{const tr=document.createElement('tr');for(const x of [String(i+1).padStart(2,'0')+' / '+r.name,r.arcade.toLocaleString(),r.won+' – '+r.conceded+' · '+(r.won>r.conceded?'WIN':'SURVIVED'),r.track+' · '+(r.mode==='rhythm'?'RHYTHM':'CLASSIC')+' · '+(r.rule==='seven'?'TO 7':'FULL TRACK'),r.mode==='rhythm'&&r.attempts?Math.round(100*RecordRules.accuracy(r))+'% ('+r.hits+'/'+r.attempts+')':'—',String(r.combo)+' / '+String(r.rally)]){const td=document.createElement('td');td.textContent=x;tr.append(td);}rows.append(tr);});
}
function toggleRecords(force){
 const open=typeof force==='boolean'?force:$('records').hidden;
 $('records').hidden=!open;for(const id of ['scores','lobby-scores'])$(id).setAttribute('aria-expanded',String(open));if(open){const disk=campaign.read(storage);if(disk.persistent)board={...campaign.merge(disk,board),persistent:board.persistent};updateRecords();try{$('records').scrollIntoView({block:'nearest'});}catch{}}
}
function setEntry(open){
 $('record-entry').hidden=!open;$('dialog').classList.toggle('entry-active',open);$('stage').classList.toggle('entry-active',open);
 for(const id of ['start','return-lobby','reset','scores','media-open','media-open-pause'])$(id).disabled=open;
}
function syncEntry(){const input=$('record-name'),valid=!!RecordRules.cleanName(input.value),invalid=!!input.value.trim()&&!valid;input.setAttribute('aria-invalid',String(invalid));$('record-name-hint').textContent=invalid?'Use 1–20 letters/numbers, spaces, dots, apostrophes, hyphens or underscores.':'';$('record-save').disabled=!valid||!pendingRecord;}
function saveWin(){
 if(recorded)return;recorded=true;
 const result=$('record-result');result.hidden=false;
 if(practiceMode||roundExhibition||!harmonicEnabled){result.textContent=practiceMode?'UNRANKED · Percussion section practice':roundExhibition?'UNRANKED · Exhibition':'UNRANKED · Classic mode';return;}
 const t=tracks[trackIndex],entry=RecordRules.fromMatch(s,{name:rankAlias||'Guest',rhythm:harmonicEnabled,track:t.displayTitle||t.title});
 if(!entry){result.textContent=s.tested?'UNRANKED · Test event or pickup used':s.mode!=='bot'?'UNRANKED · Local 2P':!s.chaos?'UNRANKED · Grief disabled':'MATCH LOST · Survive the track or win to enter a score';return;}
 unlockNotice='';const before=Campaign.highest(board.cleared);
 if(campaign.eligibleClear(entry)){board=campaign.record(storage,board,t.id,null,{clear:true});const after=Campaign.highest(board.cleared);if(after>before)unlockNotice=' · '+Campaign.labels[after-1]+' UNLOCKED';else if(board.cleared.length===Campaign.ids.length)unlockNotice=' · ALL TRACKS CLEARED';}
 pendingRecord=entry;
 result.textContent=(entry.won>entry.conceded?'MATCH WON':'TRACK SURVIVED')+unlockNotice+' · ENTER YOUR NAME';
 $('record-total').textContent=entry.arcade.toLocaleString();$('record-chain').textContent='BEST COMBO '+entry.combo+' · '+entry.won+'–'+entry.conceded;
 $('record-name').value=rankAlias==='Guest'?'':rankAlias;setEntry(true);syncEntry();
 try{$('record-name').focus({preventScroll:true});}catch{}
}
function commitRecord(e){
 e?.preventDefault?.();if(!pendingRecord)return;
 const name=RecordRules.cleanName($('record-name').value);if(!name){syncEntry();return;}
 const entry=RecordRules.clean({...pendingRecord,name});if(!entry)return;
 pendingRecord=null;rankAlias=name;$('alias').value=name;board=campaign.record(storage,board,tracks[trackIndex].id,entry);updateCampaignUI();updateRecords();setEntry(false);
 const rank=campaign.track(board,tracks[trackIndex].id).findIndex(r=>r.name.toLowerCase()===entry.name.toLowerCase()&&JSON.stringify(r)===JSON.stringify(entry));
 $('record-result').textContent=rank>=0?'TRACK TOP FIVE · #'+(rank+1)+(board.persistent?'':' · SESSION ONLY')+unlockNotice:'SCORE COMPLETE · Existing top five retained'+unlockNotice;
 toggleRecords(true);$('start').focus({preventScroll:true});
}
function skipRecord(){if(!pendingRecord)return;pendingRecord=null;setEntry(false);$('record-result').textContent='SCORE NOT SAVED'+unlockNotice;$('start').focus({preventScroll:true});}
$('record-entry').addEventListener('submit',commitRecord);
$('record-save').addEventListener('click',commitRecord);
$('record-name').addEventListener('input',syncEntry);
$('record-skip').addEventListener('click',skipRecord);
function resetInput(){keys.clear();targets.fill(null);pointers.clear();}
function status(){for(let i=0;i<2;i++){const a=s.arcade[i],n=i+1;$('arcade-score'+n).textContent=a.points.toLocaleString();$('arcade-combo'+n).textContent='×'+a.multiplier;$('arcade-combo'+n).dataset.hot=String(a.multiplier>1);$('arcade-chain'+n).textContent=a.chain+' CHAIN';}const pickup=s.power.pickup,active=s.power.active;const phases={ready:'READY TO REZ',serve:'OBJECT REZZING',play:s.precision?'PRECISION / P'+(s.precision.owner+1):'LIVE / RALLY '+String(s.rally).padStart(2,'0'),pause:'SIM PAUSED',over:'MATCH COMPLETE'};$('score1').textContent=s.score[0];$('score2').textContent=s.score[1];$('phase').textContent=buffering&&['play','serve'].includes(s.phase)?'SYNC BUFFERING':phases[s.phase];$('rally').textContent='BEST RALLY '+String(s.best).padStart(2,'0')+' · '+(s.matchRule==='track'?'FULL TRACK':'FIRST TO 7');$('match-clock').textContent=formatTime(matchClock())+' / '+formatTime(trackInfo[trackIndex].seconds);$('match-progress').value=Math.min(1,matchClock()/Math.max(1,trackInfo[trackIndex].seconds));$('charge').style.width=(s.paddles[0].streak%4*25)+'%';$('name1').textContent=rankAlias&&rankAlias!=='Guest'?rankAlias:'P1 / LOCAL';$('name2').textContent=s.mode==='bot'?'AFK BOT':'P2 / LOCAL';$('pause').disabled=!['play','serve','pause'].includes(s.phase);$('pause').textContent=s.phase==='pause'?'RESUME':'PAUSE';$('test').disabled=s.phase!=='play'||!!s.precision;$('test-pickup').disabled=s.phase!=='play'||!Number.isInteger(s.balls[0]?.lastHit)||!!(pickup||active||s.event)||Math.abs(s.balls[0]?.x||0)>3.9;$('test-precision').disabled=$('test-pickup').disabled;const hold=s.precision,release=$('precision-release'),precisionDeck=$('precision-controls');precisionDeck.hidden=!hold;release.disabled=!hold||!(s.phase==='play'&&canAdvance())||hold.owner===1&&s.mode==='bot';if(hold)$('precision-label').textContent='P'+(hold.owner+1)+' / '+hold.remaining.toFixed(1)+'s · AIM WITH MOUSE OR MOVEMENT KEYS';$('world-status').textContent=s.phase==='pause'?'REGION / PAUSED':s.event?'REGION / '+spec[s.event].name:'REGION / ONLINE';$('speed').textContent=s.phase==='play'?'PRIM VELOCITY '+Math.hypot(s.balls[0]?.vx||0,s.balls[0]?.vz||0).toFixed(1)+' m/s':'PRIM VELOCITY —';$('status').textContent=s.paddles[0].boost>0?'P1 UPGRADE '+s.paddles[0].boost.toFixed(1)+'s':s.phase==='serve'?'REZZING IN '+Math.max(1,Math.ceil(s.delay))+'s':s.precision?'PRECISION AIM / '+s.precision.remaining.toFixed(1)+'s':'PADDLE CONTROL '+(active?.kind==='invert'&&active.target===0?'REVERSED':s.event==='lag'?'UNSTABLE':'ONLINE');$('event').hidden=!(s.event||pickup||active);$('event').textContent=s.precision?'PRECISION SERVE / P'+(s.precision.owner+1)+' · '+s.precision.remaining.toFixed(1)+'s':s.event?spec[s.event].detail+' · '+Math.max(0,s.eventLeft).toFixed(1)+'s':active?Power.spec[active.kind].name+' / P'+(active.target+1)+' · '+Power.spec[active.kind].detail+' · '+active.remaining.toFixed(1)+'s':pickup?Power.spec[pickup.kind].name+' / STRIKE PICKUP':'';$('dialog').hidden=mediaEditing||!(s.phase==='ready'||s.phase==='pause'||s.phase==='over');if(s.phase==='ready'){$('dialog-title').textContent='Rez the prim.';$('dialog-copy').textContent=harmonicEnabled?'Move the paddle to intercept the cube. Position the paddle, then press SPACE or click just before the incoming musical impact. Normal returns still work.':'First to seven. Keep the outlined cube in play.';$('start').textContent='REZ MATCH';}if(s.phase==='pause'){$('dialog-title').textContent='Simulation paused.';$('dialog-copy').textContent='No active clocks are running.';$('start').textContent='RESUME';}if(s.phase==='over'){$('dialog-title').textContent=s.score[0]===s.score[1]?'Draw.':s.score[0]>s.score[1]?'Parcel A wins.':'Parcel B wins.';$('dialog-copy').textContent=s.score.join(' – ')+' · '+(s.endReason==='track'?'TRACK COMPLETE':'SEVEN POINTS')+' · Arcade '+s.arcade[0].points.toLocaleString()+' · Best rally '+s.best;$('start').textContent='PLAY AGAIN';}}
const errorMessages=[
 ['Stack-Heap Collision','parcel_test.lsl','State event exceeded the available memory.'],
 ['Stack Overflow','prim_replication.lsl','Call stack limit was reached.'],
 ['Runtime Error','sim_sync.lsl','Object update could not complete.'],
 ['Script Memory Exhausted','physics_controller.lsl','Temporary allocation failed.'],
 ['Stack-Heap Collision','particle_emitter.lsl','Script execution halted.']
];
function clearErrors(){const n=$('notice');n.hidden=true;n.replaceChildren();}
function showErrors(){
 clearErrors();const root=$('notice'),n=Math.min(5,4+Math.floor((s.score[0]+s.score[1])/6));
 for(let i=0;i<n;i++){
   const [title,path,detail]=errorMessages[i],card=document.createElement('section'),head=document.createElement('header'),label=document.createElement('span'),close=document.createElement('button'),body=document.createElement('div'),strong=document.createElement('strong'),copy=document.createElement('p'),ok=document.createElement('button');
   card.className='error-card';body.className='error-body';label.textContent='SCRIPT DEBUG / '+path;close.type='button';close.textContent='×';close.setAttribute('aria-label','Dismiss '+title);strong.textContent=title;copy.textContent=detail;ok.type='button';ok.textContent='OK';
   const dismiss=()=>{card.remove();if(!root.children.length)root.hidden=true;cv.focus({preventScroll:true});};close.addEventListener('click',dismiss);ok.addEventListener('click',dismiss);
   head.append(label,close);body.append(strong,copy,ok);card.append(head,body);root.append(card);
 }root.hidden=false;
}
// Track directory and round lifecycle: one native decoder, no autoplay between rounds.
const Catalog=window.EODCatalog,tracks=Catalog.tracks,Campaign=window.PrimCampaign,campaign=Campaign.create(tracks,RecordRules),trackInfo=tracks.map(Catalog.describe),trackList=$('track-list');
board=campaign.read(storage);
let trackIndex=tracks.findIndex(t=>t.id===Campaign.ids[0]),activeElement=null,activeObjectURL=null,trackGeneration=0,trackFailed=false,trackReady=false,trackStarting=false,volume=.45,resumePending=false;
const entries=[];
function formatTime(n){n=Math.max(0,Math.floor(Number.isFinite(n)?n:0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function ratingText(n){return '▰'.repeat(n)+'▱'.repeat(5-n);}
function make(tag,cl,txt){const el=document.createElement(tag);if(cl)el.className=cl;if(txt!==undefined)el.textContent=txt;return el;}
function lobbyMessage(msg,error=false){$('lobby-status').textContent=msg;$('lobby-status').dataset.error=String(error);}
function mediaMessage(msg){$('track-status').textContent=msg;}
for(let i=0;i<tracks.length;i++){
 const t=tracks[i],info=trackInfo[i],row=make('div','track-row'),pick=make('button','track-pick',t.displayTitle||t.title),meta=make('small','',(t.credit||'Artist credit not supplied')+' · '+(t.grid?'~'+Math.round(t.bpm)+' BPM':'FREE TIMING')),diff=make('div','track-rating'),bar=make('span','rating-bars',ratingText(info.rating)),length=make('span','duration',formatTime(info.seconds)),sample=make('button','sample','▶ SAMPLE');
 pick.type=sample.type='button';row.dataset.trackIndex=String(i);row.dataset.rating=String(info.rating);pick.append(meta);pick.setAttribute('aria-label','Select '+(t.displayTitle||t.title)+' by '+(t.credit||'uncredited artist'));pick.setAttribute('aria-pressed','false');sample.setAttribute('aria-label','Preview '+(t.displayTitle||t.title));sample.setAttribute('aria-pressed','false');
 const lock=make('span','campaign-status');diff.append(bar,make('span','',info.rating+'/5 '+info.label),lock);diff.setAttribute('aria-label',info.rating+' of 5 '+info.label);row.append(pick,diff,length,sample);trackList.append(row);entries.push({row,pick,sample,lock});
 pick.addEventListener('click',()=>selectTrack(i));sample.addEventListener('click',()=>togglePreview(i));
}
trackList.replaceChildren(...Campaign.ids.map(id=>entries[tracks.findIndex(t=>t.id===id)].row));
$('track-count').textContent=tracks.length+' TRACKS';
function campaignAllowed(i){return exhibition||Campaign.unlocked(board,tracks[i].id);}
function compactRecords(target,list){target.replaceChildren();if(!list.length){target.append(make('li','campaign-empty','NO RECORDS YET'));return;}for(const [i,r] of list.entries()){const li=make('li','');li.append(make('span','campaign-rank',String(i+1).padStart(2,'0')),make('span','campaign-name',r.name),make('strong','campaign-points',r.arcade.toLocaleString()));target.append(li);}}
function updateCampaignUI(){const tier=Campaign.highest(board.cleared),current=Campaign.tiers[tier-1],clears=current.filter(id=>board.cleared.includes(id)).length;
 $('track-count').textContent=Campaign.ids.filter(id=>Campaign.unlocked(board,id)).length+'/'+tracks.length+' OPEN';
 $('campaign-progress').textContent='DIVISION '+tier+' / '+Campaign.labels[tier-1]+' · '+(tier===5?clears+'/'+current.length+' FINAL TRACKS CLEARED':Math.min(clears,Campaign.REQUIRED)+'/'+Campaign.REQUIRED+' CLEARS TO UNLOCK NEXT');
 $('campaign-mode').textContent=exhibition?'EXHIBITION / UNRANKED':'CAMPAIGN / RANKED';$('campaign-mode').setAttribute('aria-pressed',String(exhibition));$('campaign-mode').disabled=matchLoading||screen==='match';
 $('campaign-gate').textContent=exhibition?'All tracks available · no scores or unlocks':Campaign.unlocked(board,tracks[trackIndex].id)?'Unlocked · win or positive full-track draw to clear':'Locked · clear 2 tracks in each prior division';
 compactRecords($('campaign-all-rows'),campaign.global(board));compactRecords($('campaign-track-rows'),campaign.track(board,tracks[trackIndex].id));
 const best=campaign.track(board,tracks[trackIndex].id)[0];$('campaign-track-title').textContent=(tracks[trackIndex].displayTitle||tracks[trackIndex].title)+' / TOP FIVE';$('match-track-best').textContent=best?'TRACK RECORD '+best.arcade.toLocaleString()+' · '+best.name:'TRACK RECORD —';
}
function syncLobby(){
 const t=tracks[trackIndex],info=trackInfo[trackIndex];
 for(let i=0;i<entries.length;i++){const e=entries[i],selected=i===trackIndex,playing=preview?.index===i;e.row.classList.toggle('selected',selected);e.pick.setAttribute('aria-pressed',String(selected));e.pick.disabled=matchLoading;e.sample.disabled=matchLoading;const id=tracks[i].id,locked=!Campaign.unlocked(board,id);e.row.dataset.locked=String(locked);e.lock.textContent=board.cleared.includes(id)?'CLEARED':locked?'LOCKED':'OPEN';e.sample.textContent=playing?'■ STOP':'▶ SAMPLE';e.sample.setAttribute('aria-pressed',String(playing));}
 $('selected-title').textContent=t.displayTitle||t.title;$('selected-meta').textContent=(t.credit||'Artist credit not supplied')+' · '+formatTime(info.seconds)+' · '+(t.grid?'~'+Math.round(t.bpm)+' BPM':'DETECTED ACCENTS')+(t.id==='gloomcvlt'?' · COLLISION LAB':'');
 $('selected-rating').replaceChildren(make('span','rating-bars',ratingText(info.rating)),make('span','',info.rating+'/5 '+info.label));
 $('gloom-practice').hidden=t.id!=='gloomcvlt'||!harmonicEnabled;$('gloom-practice').disabled=matchLoading||!campaignAllowed(trackIndex);
 $('launch').disabled=matchLoading||!campaignAllowed(trackIndex);$('launch').textContent=matchLoading?'LOADING TRACK…':!campaignAllowed(trackIndex)?'TRACK LOCKED':exhibition?'PLAY EXHIBITION':'REZ MATCH';
 for(const id of ['match-rule','mode','alias','chaos','harmonic-toggle'])$(id).disabled=matchLoading;
 $('rule-copy').textContent=$('match-rule').value==='track'?'Play the entire track with no score cap. Highest score wins. Ties draw.':'First to seven wins; if the track ends sooner, the leader wins. Ties draw.';
 if(!preview){$('preview-progress').value=0;$('preview-time').textContent=Math.round(info.previewLength)+' SECOND SAMPLE';}updateCampaignUI();if(!$('records').hidden)updateRecords();
}
function releaseTrack(){
 trackGeneration++;const old=activeElement;activeElement=null;trackStarting=false;trackReady=false;trackFailed=false;buffering=false;mediaActive=false;video.hidden=true;
 if(old){try{old.pause();old.loop=false;old.muted=false;old.removeAttribute('src');old.load();}catch{}}
 if(activeObjectURL){URL.revokeObjectURL(activeObjectURL);activeObjectURL=null;}
}
function stopPreview(message='Sample stopped.'){if(!preview)return;preview=null;releaseTrack();loadDeadline=0;syncLobby();if(message)lobbyMessage(message);}
function selectTrack(i){if(matchLoading||!Number.isInteger(i)||i<0||i>=tracks.length)return;if(trackIndex!==i&&preview)stopPreview('');trackIndex=i;configureTrack(tracks[i]);syncLobby();lobbyMessage(campaignAllowed(i)?'Ready. Preview the track or rez a match.':'LOCKED · Preview available. Clear the previous division.');}
function abortMedia(message){
 matchGeneration++;matchLoading=false;resumePending=false;loadDeadline=0;
 if(preview){stopPreview('');lobbyMessage(message,true);return;}
 showLobby(message,true);
}
function loadMedia(i,isPreview){
 releaseTrack();const t=tracks[i];try{const src=Catalog.sourceFor(t,document.baseURI);activeElement=t.kind==='video'?video:music;activeObjectURL=src.objectUrl;activeElement.loop=false;activeElement.muted=!!isPreview;activeElement.volume=volume;activeElement.playbackRate=1;activeElement.src=src.url;activeElement.load();trackStarting=true;loadDeadline=performance.now()+20000;const el=activeElement,generation=trackGeneration;const result=el.play();
 Promise.resolve(result).then(()=>{if(generation!==trackGeneration)return;trackStarting=false;mediaPlaying(el);}).catch(()=>{if(generation===trackGeneration)abortMedia('Playback unavailable. Try this track again or choose another.');});
 return true;}catch{abortMedia('Could not load the hosted track. Try another.');return false;}
}
function togglePreview(i){
 if(matchLoading||screen!=='lobby')return;if(preview?.index===i){stopPreview();return;}
 if(preview)stopPreview('');selectTrack(i);const info=trackInfo[i];preview={index:i,start:info.previewStart,end:info.previewStart+info.previewLength,seeked:false};syncLobby();lobbyMessage('Loading sample…');loadMedia(i,true);
}
function preparePractice(el){
 if(!matchLoading||!practiceMode||practiceSeek||activeElement!==el)return true;
 try{practiceSeek=true;el.currentTime=LAB_START;loadDeadline=performance.now()+20000;return true;}
 catch{abortMedia('Could not seek to the percussion section. Start the full track instead.');return false;}
}
function mediaPlaying(el){
 if(activeElement!==el||el.paused||el.readyState<2||trackFailed)return;
 if(matchLoading&&practiceMode){if(!preparePractice(el))return;if(el.seeking||el.currentTime<LAB_START-.25)return;}
 trackStarting=false;trackReady=true;buffering=false;loadDeadline=0;
 if(preview){
  if(!preview.seeked){try{el.currentTime=preview.start;preview.seeked=true;}catch{return;}}
  if(!el.seeking)el.muted=false;lobbyMessage('Previewing '+(tracks[trackIndex].displayTitle||tracks[trackIndex].title)+'.');return;
 }
 if(matchLoading){beginRound();return;}
 if(screen==='match'&&s.phase==='over')return;
 if(screen==='match'&&resumePending){resumePending=false;if(s.phase==='pause')game.pause();revision++;resetInput();cv.focus({preventScroll:true});status();}
 if(screen==='match'){mediaActive=activeElement===video;video.hidden=!mediaActive;mediaMessage('Playing '+(tracks[trackIndex].displayTitle||tracks[trackIndex].title)+'.');}
}
for(const el of [video,music]){
 el.addEventListener('loadedmetadata',()=>{if(activeElement===el&&matchLoading&&practiceMode){preparePractice(el);return;}if(activeElement!==el||!preview||preview.seeked)return;try{el.currentTime=Math.min(preview.start,Math.max(0,(el.duration||preview.end)-preview.end+preview.start));preview.seeked=true;}catch{}});
 el.addEventListener('seeked',()=>{if(activeElement!==el)return;if(matchLoading&&practiceMode){mediaPlaying(el);return;}if(preview&&preview.seeked){el.muted=false;mediaPlaying(el);}});
 for(const event of ['loadeddata','canplay','playing'])el.addEventListener(event,()=>mediaPlaying(el));
 el.addEventListener('waiting',()=>{if(activeElement===el&&!preview&&screen==='match'&&['play','serve'].includes(s.phase)){buffering=true;window.PrimAudio.clear();loadDeadline=performance.now()+20000;acc=0;mediaMessage('Buffering; match clock suspended.');}});
 el.addEventListener('error',()=>{if(activeElement!==el||!el.error)return;trackFailed=true;if(screen==='match'&&s.phase==='over'){el.pause();return;}abortMedia('Track unavailable or unsupported. No result recorded; choose another track.');});
 el.addEventListener('ended',()=>{if(activeElement!==el||trackFailed)return;if(preview){stopPreview('Sample complete.');return;}if(screen==='match'&&['serve','play','pause'].includes(s.phase)){matchEndTime=Number.isFinite(el.duration)?el.duration:el.currentTime;game.finish('track');events();status();}else if(matchLoading)abortMedia('Track ended before the match could start.');});
}
function clearRound(){window.PrimAudio.reset();pendingRecord=null;setEntry(false);ImpactFX.clear();$('record-result').hidden=true;clearHarmonic();staleAt=-100;recorded=false;particles.length=sparks.length=trail.length=0;trailClock=0;artifactGate=-1;clearErrors();resetInput();acc=0;matchEndTime=0;}
function showLobby(msg='Return on beat to charge; strike on the cue to amplify.',error=false){
 if(pendingRecord)return;
 practiceMode=false;practiceSeek=false;matchGeneration++;matchLoading=false;resumePending=false;preview=null;loadDeadline=0;mediaEditing=false;releaseTrack();screen='lobby';game.reset(mode,chaos,matchRule);clearRound();$('cabinet').hidden=true;$('lobby').hidden=false;$('match-instructions').hidden=true;$('media-dock').hidden=true;toggleRecords(false);$('media-open').setAttribute('aria-expanded','false');syncLobby();lobbyMessage(msg,error);
}
function launchRound(practice=false){window.PrimAudio.unlock();
 if(matchLoading||pendingRecord)return;if(screen==='match'&&s.phase!=='over')return;if(!campaignAllowed(trackIndex)){lobbyMessage('TRACK LOCKED · Clear the previous division.',true);return;}roundExhibition=exhibition;unlockNotice='';
 if(preview)stopPreview('');releaseTrack();practiceMode=practice===true&&tracks[trackIndex].id==='gloomcvlt'&&harmonicEnabled;practiceSeek=false;screen='lobby';$('lobby').hidden=false;$('cabinet').hidden=true;$('match-instructions').hidden=true;toggleRecords(false);
 rankAlias=RecordRules.cleanName($('alias').value)||'Guest';mode=$('mode').value==='local'?'local':'bot';matchRule=$('match-rule').value==='track'?'track':'seven';game.reset(mode,chaos,matchRule);clearRound();configureTrack(tracks[trackIndex]);matchLoading=true;matchGeneration++;syncLobby();lobbyMessage('Loading '+(tracks[trackIndex].displayTitle||tracks[trackIndex].title)+'…');loadMedia(trackIndex,false);
}
function beginRound(){
 if(!matchLoading||!activeElement||activeElement.paused||activeElement.readyState<2||activeElement.ended)return;
 matchLoading=false;screen='match';buffering=false;mediaEditing=false;resumePending=false;loadDeadline=0;
 $('lobby').hidden=true;$('cabinet').hidden=false;$('match-instructions').hidden=false;$('media-dock').hidden=true;syncLobby();
 $('match-track').textContent=(tracks[trackIndex].displayTitle||tracks[trackIndex].title)+' / '+(tracks[trackIndex].credit||'Artist credit not supplied');$('match-difficulty').textContent=practiceMode?'SECTION PRACTICE · UNRANKED':roundExhibition?'EXHIBITION · UNRANKED':'DIVISION '+trackInfo[trackIndex].rating+'/5 · '+Campaign.labels[trackInfo[trackIndex].rating-1];activeElement.muted=false;mediaActive=activeElement===video;video.hidden=!mediaActive;game.reset(mode,chaos,matchRule);clearRound();game.start();cv.focus({preventScroll:true});status();syncStrikeDeck(receiving());harmonicStatus();mediaMessage('Playing '+(tracks[trackIndex].displayTitle||tracks[trackIndex].title)+'.');
}
function matchClock(){if(s.phase==='over')return matchEndTime;return Math.max(0,Number(activeElement?.currentTime)||0);}
function canAdvance(){return screen==='match'&&['play','serve'].includes(s.phase)&&activeElement&&!activeElement.paused&&!activeElement.ended&&activeElement.readyState>=2&&!buffering&&!trackFailed;}
function finishRound(){
 if(!matchEndTime)matchEndTime=Number(activeElement?.currentTime)||0;
 resumePending=false;loadDeadline=0;buffering=false;mediaEditing=false;acc=0;warpAge=Infinity;integrityGain=1;setRate(1);if(activeElement)try{activeElement.volume=volume;activeElement.loop=true;if(activeElement.ended){activeElement.currentTime=0;const el=activeElement;Promise.resolve(el.play()).catch(()=>{});}else if(activeElement.paused){Promise.resolve(activeElement.play()).catch(()=>{});}}catch{}resetInput();clearErrors();particles.length=0;$('media-dock').hidden=true;$('media-open').setAttribute('aria-expanded','false');status();
}
function pauseRound(focus=true){
 if(screen!=='match'||!['play','serve'].includes(s.phase))return;window.PrimAudio.clear();game.pause();resumePending=false;loadDeadline=0;activeElement?.pause();buffering=false;resetInput();acc=0;revision++;status();if(focus)cv.focus({preventScroll:true});
}
function resumeRound(){window.PrimAudio.unlock();
 if(screen!=='match'||s.phase!=='pause'||!activeElement||resumePending)return;resumePending=true;loadDeadline=performance.now()+20000;const el=activeElement,generation=trackGeneration;
 try{Promise.resolve(el.play()).then(()=>{if(generation===trackGeneration)mediaPlaying(el);}).catch(()=>{if(generation===trackGeneration){resumePending=false;loadDeadline=0;mediaMessage('Resume blocked. Press Resume again.');status();}});}catch{resumePending=false;loadDeadline=0;}
}
function serviceMedia(now){
 if(loadDeadline&&now>loadDeadline){abortMedia('Track could not begin playing. Check the connection and try again.');return;}
 if(preview&&activeElement){const v=Number(activeElement.currentTime)||0;if(preview.seeked){const elapsed=Math.max(0,v-preview.start),len=Math.max(.1,preview.end-preview.start);$('preview-progress').value=clamp(elapsed/len,0,1);$('preview-time').textContent=formatTime(elapsed)+' / '+formatTime(len)+' SAMPLE';if(v>=preview.end||activeElement.ended)stopPreview('Sample complete.');}}
 if(screen==='match'&&activeElement&&activeElement.ended&&['play','serve','pause'].includes(s.phase)){matchEndTime=Number(activeElement.duration)||activeElement.currentTime;game.finish('track');events();}
}
function openMedia(){if(screen!=='match')return;if(['play','serve'].includes(s.phase))pauseRound(false);mediaEditing=true;$('media-dock').hidden=false;$('media-open').setAttribute('aria-expanded','true');status();$('track-volume').focus({preventScroll:true});}
function doneMedia(){mediaEditing=false;$('media-dock').hidden=true;$('media-open').setAttribute('aria-expanded','false');status();cv.focus({preventScroll:true});}
$('campaign-mode').addEventListener('click',()=>{if(screen!=='lobby'||matchLoading)return;exhibition=!exhibition;syncLobby();});$('launch').addEventListener('click',()=>launchRound(false));$('gloom-practice').addEventListener('click',()=>launchRound(true));$('match-rule').addEventListener('change',syncLobby);
$('chaos').addEventListener('click',()=>{chaos=!chaos;$('chaos').textContent=chaos?'GRIEF ON':'GRIEF OFF';$('chaos').setAttribute('aria-pressed',String(chaos));});
$('harmonic-toggle').addEventListener('click',()=>{harmonicEnabled=!harmonicEnabled;$('harmonic-toggle').textContent=harmonicEnabled?'RHYTHM STRIKES':'CLASSIC MODE';$('harmonic-toggle').setAttribute('aria-pressed',String(harmonicEnabled));syncLobby();});
$('track-volume').addEventListener('input',()=>{volume=clamp(Number($('track-volume').value)/100,0,1);if(activeElement)activeElement.volume=clamp(volume*(harmonicEnabled&&screen==='match'&&s.phase!=='over'?integrityGain:1),0,1);});
$('media-brightness').addEventListener('input',()=>{video.style.filter='brightness('+clamp(Number($('media-brightness').value)/100,.3,1)+') saturate(.80)';});
window.addEventListener('pagehide',e=>{if(!e.persisted){releaseTrack();window.PrimAudio.close();}});

function events(){for(const e of game.drain()){window.PrimAudio.event(e,s);ImpactFX.on(e);if(e.type==='hit'&&e.main&&e.grade&&e.grade!=='AUTO'){if(e.grade==='FREE'){returnFeedback='FREE RETURN';returnFeedbackUntil=s.elapsed+.7;}}if(e.type==='precisionCatch'){returnFeedback='PRIM CAUGHT / AIM';returnFeedbackUntil=s.elapsed+3.2;targets[e.side]=null;trail.length=0;}if(e.type==='precisionRelease'){returnFeedback='PRECISION RELEASE';returnFeedbackUntil=s.elapsed+1.2;trail.length=0;}if(e.type==='strikeWait'){returnFeedback='WAIT FOR CUE';returnFeedbackUntil=s.elapsed+.35;}if(e.type==='strikeArm'){returnFeedback='STRIKE ARMED';returnFeedbackUntil=s.elapsed+.85;}
 if(e.type==='strikeResult'){if(harmonicEnabled&&(e.side===0||s.mode==='local'))integrity=Integrity.restore(integrity,{kind:'STRIKE',grade:e.grade},collisionLab());returnFeedback='P'+(e.side+1)+' / '+(e.powered?'SPIKE · ':'')+e.grade+(e.delta?' · '+(e.delta>0?'+':'')+e.delta+'% RES':'')+(e.factor>1?' · +'+Math.round((e.factor-1)*100)+'% POWER':'');returnFeedbackUntil=s.elapsed+1.25;if(e.factor>1){addSparks(e.x,e.z);cubePulse=1;}}
 if(e.type==='power'){addSparks(e.x,e.z);if(e.kind==='particle')particleBurst(e.target);}if(e.type==='powerEnd'){particles.length=0;}if(e.type==='phantomPass'){returnFeedback='PHANTOM: TOP EDGE';returnFeedbackUntil=s.elapsed+1.1;}if(e.type==='event'){artifactGate=-1;if(e.kind==='error')showErrors();else clearErrors();if(e.kind==='grief')particleBurst();}if(e.type==='eventEnd'){clearErrors();if(s.event!=='grief')particles.length=0;}if(e.type==='hit'){addSparks(e.x,e.z);if(e.main){if(harmonicEnabled&&(e.side===0||s.mode==='local'))integrity=Integrity.restore(integrity,{kind:'RETURN',synced:e.synced,percussion:e.percussion,cue:e.cue},collisionLab());}}
 if(harmonicEnabled&&e.main&&(e.type==='hit'||e.type==='wall')){if(e.type==='wall')integrity=Integrity.restore(integrity,{kind:'WALL',synced:e.synced,percussion:e.percussion,cue:e.cue},collisionLab());collisionText=(e.type==='wall'?'WALL':'RETURN')+' / '+(e.synced?e.cue+' LOCKED':e.cue?'OFF GRID':'FREE');impactPing(e);if(e.synced&&e.type==='wall'){addSparks(e.x,e.z);}}if(e.type==='point'){if(harmonicEnabled){integrity=Integrity.restore(integrity,{kind:e.side===1||s.mode==='local'?'MISS':'POINT'},collisionLab());if(e.side===1||s.mode==='local'){warpAge=0;missGhost=e.miss;artifactGate=-1;collisionText='SYNC LOST';returnFeedback='MISS'+(e.resonanceDelta?' · '+e.resonanceDelta+'% RES':'');returnFeedbackUntil=s.elapsed+1.4;setRate(1);}else collisionText='REGION RECOVERING';}trail.length=0;trailClock=0;clearErrors();particles.length=0;}if(e.type==='over'){finishRound();saveWin();}}}
function start(){if(pendingRecord||mediaEditing||screen!=='match')return;if(s.phase==='pause'){resumeRound();return;}if(s.phase==='over'){launchRound(practiceMode);}}
function reset(){if(screen==='match')showLobby('Round reset. Select a track to play.');}
$('start').addEventListener('click',start);$('pause').addEventListener('click',()=>{if(mediaEditing)return;if(s.phase==='pause')resumeRound();else pauseRound();});
$('reset').addEventListener('click',()=>showLobby('Round ended. Choose a track.'));$('return-lobby').addEventListener('click',()=>showLobby());
function syncSound(){const a=window.PrimAudio.state();$('sound').textContent=a.enabled?'SFX ON':'SFX OFF';$('sound').setAttribute('aria-pressed',String(a.enabled));for(const k of ['effects','voice','crowd'])$('sound-'+k).value=Math.round(a[k]*100);}
$('sound').addEventListener('click',()=>{const audio=window.PrimAudio;audio.setEnabled(!audio.state().enabled);if(audio.state().enabled){audio.unlock();audio.menu('toggle');}syncSound();if(screen==='match')cv.focus({preventScroll:true});});
for(const k of ['effects','voice','crowd'])$('sound-'+k).addEventListener('input',()=>{window.PrimAudio.unlock();window.PrimAudio.setLevel(k,Number($('sound-'+k).value)/100);});
syncSound();
$('precision-release').addEventListener('click',()=>{if(s.precision)strikeInput(s.precision.owner);cv.focus({preventScroll:true});});
$('test-precision').addEventListener('click',()=>{game.spawnPickup('precision');events();cv.focus({preventScroll:true});});
$('test-pickup').addEventListener('click',()=>{game.spawnPickup();events();cv.focus({preventScroll:true});});
$('test').addEventListener('click',()=>{if(s.event)game.clearEvent();game.trigger(undefined,true);events();cv.focus({preventScroll:true});});
$('media-open').addEventListener('click',openMedia);$('media-open-pause').addEventListener('click',openMedia);$('media-done').addEventListener('click',doneMedia);
$('scores').addEventListener('click',()=>toggleRecords());$('lobby-scores').addEventListener('click',()=>toggleRecords());$('records-close').addEventListener('click',()=>toggleRecords(false));
window.addEventListener('storage',e=>{if(e.key===Campaign.KEY){const disk=campaign.read(storage);if(disk.persistent){board={...campaign.merge(disk,board),persistent:true};updateCampaignUI();updateRecords();}}});
function editable(t){return t&&(/^(BUTTON|SELECT|INPUT|TEXTAREA)$/.test(t.tagName)||t.isContentEditable);}
$('strike-p1').addEventListener('click',()=>{strikeInput(0);cv.focus({preventScroll:true});});
$('strike-p2').addEventListener('click',()=>{strikeInput(1);cv.focus({preventScroll:true});});
window.addEventListener('keydown',e=>{
 if(screen!=='match'||pendingRecord||editable(e.target))return;
 if(['Space','Enter','Escape','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
 if(e.code==='Escape'&&!e.repeat){if(!mediaEditing){if(s.phase==='pause')resumeRound();else if(['play','serve'].includes(s.phase))pauseRound();}return;}
 if(e.code==='Space'||e.code==='Enter'){if(e.repeat||mediaEditing)return;
  if(s.phase==='over'){if(e.code==='Space')start();return;}
  if(s.phase==='pause'){if(e.code==='Space')resumeRound();return;}
  if(s.precision){strikeInput(e.code==='Space'?0:1);return;}
  if(e.code==='Space'&&harmonicEnabled)strikeInput(0);else if(e.code==='Enter'&&s.mode==='local'&&harmonicEnabled)strikeInput(1);else if(e.code==='Space'&&!harmonicEnabled)pauseRound();return;
 }
 keys.add(e.code);if(['KeyW','KeyS'].includes(e.code)||s.mode==='bot'&&['ArrowUp','ArrowDown'].includes(e.code))targets[0]=null;if(s.mode==='local'&&['ArrowUp','ArrowDown'].includes(e.code))targets[1]=null;
});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{resetInput();if(screen==='match'&&['play','serve'].includes(s.phase))pauseRound(false);});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(screen==='match'&&['play','serve'].includes(s.phase))pauseRound(false);if(preview)stopPreview();warpAge=Infinity;setRate(1);revision++;}});
function locate(e){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;return {side:s.mode==='bot'?0:x<W*.5?0:1,z:screenToZ(y)};}
cv.addEventListener('pointerdown',e=>{if(pendingRecord||s.phase==='over')return;if(e.button!==0&&e.pointerType==='mouse')return;e.preventDefault();cv.focus({preventScroll:true});const {side,z}=locate(e);pointers.set(e.pointerId,side);targets[side]=z;if(s.precision?.owner===side)game.aimPrecision(side,z);if(e.pointerType==='mouse')strikeInput(side);try{cv.setPointerCapture(e.pointerId);}catch{}});
cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&s.mode==='bot'&&!pointers.has(e.pointerId)){targets[0]=locate(e).z;}else if(pointers.has(e.pointerId)){targets[pointers.get(e.pointerId)]=locate(e).z;}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(event,e=>{pointers.delete(e.pointerId);});
let ui=0,lastDraw=-Infinity,renderAge=0,renderKey="";function frame(now){
 const dt=Math.min(.09,Math.max(0,(now-last)/1000));last=now;serviceMedia(now);
 if(screen==='match'){
  updateWarp(dt);const advance=canAdvance();
  acc=advance?Math.min(acc+dt,.09):0;let count=0;
  while(acc>=C.step&&count++<11&&canAdvance()){
   const p1=Number(keys.has('KeyS')||s.mode==='bot'&&keys.has('ArrowDown'))-Number(keys.has('KeyW')||s.mode==='bot'&&keys.has('ArrowUp')),p2=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
   const wasServe=s.phase==='serve';game.step(C.step,{keys:[p1,p2],targets,rhythm:rhythmForStep(now,acc),difficulty:trackInfo[trackIndex].rating});acc-=C.step;events();if(wasServe&&s.phase==='play')window.PrimAudio.go();
  }
  renderAge=Math.min(.10,renderAge+dt);const key=s.phase+'|'+mediaActive+'|'+harmonicEnabled,active=s.phase==='play'||s.phase==='serve'||warpAge<1.38||s.phase==='over'&&ImpactFX.counts().some(Boolean);
  if(key!==renderKey||(active&&now-lastDraw>=1000/60-.8)){draw(s.phase==='pause'||buffering?0:renderAge);renderKey=key;renderAge=0;lastDraw=now;}
  syncStrikeDeck(receiving());
  if(now-ui>80){ui=now;status();harmonicStatus();}
 }else{acc=0;renderKey='';}
 requestAnimationFrame(frame);
}
updateRecords();showLobby();requestAnimationFrame(frame);
})();
