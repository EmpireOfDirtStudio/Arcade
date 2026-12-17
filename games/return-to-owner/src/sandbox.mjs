// Deterministic sandbox scene data. Gameplay colliders never depend on decoration.
import {CFG,clamp,lerp,normalize} from './core.mjs';
export const WORLD=Object.freeze({halfX:43,halfZ:35,cols:28,rows:24,textureSize:256,waterLevel:-.66,clearance:1.0});
export const CAMERA=Object.freeze({x:23,y:29,z:26,minZoom:.85,maxZoom:1.85,step:.15,defaultZoom:1});
const fade=t=>t*t*(3-2*t);
function hash(x,z,seed=0x79a103){let n=(Math.imul(x+1701,374761393)+Math.imul(z-293,668265263)+seed)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function noise(x,z,seed){let a=Math.floor(x),b=Math.floor(z),u=fade(x-a),v=fade(z-b);return lerp(lerp(hash(a,b,seed),hash(a+1,b,seed),u),lerp(hash(a,b+1,seed),hash(a+1,b+1,seed),u),v);}
export function terrainHeight(x,z){
 const distance=Math.max(Math.abs(x)-CFG.halfX,Math.abs(z)-CFG.halfZ);
 // Wide flat apron separates the procedural hills from the playable ground.
 const influence=fade(clamp((distance-3)/12,0,1));
 const hills=(noise(x*.095,z*.095,224)-.38)*4.4+(noise(x*.17,z*.17,173)-.46)*1.15;
 const inlet=Math.exp(-((x-28)**2+(z+19)**2)/160)*1.6;
 return -.12+influence*(hills-inlet);
}
export function groundRGB(u,v){
 // A subdued mix of trampled grass, sand, dry dirt and faint parcel texture seams.
 const broad=noise(u*5.4,v*5.4,312),medium=noise(u*15,v*15,671),fine=noise(u*110,v*110,804);
 const path=Math.max(0,1-Math.abs(u-(.48+.12*Math.sin(v*8.5)))*9)*.25;
 const blend=clamp((broad*.72+medium*.28+path-.35)*1.75,0,1);
 const lawn=[112,125,84],dirt=[168,150,114],grain=(fine-.5)*18;
 return lawn.map((c,i)=>Math.round(clamp(lerp(c,dirt[i],blend)+grain,0,255)));
}
export function makeGroundTexture(size=WORLD.textureSize){
 if(!Number.isInteger(size)||size<16||size>512)throw Error('Unsupported texture size');
 const pixels=new Uint8ClampedArray(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const col=groundRGB(x/(size-1),y/(size-1)),i=(y*size+x)*4;pixels[i]=col[0];pixels[i+1]=col[1];pixels[i+2]=col[2];pixels[i+3]=255;
 }
 return pixels;
}
export function makeTerrainData(){
 const pos=[],colors=[],indices=[],{cols,rows,halfX,halfZ}=WORLD;
 for(let z0=0;z0<=rows;z0++)for(let x0=0;x0<=cols;x0++){
   const x=lerp(-halfX,halfX,x0/cols),z=lerp(-halfZ,halfZ,z0/rows),y=terrainHeight(x,z);
   pos.push(x,y,z);const n=noise(x*.24,z*.24,893),mix=clamp(n*.65+(y<-.5?.25:0),0,1);
   colors.push(lerp(.19,.36,mix),lerp(.28,.42,mix),lerp(.15,.25,mix));
 }
 for(let z=0;z<rows;z++)for(let x=0;x<cols;x++){
  const a=z*(cols+1)+x,b=a+1,c=a+cols+1,d=c+1;indices.push(a,c,b,b,c,d);
 }
 return {positions:new Float32Array(pos),colors:new Float32Array(colors),indices:new Uint16Array(indices)};
}
export function outsidePlayfield(p,margin=WORLD.clearance){
 return Math.abs(p.x)-p.w/2>=CFG.halfX+margin||Math.abs(p.z)-p.d/2>=CFG.halfZ+margin;
}
// Rectilinear, unfinished builds, plywood slabs and unfinished adjacent parcels.
export function sandboxProps(){
 const groups=[
  {x:-17,z:-9,parts:[{x:0,z:0,w:5.4,h:.24,d:4.9,y:.12,mat:'concrete'},{x:-1.8,z:-1.5,w:.40,h:2.5,d:.40,y:1.49,mat:'wood'},{x:1.8,z:-1.5,w:.40,h:2.5,d:.40,y:1.49,mat:'wood'},{x:-1.8,z:1.5,w:.40,h:2.5,d:.40,y:1.49,mat:'wood'},{x:1.8,z:1.5,w:.40,h:2.5,d:.40,y:1.49,mat:'wood'},{x:0,z:0,w:4.8,h:.20,d:3.7,y:2.8,mat:'wood'}]},
  {x:1.0,z:-13.8,parts:[{x:0,z:0,w:6.8,h:.20,d:4.2,y:.10,mat:'concrete'},{x:-2.6,z:.2,w:.65,h:1.8,d:.65,y:1.0,mat:'wood'},{x:1.8,z:.7,w:1.8,h:.8,d:1.5,y:.6,mat:'wood'},{x:2.0,z:-1.2,w:.8,h:.6,d:.8,y:.4,mat:'olive'}]},
  {x:16.8,z:-3.7,parts:[{x:0,z:0,w:4.8,h:.25,d:6.3,y:.125,mat:'concrete'},{x:1.7,z:-2.3,w:1.2,h:2.4,d:1.2,y:1.45,mat:'wood'},{x:.5,z:-1.3,w:1.4,h:.7,d:1.0,y:.95,mat:'concrete'},{x:-1.2,z:1.1,w:1.2,h:1.2,d:1.2,y:.85,mat:'rust'}]},
  {x:-1.4,z:13.6,parts:[{x:0,z:0,w:7.2,h:.16,d:3.8,y:.08,mat:'concrete'},{x:-1.8,z:-.6,w:1.3,h:.18,d:1.3,y:.25,mat:'wood'},{x:1.8,z:.3,w:1.7,h:.25,d:.8,y:.27,mat:'wood'}]},
  {x:-19.2,z:8.2,parts:[{x:0,z:0,w:3.9,h:.18,d:3.7,y:.09,mat:'concrete'},{x:-.8,z:-.5,w:1.5,h:1.8,d:1.1,y:1.0,mat:'wood'},{x:.9,z:.6,w:.9,h:1.1,d:.9,y:.65,mat:'dark'}]}
 ];
 return groups.flatMap(g=>g.parts.map(p=>({...p,x:g.x+p.x,z:g.z+p.z}))).filter(p=>outsidePlayfield(p));
}
export function clampZoom(value){return Number.isFinite(value)?clamp(value,CAMERA.minZoom,CAMERA.maxZoom):CAMERA.defaultZoom;}
export function stepZoom(value,direction){return clampZoom(Math.round((clampZoom(value)+Math.sign(direction)*CAMERA.step)*100)/100);}
export function cameraFit(width,height){
 const aspect=Math.max(.1,width/Math.max(1,height));
 const forward=normalize(-CAMERA.x,-CAMERA.z),right={x:-forward.z,z:forward.x};
 const elevation=CAMERA.y/Math.hypot(CAMERA.x,CAMERA.y,CAMERA.z);
 const up={x:forward.x*elevation,z:forward.z*elevation};
 const projectedX=Math.abs(right.x)*CFG.halfX+Math.abs(right.z)*CFG.halfZ;
 const projectedY=Math.abs(up.x)*CFG.halfX+Math.abs(up.z)*CFG.halfZ;
 const span=Math.max((projectedY+2.2)*2,(projectedX+2.3)*2/aspect);
 return {aspect,span,right,forward,up,left:-span*aspect/2,rightEdge:span*aspect/2,top:span/2,bottom:-span/2};
}
export function cameraFocus(player,zoom){
 const t=clamp((clampZoom(zoom)-1)/.30,0,1);
 return {x:clamp(player.x,-CFG.halfX,CFG.halfX)*t,z:clamp(player.z,-CFG.halfZ,CFG.halfZ)*t};
}
