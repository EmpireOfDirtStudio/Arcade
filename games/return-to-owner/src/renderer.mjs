import {CFG,clamp,normalize} from './core.mjs';
import {POWERS} from './powers.mjs';
import {WORLD,CAMERA,makeGroundTexture,makeTerrainData,sandboxProps,terrainHeight,cameraFit,cameraFocus,clampZoom} from './sandbox.mjs';

// Low-poly virtual-world art direction. Textures are generated once, not per frame.
export function createRenderer(T,host){
 const scene=new T.Scene();scene.background=new T.Color(0xa5b1a0);scene.fog=new T.Fog(0xa5b1a0,45,110);
 const camera=new T.OrthographicCamera(-20,20,12,-12,.1,120);
 camera.position.set(CAMERA.x,CAMERA.y,CAMERA.z);camera.lookAt(0,0,0);
 const f=normalize(-camera.position.x,-camera.position.z),right={x:-f.z,z:f.x};
 const renderer=new T.WebGLRenderer({canvas:host,antialias:true,powerPreference:'low-power',alpha:false});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 let quality='HIGH',zoom=CAMERA.defaultZoom;
 const ambient=new T.HemisphereLight(0xe7e5d6,0x71684d,1.5);scene.add(ambient);
 const sun=new T.DirectionalLight(0xffe2bf,2.6);sun.position.set(-8,18,-11);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-17;sun.shadow.camera.right=17;sun.shadow.camera.top=15;sun.shadow.camera.bottom=-15;sun.shadow.normalBias=.045;sun.shadow.bias=-.0002;scene.add(sun);
 const fill=new T.DirectionalLight(0x93b0b0,.7);fill.position.set(11,7,9);scene.add(fill);
 const rand=(()=>{let x=0x91ab37;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};})();
 function texture(kind){
   const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');
   const palettes={concrete:[112,112,103],wood:[175,145,103],rust:[155,76,43]};
   const base=palettes[kind],d=c.createImageData(256,256);
   for(let y=0;y<256;y++)for(let x=0;x<256;x++){
     const i=(y*256+x)*4,noise=(rand()-.5)*(kind==='wood'?26:34),grain=kind==='wood'?Math.sin(y*.39+Math.sin(x*.018)*1.7)*8:Math.sin(x*.12+y*.15)*3;
     const blot=kind==='rust'?(Math.sin(x*.056)*Math.sin(y*.08)>.36?29:-5):0;
     for(let k=0;k<3;k++)d.data[i+k]=clamp(base[k]+noise+grain+blot,0,255);d.data[i+3]=255;
   }
   c.putImageData(d,0,0);
   if(kind==='wood'){
    c.strokeStyle='rgba(63,42,22,.23)';c.lineWidth=1.2;for(let j=0;j<52;j++){const y=rand()*256;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(80,y+rand()*7-3,155,y+rand()*8-4,256,y+rand()*5-2);c.stroke();}
    c.strokeStyle='rgba(53,41,24,.45)';c.lineWidth=3;[4,251].forEach(y=>{c.beginPath();c.moveTo(0,y);c.lineTo(256,y);c.stroke();});
   }else{
    for(let i=0;i<70;i++){c.fillStyle=kind==='rust'?'rgba(48,38,28,.22)':'rgba(31,34,31,.14)';c.fillRect(rand()*256,rand()*256,rand()*9+1,rand()*8+1);}
   }
   const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t;
 }
 const maps={concrete:texture('concrete'),wood:texture('wood'),rust:texture('rust')};
 const groundCanvas=document.createElement('canvas');groundCanvas.width=groundCanvas.height=WORLD.textureSize;
 const groundContext=groundCanvas.getContext('2d'),groundImage=groundContext.createImageData(WORLD.textureSize,WORLD.textureSize);
 groundImage.data.set(makeGroundTexture());groundContext.putImageData(groundImage,0,0);
 maps.floor=new T.CanvasTexture(groundCanvas);maps.floor.colorSpace=T.SRGBColorSpace;maps.floor.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 const mat=(color,map=null,extra={})=>new T.MeshStandardMaterial({color,map,roughness:.92,metalness:.07,flatShading:true,...extra});
 const mats={floor:mat(0xffffff,maps.floor),wall:mat(0xc8c3ac,maps.concrete),trim:mat(0x745a43),rust:mat(0xdca487,maps.rust),wood:mat(0xeedcc0,maps.wood),concrete:mat(0xf1ede1,maps.concrete),dark:mat(0x363d3b),olive:mat(0x7d8771),white:mat(0xc2bca8),skin:mat(0xae9678),jeans:mat(0x475c66),boots:mat(0x2b2924),head:mat(0x463e30),mark:new T.MeshBasicMaterial({color:0xe5c786}),safety:new T.MeshBasicMaterial({color:0xdac866})};
 const boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.IcosahedronGeometry(1,1),cylGeo=new T.CylinderGeometry(1,1,1,12);
 const meshes=new Map(),beams=[],sparkData=[];
 const mkBox=(w,h,d,m,x=0,y=0,z=0,parent=scene)=>{const b=new T.Mesh(boxGeo,m);b.position.set(x,y,z);b.scale.set(w,h,d);b.castShadow=true;b.receiveShadow=true;parent.add(b);return b;};
 // Low-poly mainland surrounds a true flat, open build parcel.
 const terrainData=makeTerrainData(),terrainGeo=new T.BufferGeometry();
 terrainGeo.setAttribute('position',new T.BufferAttribute(terrainData.positions,3));terrainGeo.setAttribute('color',new T.BufferAttribute(terrainData.colors,3));terrainGeo.setIndex(new T.BufferAttribute(terrainData.indices,1));terrainGeo.computeVertexNormals();
 const terrain=new T.Mesh(terrainGeo,new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,flatShading:true,roughness:1}));terrain.receiveShadow=true;scene.add(terrain);
 const water=new T.Mesh(new T.PlaneGeometry(WORLD.halfX*2+8,WORLD.halfZ*2+8),mat(0x7e9b98,null,{roughness:.82,metalness:.08}));water.rotation.x=-Math.PI/2;water.position.y=WORLD.waterLevel;scene.add(water);
 const boundary=CFG.halfX,depth=CFG.halfZ;
 const floor=new T.Mesh(new T.PlaneGeometry(boundary*2+.04,depth*2+.04),mats.floor);floor.rotation.x=-Math.PI/2;floor.position.y=.002;floor.receiveShadow=true;scene.add(floor);
 // The actual Rapier boundary is unchanged. Thin translucent parcel lines show
 // exactly where objects and avatars are constrained without an industrial wall.
 const barrier=new T.MeshBasicMaterial({color:0xd2c469,transparent:true,opacity:.085,depthWrite:false,side:T.DoubleSide});
 const rail=new T.MeshBasicMaterial({color:0xd1bb57,transparent:true,opacity:.85});
 for(const sign of [-1,1]){
   const a=mkBox(.06,1.64,depth*2,barrier,sign*boundary,.82,0);a.castShadow=false;a.receiveShadow=false;
   const b=mkBox(boundary*2,1.64,.06,barrier,0,.82,sign*depth);b.castShadow=false;b.receiveShadow=false;
   const l=mkBox(.06,.018,depth*2,rail,sign*boundary,.016,0);l.castShadow=false;
   const m=mkBox(boundary*2,.018,.06,rail,0,.016,sign*depth);m.castShadow=false;
   const t=mkBox(.024,.024,depth*2,rail,sign*boundary,1.64,0);t.castShadow=false;
   const u=mkBox(boundary*2,.024,.024,rail,0,1.64,sign*depth);u.castShadow=false;
 }
 // Subtle build grid at four-metre intervals, not an industrial court.
 const linePoints=[];
 for(let x=-boundary;x<=boundary;x+=4){linePoints.push(x,.012,-depth,x,.012,depth);}
 for(let z=-depth+.5;z<=depth;z+=4){linePoints.push(-boundary,.012,z,boundary,.012,z);}
 const gridGeometry=new T.BufferGeometry();gridGeometry.setAttribute('position',new T.Float32BufferAttribute(linePoints,3));scene.add(new T.LineSegments(gridGeometry,new T.LineBasicMaterial({color:0xb7c0a1,transparent:true,opacity:.22})));
 // Adjacent plywood builds, incomplete platforms and a few mainland parcel slabs.
 // Instances are grouped by material and all remain outside the collision area.
 const decor=sandboxProps(),decorDummy=new T.Object3D();
 for(const kind of new Set(decor.map(p=>p.mat))){
   const parts=decor.filter(p=>p.mat===kind),inst=new T.InstancedMesh(boxGeo,mats[kind],parts.length);
   parts.forEach((p,i)=>{decorDummy.position.set(p.x,p.y+terrainHeight(p.x,p.z),p.z);decorDummy.rotation.set(0,0,0);decorDummy.scale.set(p.w,p.h,p.d);decorDummy.updateMatrix();inst.setMatrixAt(i,decorDummy.matrix);});
   inst.instanceMatrix.needsUpdate=true;inst.castShadow=true;inst.receiveShadow=true;inst.computeBoundingSphere();scene.add(inst);
 }
 // Small, readable sandbox sign on the neighboring parcel. No collision hazard.
 const signCanvas=document.createElement('canvas');signCanvas.width=384;signCanvas.height=128;const sc=signCanvas.getContext('2d');
 sc.fillStyle='#d0c8a7';sc.fillRect(0,0,384,128);sc.strokeStyle='#525947';sc.lineWidth=7;sc.strokeRect(4,4,376,120);
 sc.fillStyle='#363f32';sc.font='bold 39px monospace';sc.textAlign='center';sc.fillText('SANDBOX',192,57);sc.font='bold 19px monospace';sc.fillText('BUILD ENABLED',192,91);
 const signMap=new T.CanvasTexture(signCanvas);signMap.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(4.1,1.37),new T.MeshBasicMaterial({map:signMap,side:T.DoubleSide}));sign.position.set(-15.8,1.55,3.3);sign.rotation.y=Math.atan2(CAMERA.x,CAMERA.z);scene.add(sign);
 mkBox(.14,1.7,.14,mats.wood,-16.95,.72,3.3);mkBox(.14,1.7,.14,mats.wood,-14.65,.72,3.3);
 // A dotted parcel coordinate marker in the middle, unobtrusive under gameplay.
 const centerMark=new T.Mesh(new T.RingGeometry(.35,.39,32),new T.MeshBasicMaterial({color:0xb9b48a,transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false}));centerMark.rotation.x=-Math.PI/2;centerMark.position.y=.018;scene.add(centerMark);
 const markerGeo=new T.RingGeometry(.68,.73,40),markerMat=new T.MeshBasicMaterial({color:0xe9c58b,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false});
 const playerRing=new T.Mesh(markerGeo,markerMat);playerRing.rotation.x=-Math.PI/2;playerRing.position.y=.037;scene.add(playerRing);
 // Original, recognizable early virtual-world avatar silhouette, no trademarked model.
 const actor=new T.Group();scene.add(actor);
 const body=new T.Group();actor.add(body);
 const torso=mkBox(.58,.60,.29,mats.white,0,.23,0,body);mkBox(.48,.18,.28,mats.jeans,0,-.11,0,body);
 mkBox(.38,.38,.34,mats.skin,0,.76,0,body);mkBox(.40,.11,.36,mats.head,0,.94,-.018,body);
 const arms=[],legs=[];
 for(const sign of [-1,1]){
   const arm=new T.Group();arm.position.set(sign*.36,.46,0);body.add(arm);
   mkBox(.15,.36,.16,mats.white,0,-.12,0,arm);mkBox(.14,.22,.15,mats.skin,0,-.38,0,arm);arms.push(arm);
   const leg=new T.Group();leg.position.set(sign*.145,-.19,0);body.add(leg);
   mkBox(.25,.49,.23,mats.jeans,0,-.20,0,leg);mkBox(.27,.13,.35,mats.boots,0,-.47,.05,leg);legs.push(leg);
 }
 const aimIndicator=new T.Mesh(new T.ConeGeometry(.18,.58,3),new T.MeshBasicMaterial({color:0xe7bd78}));aimIndicator.rotation.x=Math.PI/2;aimIndicator.position.set(0,-.57,1);actor.add(aimIndicator);
 // Objective pickups: low-profile holographic markers with unique glyphs and shapes.
 const pickupMeshes=new Map(),pickupGos={boost:new T.OctahedronGeometry(.38),shield:new T.IcosahedronGeometry(.37,0),pulse:new T.TorusGeometry(.27,.10,6,16),repair:new T.BoxGeometry(.52,.52,.52)};
 const pickupRingGeo=new T.TorusGeometry(.67,.027,6,32);
 const pickupStyles={};
 for(const [kind,spec] of Object.entries(POWERS)){
   const cv=document.createElement('canvas');cv.width=320;cv.height=84;const c=cv.getContext('2d');
   const hex='#'+spec.color.toString(16).padStart(6,'0');
   c.fillStyle='rgba(12,17,15,.94)';c.fillRect(0,5,320,74);c.fillStyle=hex;c.fillRect(0,5,4,74);c.strokeStyle=hex;c.lineWidth=2;c.strokeRect(1,6,318,72);
   c.textAlign='center';c.textBaseline='middle';c.font='bold 28px monospace';c.fillStyle=hex;c.fillText(spec.glyph+'  '+spec.short,160,43);
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
   pickupStyles[kind]={label:new T.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:false}),core:new T.MeshStandardMaterial({color:spec.color,emissive:spec.color,emissiveIntensity:.45,roughness:.45,metalness:.18,flatShading:true}),ring:new T.MeshBasicMaterial({color:spec.color,transparent:true,opacity:.9})};
 }
 function addPickup(p){
   const style=pickupStyles[p.kind],group=new T.Group(),core=new T.Mesh(pickupGos[p.kind],style.core),ring=new T.Mesh(pickupRingGeo,style.ring),label=new T.Sprite(style.label);
   group.position.set(p.x,0,p.z);core.position.y=.62;core.rotation.x=.45;ring.rotation.x=-Math.PI/2;ring.position.y=.075;label.position.y=1.42;label.scale.set(2.6,.68,1);label.renderOrder=9;group.add(core,ring,label);scene.add(group);pickupMeshes.set(p.id,{group,core,ring,label});
 }
 function removePickup(id){const q=pickupMeshes.get(id);if(q){scene.remove(q.group);pickupMeshes.delete(id);}}
 const pulseMat=new T.MeshBasicMaterial({color:POWERS.pulse.color,side:T.DoubleSide,transparent:true,opacity:0,depthWrite:false});
 const pulseMesh=new T.Mesh(new T.RingGeometry(.90,1,72),pulseMat);pulseMesh.rotation.x=-Math.PI/2;pulseMesh.visible=false;scene.add(pulseMesh);
 let pulseLife=0,pulseRadius=0;
 const shieldMesh=new T.Mesh(new T.RingGeometry(.92,1.03,40),new T.MeshBasicMaterial({color:POWERS.shield.color,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false}));shieldMesh.rotation.x=-Math.PI/2;shieldMesh.visible=false;scene.add(shieldMesh);
 const shapeMat=[mats.wood,mats.rust,mats.concrete,mats.olive,mats.dark];
 function addJunk(j){
   let geo=boxGeo,mesh;
   if(j.kind===2&&j.tier>1){geo=sphereGeo;mesh=new T.Mesh(geo,shapeMat[j.kind]);mesh.scale.setScalar(j.h);}
   else if(j.kind===3&&j.tier>1){geo=cylGeo;mesh=new T.Mesh(geo,shapeMat[j.kind]);mesh.scale.set(j.h*.94,j.h*1.30,j.h*.94);}
   else{mesh=new T.Mesh(geo,shapeMat[j.kind%5]);mesh.scale.setScalar(j.h*2);}
   mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.itemId=j.id;scene.add(mesh);meshes.set(j.id,mesh);
 }
 function removeJunk(id){const m=meshes.get(id);if(m){scene.remove(m);meshes.delete(id);}}
 const beamGeom=new T.CylinderGeometry(.035,.035,1,6),beamMat=new T.MeshBasicMaterial({color:0xffd8a0,transparent:true,depthWrite:false});
 const beamPool=[];
 for(let i=0;i<CFG.maxBeams;i++){const m=new T.Mesh(beamGeom,beamMat.clone());m.visible=false;scene.add(m);beamPool.push({mesh:m,life:0});}
 const sparkGeo=new T.TetrahedronGeometry(.085,0),sparkMat=new T.MeshBasicMaterial({color:0xffffff,vertexColors:false});
 const sparkMesh=new T.InstancedMesh(sparkGeo,sparkMat,CFG.maxSparks);sparkMesh.frustumCulled=false;sparkMesh.count=0;scene.add(sparkMesh);
 const dummy=new T.Object3D(),sparkColor=new T.Color(),vA=new T.Vector3(),vB=new T.Vector3(),axis=new T.Vector3(0,1,0),raycaster=new T.Raycaster(),groundPlane=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3();
 const sparkColors=[0xdca368,0xe9d4ad,0xd7cdb5,0xc0c9aa];
 function beam(data){
   let slot=beamPool.find(b=>b.life<=0);if(!slot)slot=beamPool[0];const {start,end}=data;vA.set(start.x,start.y,start.z);vB.set(end.x,end.y,end.z);const dir=vB.clone().sub(vA),len=dir.length();if(len<.02)return;
   slot.life=.12;slot.mesh.visible=true;slot.mesh.position.copy(vA).addScaledVector(dir,.5);slot.mesh.quaternion.setFromUnitVectors(axis,dir.normalize());slot.mesh.scale.set(1,len,1);slot.mesh.material.opacity=1;slot.mesh.material.color.setHex(data.boosted?POWERS.boost.color:0xffd8a0);
 }
 function sparks(data,damage=false){
   const n=damage?18:10+data.tier*5;for(let i=0;i<n&&sparkData.length<CFG.maxSparks;i++){
    const a=rand()*Math.PI*2,speed=1.5+rand()*4.5;const pos=data.p||data;
    sparkData.push({x:pos.x,y:pos.y+.12,z:pos.z,vx:Math.cos(a)*speed,vy:2+rand()*3,vz:Math.sin(a)*speed,life:.25+rand()*.45,angle:rand()*6.3,color:damage?0xe09a79:sparkColors[i%sparkColors.length]});
   }
 }
 function clear(){for(const id of [...meshes.keys()])removeJunk(id);for(const id of [...pickupMeshes.keys()])removePickup(id);pulseLife=0;pulseMesh.visible=false;shieldMesh.visible=false;sparkData.length=0;sparkMesh.count=0;for(const b of beamPool){b.life=0;b.mesh.visible=false;}}
 function visualEvent(type,data){if(type==='spawn')addJunk(data);else if(type==='remove')removeJunk(data);else if(type==='returned')sparks(data);else if(type==='damage')sparks(data,true);else if(type==='beam')beam(data);else if(type==='powerSpawn')addPickup(data);else if(type==='powerRemove')removePickup(data);else if(type==='powerPulse'){pulseLife=.58;pulseRadius=data.radius;pulseMesh.position.set(data.x,.055,data.z);pulseMesh.visible=true;}else if(type==='clear')clear();}
 function target(pointer){
   camera.updateMatrixWorld();
   raycaster.setFromCamera({x:pointer.x*2-1,y:1-pointer.y*2},camera);
   const hits=raycaster.intersectObjects([...meshes.values()],false);
   if(hits.length){const p=hits[0].object.position;return {x:p.x,y:p.y,z:p.z};}
   if(raycaster.ray.intersectPlane(groundPlane,point))return {x:point.x,y:.4,z:point.z};return null;
 }
 let prevW=0,prevH=0;
 function resize(force=false){
   const w=Math.max(240,Math.floor(host.clientWidth)),h=Math.max(160,Math.floor(host.clientHeight));if(!force&&w===prevW&&h===prevH)return;prevW=w;prevH=h;
   const cap=quality==='HIGH'?1200:800,pixelRatio=Math.min(quality==='HIGH'?1.35:1,devicePixelRatio||1,cap/w);renderer.setPixelRatio(pixelRatio);renderer.setSize(w,h,false);
   const fit=cameraFit(w,h);camera.left=fit.left;camera.right=fit.rightEdge;camera.top=fit.top;camera.bottom=fit.bottom;camera.zoom=zoom;camera.updateProjectionMatrix();
 }
 function setZoom(value){zoom=clampZoom(value);camera.zoom=zoom;camera.updateProjectionMatrix();return zoom;}
 function setQuality(value){
   quality=value;renderer.shadowMap.enabled=value==='HIGH';sun.castShadow=value==='HIGH';resize(true);
 }
 function render(snapshot,dt){
   resize();const {state,player,items,powers}=snapshot,p=player.p,v=player.v;
   const focus=cameraFocus(p,zoom);camera.position.set(CAMERA.x+focus.x,CAMERA.y,CAMERA.z+focus.z);camera.lookAt(focus.x,0,focus.z);camera.updateMatrixWorld();
   actor.position.set(p.x,p.y-.02,p.z);actor.rotation.y=player.angle;
   const speed=Math.min(1,Math.hypot(v.x,v.z)/CFG.speed);
   const swing=Math.sin(state.elapsed*13)*.49*speed;
   legs[0].rotation.x=swing;legs[1].rotation.x=-swing;arms[0].rotation.x=-swing*.72;arms[1].rotation.x=swing*.72;
   actor.visible=state.immunity<=0||Math.floor(state.elapsed*10)%2===0;playerRing.position.set(p.x,.037,p.z);playerRing.visible=true;
   markerMat.color.setHex(powers.timers.boost>0?POWERS.boost.color:0xe9c58b);
   shieldMesh.visible=powers.timers.shield>0;shieldMesh.position.set(p.x,.049,p.z);shieldMesh.material.opacity=.7+Math.sin(state.elapsed*8)*.18;
   for(const pickup of powers.pickups.values()){
     const q=pickupMeshes.get(pickup.id);if(!q)continue;
     const age=powers.clock-pickup.born,left=pickup.expires-powers.clock;
     q.core.position.y=.62+Math.sin(age*3.6+pickup.id)*.13;q.core.rotation.y=age*1.65;q.core.rotation.x=.48+Math.sin(age)*.15;
     q.ring.rotation.z=age*.9;q.group.visible=left>2.5||Math.floor(left*7)%2===0;
   }
   if(pulseLife>0){pulseLife=Math.max(0,pulseLife-dt);const progress=1-pulseLife/.58;pulseMesh.visible=pulseLife>0;pulseMesh.scale.setScalar(.25+pulseRadius*progress);pulseMat.opacity=pulseLife/.58*.94;}

   for(const j of items.values()){const m=meshes.get(j.id);if(!m)continue;const t=j.body.translation(),q=j.body.rotation();m.position.set(t.x,t.y,t.z);m.quaternion.set(q.x,q.y,q.z,q.w);}
   for(const b of beamPool){b.life=Math.max(0,b.life-dt);b.mesh.visible=b.life>0;if(b.mesh.visible)b.mesh.material.opacity=b.life/.12;}
   for(let i=sparkData.length-1;i>=0;i--){const s=sparkData[i];s.life-=dt;if(s.life<=0){sparkData.splice(i,1);continue;}s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.vy-=dt*12;if(s.y<.1){s.y=.1;s.vy=Math.abs(s.vy)*.24;}}
   sparkMesh.count=sparkData.length;for(let i=0;i<sparkData.length;i++){const s=sparkData[i];dummy.position.set(s.x,s.y,s.z);dummy.rotation.set(s.angle+s.life*5,s.angle,s.life*6);dummy.scale.setScalar(.75+s.life);dummy.updateMatrix();sparkMesh.setMatrixAt(i,dummy.matrix);sparkColor.setHex(s.color);sparkMesh.setColorAt(i,sparkColor);}
   sparkMesh.instanceMatrix.needsUpdate=true;if(sparkMesh.instanceColor)sparkMesh.instanceColor.needsUpdate=true;
   renderer.render(scene,camera);
 }
 return {forward:f,right,target,render,visualEvent,setQuality,setZoom,get zoom(){return zoom},get quality(){return quality},renderer};
}
