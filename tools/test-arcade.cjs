// Dependency-free catalog, navigation and BAN EVADER model regression checks.
// Run from any directory: node tools/test-arcade.cjs
'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const root=path.join(__dirname,'..'), read=p=>fs.readFileSync(path.join(root,p),'utf8');
const index=read('index.html'), catalogSource=read('catalog.js'), launcher=read('launcher.js');
const catalog=vm.runInNewContext(catalogSource+'\nELSWEYR_GAMES');
assert.ok(catalog.length>=1);
assert.equal(new Set(catalog.map(g=>g.slug)).size,catalog.length);
const fallbacks=[...index.matchAll(/href="\.\/games\/([a-z0-9-]+)\/"/g)].map(m=>m[1]);
assert.deepEqual(fallbacks,Array.from(catalog,g=>g.slug));
for(const g of catalog){
 assert.match(g.slug,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
 for(const k of ['title','version','genre','description'])assert.ok(typeof g[k]==='string'&&g[k].trim());
 const html=read('games/'+g.slug+'/index.html');assert.match(html,/<title>[^<]+<\/title>/i);
 const png=fs.readFileSync(path.join(root,'games',g.slug,'cover.png'));
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(png.readUInt32BE(16),960);assert.equal(png.readUInt32BE(20),g.slug==='prim-pong'?540:480);
}
for(const f of ['catalog.js','launcher.js','arcade.css'])assert.ok(index.includes('./'+f)&&fs.existsSync(path.join(root,f)));
console.log('PASS: unique catalog entries, fallback sync, real game pages, cover dimensions and root assets.');
function mockNode(tag='div'){
 return {tag,children:[],hidden:false,handlers:{},value:'',classes:new Set(),setAttribute(k,v){this[k]=v},append(...n){this.children.push(...n)},addEventListener(k,f){this.handlers[k]=f},classList:{add(){}}};
}
function render(list){
 const els=Object.fromEntries(['games','catalog-count','search-label','search','empty','fallback'].map(x=>[x,mockNode()]));
 els['search-label'].hidden=true;els.empty.hidden=true;
 const ctx={document:{getElementById:id=>els[id],createElement:tag=>mockNode(tag)}};
 if(list!==undefined)ctx.ELSWEYR_GAMES=list;
 vm.runInNewContext(launcher,ctx);return els;
}
const els=render(catalog);
assert.equal(els.games.children.length,catalog.length);assert.equal(els.fallback.hidden,true);
const links=els.games.children;
for(let i=0;i<links.length;i++){const g=catalog[i],a=links[i];assert.equal(a.href,'./games/'+g.slug+'/');assert.equal(a['aria-label'],'Play '+g.title);assert.equal(a.children[0].src,'./games/'+g.slug+'/cover.png'+(g.coverRevision?'?v='+g.coverRevision:''));assert.equal(a.children[1].children[0].children[0].textContent,g.version);}
els.search.value='not-a-real-title';els.search.handlers.input();assert.ok(links.every(a=>a.hidden));assert.equal(els.empty.hidden,false);
els.search.value='';els.search.handlers.input();assert.ok(links.every(a=>!a.hidden));assert.equal(els.empty.hidden,true);
const missing=render();assert.equal(missing.fallback.hidden,false);assert.equal(missing.games.children.length,0);
const invalid=render([...catalog,catalog[0],{slug:'../bad',title:'bad'},{}]);assert.equal(invalid.games.children.length,catalog.length);
const expanded=render([...catalog,...Array.from({length:5},(_,i)=>({...catalog[0],slug:'future-'+i,title:'FUTURE '+i}))]);assert.equal(expanded['search-label'].hidden,false);
links[0].children[0].handlers.error();assert.equal(links[0].children[0].hidden,true);
console.log('PASS: launcher rendering, version labels, search, empty state, missing manifest fallback, invalid/duplicate entries, future games and image failure.');
const ban=read('games/ban-evader/index.html'), script=ban.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(script);
const model=vm.runInNewContext(script.split('// ===== Original procedural arcade artwork. =====')[0]+'\n({createGame,createVisualChaos,topFive,STEP,PX,PHYS_NUDGE})');
const g=model.createGame({random:()=>.5,physRandom:()=>.5,staffRandom:()=>.5}),s=g.s;
assert.ok(g.start());g.step(model.STEP,true);assert.ok(s.vy<0&&s.y<240);
g.pause();const state=[s.elapsed,s.y,s.distance];for(let i=0;i<60;i++)g.step(model.STEP,false);assert.deepEqual([s.elapsed,s.y,s.distance],state);g.pause();
g.reset();g.start();s.phys.active=true;s.phys.spawnUntil=-1;
s.phys.objects=[{x:model.PX,y:s.y-5,r:24,vy:0,angle:0,spin:0,hit:false}];const y=s.y;g.step(model.STEP,true);assert.ok(s.y>y+model.PHYS_NUDGE-2);assert.equal(s.phys.dir,1);assert.equal(s.phase,'play');
g.reset();g.start();s.phys.active=true;s.phys.spawnUntil=-1;
s.phys.objects=[{x:model.PX,y:s.y+5,r:24,vy:0,angle:0,spin:0,hit:false}];const y2=s.y;g.step(model.STEP,false);assert.ok(s.y<y2-model.PHYS_NUDGE+2);assert.equal(s.phys.dir,-1);
g.reset();g.start();s.staff.active=true;s.staff.spawnUntil=-1;s.staff.objects=[{x:model.PX,y:s.y,r:21}];g.step(model.STEP,false);assert.equal(s.phase,'over');assert.equal(s.cause,'BANNED BY DIMDUM LABS');
const rows=model.topFive(Array.from({length:8},(_,i)=>({name:'Pilot'+i,distance:i+1})),{name:'pilot0',distance:999});assert.equal(rows.length,5);assert.equal(rows[0].distance,999);
const chaos=model.createVisualChaos();let overlap=false,particles=0;
const st={phase:'play',elapsed:0,distance:1800,phys:{active:false},staff:{active:false}};
for(let i=0;i<6000;i++){st.elapsed=i*.025;const before=JSON.stringify(st);const v=chaos.update(st);assert.equal(JSON.stringify(st),before);assert.ok(v.activeEvents.length<=2);assert.ok(v.particles.length<=56);overlap||=v.activeEvents.length===2;particles=Math.max(particles,v.particles.length);}
assert.ok(overlap&&particles>0);st.phys.active=true;st.elapsed++;assert.equal(chaos.update(st).activeEvents.length,0);
chaos.setEnabled(false);st.phys.active=false;st.elapsed++;assert.equal(chaos.update(st).activeEvents.length,0);
let seed=283917,random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const flight=model.createGame({random,physRandom:random,staffRandom:random});let maxDistance=0,ends=0;
for(let i=0;i<120000;i++){const q=flight.s;if(q.phase!=='play'){if(q.phase==='over')ends++;flight.reset();flight.start();}const target=q.obstacles.find(o=>o.x+o.width>=model.PX)?.center??240;flight.step(model.STEP,q.y+q.vy*.15>target);maxDistance=Math.max(maxDistance,q.distance);assert.ok([q.y,q.vy,q.distance,q.elapsed].every(Number.isFinite));assert.ok(q.phys.objects.length<=4&&q.staff.objects.length<=2);assert.ok(q.obstacles.length<=5);}
assert.ok(ends>0&&maxDistance>100);
console.log('PASS: BAN EVADER lift, pause, both knockback directions, staff-ban contact, scores, cosmetic-only overlap, caps and 120,000 simulation ticks.');
