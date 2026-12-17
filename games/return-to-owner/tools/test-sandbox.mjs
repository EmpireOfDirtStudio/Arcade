import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {CFG,createInput} from '../src/core.mjs';
import {WORLD,CAMERA,terrainHeight,makeTerrainData,makeGroundTexture,sandboxProps,outsidePlayfield,cameraFit,cameraFocus,clampZoom,stepZoom} from '../src/sandbox.mjs';
import {PRECISION,createPrecision,precisionMultiplier,shotInterval} from '../src/precision.mjs';
const hash=x=>crypto.createHash('sha256').update(new Uint8Array(x.buffer)).digest('hex');
const data=makeTerrainData(),again=makeTerrainData(),vertexCount=(WORLD.cols+1)*(WORLD.rows+1),triangleCount=WORLD.cols*WORLD.rows*2;
assert.equal(data.positions.length,vertexCount*3);assert.equal(data.colors.length,vertexCount*3);assert.equal(data.indices.length,triangleCount*3);
assert.equal(hash(data.positions),hash(again.positions));assert.equal(hash(data.colors),hash(again.colors));assert.equal(hash(data.indices),hash(again.indices));
assert.ok(vertexCount<=1024&&triangleCount<=2048);assert.ok(data.positions.every(Number.isFinite));assert.ok(data.colors.every(x=>Number.isFinite(x)&&x>=0&&x<=1));assert.ok(data.indices.every(i=>i>=0&&i<vertexCount));
for(let i=0;i<data.indices.length;i+=3){
 const [a,b,c]=[data.indices[i],data.indices[i+1],data.indices[i+2]].map(k=>[data.positions[k*3],data.positions[k*3+1],data.positions[k*3+2]]);
 const nx=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);assert.ok(nx>0,'Terrain faces must point up; no degenerate triangles');
}
function sampledHeight(x,z){
 const xx=(x+WORLD.halfX)/(2*WORLD.halfX)*WORLD.cols,zz=(z+WORLD.halfZ)/(2*WORLD.halfZ)*WORLD.rows;const ix=Math.min(WORLD.cols-1,Math.floor(xx)),iz=Math.min(WORLD.rows-1,Math.floor(zz)),u=xx-ix,v=zz-iz;
 const i=iz*(WORLD.cols+1)+ix,a=data.positions[i*3+1],b=data.positions[(i+1)*3+1],c=data.positions[(i+WORLD.cols+1)*3+1],d=data.positions[(i+WORLD.cols+2)*3+1];
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
for(let x=-CFG.halfX;x<=CFG.halfX;x+=.25)for(let z=-CFG.halfZ;z<=CFG.halfZ;z+=.25){assert.ok(terrainHeight(x,z)<-.05);assert.ok(sampledHeight(x,z)<-.05,'Interpolated terrain must never intrude into playfield');}
const props=sandboxProps();assert.ok(props.length>=12&&props.length<=30);assert.ok(props.every(p=>outsidePlayfield(p)&&[p.x,p.y,p.z,p.w,p.h,p.d].every(Number.isFinite)&&p.w>0&&p.h>0&&p.d>0));assert.ok(props.every(p=>['concrete','wood','olive','rust','dark'].includes(p.mat)));
const tex=makeGroundTexture();assert.equal(tex.length,WORLD.textureSize**2*4);assert.equal(hash(tex),hash(makeGroundTexture()));const colors=new Set();for(let i=0;i<tex.length;i+=4){assert.equal(tex[i+3],255);colors.add(tex[i]+' '+tex[i+1]+' '+tex[i+2]);}assert.ok(colors.size>100);
assert.throws(()=>makeGroundTexture(4096));assert.throws(()=>makeGroundTexture(NaN));
let positions=0;
for(const [w,h] of [[320,250],[480,270],[700,515],[1024,768],[1280,720],[1920,1080],[3840,1080]]){
 const f=cameraFit(w,h);assert.ok(f.span>0&&Number.isFinite(f.span));
 for(let zoom=.85;zoom<=1.851;zoom+=.05)for(const x of [-CFG.halfX,-CFG.halfX/2,0,CFG.halfX/2,CFG.halfX])for(const z of [-CFG.halfZ,-CFG.halfZ/2,0,CFG.halfZ/2,CFG.halfZ]){
  const p={x,z},target=cameraFocus(p,zoom),dx=p.x-target.x,dz=p.z-target.z;
  const xs=(dx*f.right.x+dz*f.right.z)*zoom,ys=(dx*f.up.x+dz*f.up.z)*zoom;
  assert.ok(Math.abs(xs)<f.span*f.aspect/2-.40,'Zoom must keep avatar horizontally visible');assert.ok(Math.abs(ys)<f.span/2-.40,'Zoom must keep avatar vertically visible');positions++;
 }
}
assert.equal(clampZoom(100),CAMERA.maxZoom);assert.equal(clampZoom(-1),CAMERA.minZoom);assert.equal(clampZoom(NaN),1);assert.equal(stepZoom(CAMERA.maxZoom,1),CAMERA.maxZoom);assert.equal(stepZoom(CAMERA.minZoom,-1),CAMERA.minZoom);
assert.equal(shotInterval(),.2);const p=createPrecision();for(let k=0;k<10;k++)p.register(true);
assert.equal(p.state.streak,10);assert.equal(p.state.multiplier,2);assert.equal(p.accuracy,100);
assert.equal(shotInterval({single:true,streak:p.state.streak}),.1);
assert.equal(shotInterval({single:false,streak:p.state.streak}),.2);
assert.equal(Math.round(60/shotInterval({single:true,streak:p.state.streak,scriptBoost:true})),PRECISION.maxRPM);
p.register(false);assert.equal(p.state.streak,0);assert.equal(p.accuracy,91);assert.equal(p.state.multiplier,1);p.register(true);p.advance(PRECISION.timeout+.1);assert.equal(p.state.streak,0);
p.reset();assert.equal(p.state.shots,0);assert.equal(p.accuracy,0);
let now=0;const wh={},sh={},win={performance:{now:()=>now},addEventListener:(n,fn)=>wh[n]=fn},screen={addEventListener:(n,fn)=>sh[n]=fn,getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),focus(){},setPointerCapture(){}};
const input=createInput(win,screen,()=>{}),e=(type,x=80,y=40,pointerType='mouse')=>({type,clientX:x,clientY:y,pointerType,button:0,pointerId:1,preventDefault(){}});
sh.pointerdown(e('pointerdown'));sh.pointerup(e('pointerup'));assert.equal(input.read().single,true);assert.equal(input.read().fire,true);assert.equal(input.read().manual,true);input.consumeTap();assert.equal(input.read().fire,false);
sh.pointerdown(e('pointerdown'));input.consumeTap();assert.equal(input.read().fire,true);assert.equal(input.read().single,false);sh.pointerup(e('pointerup'));assert.equal(input.read().fire,false);
sh.pointerdown(e('pointerdown'));sh.pointerup(e('pointerup'));now+=281;assert.equal(input.read().single,false);assert.equal(input.read().fire,false);
sh.pointerdown(e('pointerdown',20,30,'touch'));assert.equal(input.read().single,false);sh.pointerup(e('pointerup',20,30,'touch'));
wh.keydown({code:'Space',target:{tagName:'CANVAS'},preventDefault(){}});assert.equal(input.read().fire,true);assert.equal(input.read().single,false);assert.equal(input.read().manual,false);wh.keyup({code:'Space'});
sh.pointerdown(e('pointerdown'));sh.pointercancel(e('pointercancel'));assert.equal(input.read().fire,false);input.reset();
console.log('PASS: procedural terrain '+vertexCount+' vertices / '+triangleCount+' triangles; deterministic '+WORLD.textureSize+'² texture; '+props.length+' clearance-checked decor parts; '+positions+' camera checks; precision cap, miss, expiry and input lifecycle.');
