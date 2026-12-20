'use strict';
// Read-only browser observation of existing hosted media. No fixture/audio source is written.
const assert=require('node:assert/strict');
const fs=require('node:fs'), http=require('node:http'), path=require('node:path');
const {createHash}=require('node:crypto'), {chromium}=require('playwright');
const root=fs.realpathSync(process.argv[2]||path.resolve(__dirname,'../../..'));
const seconds=Number(process.env.SAMPLE_SECONDS)||24;
const profile=process.argv.slice(3);
const tracks=profile.length?profile:['Subsonic','Dark Rain'];
const offsets={'Subsonic':42,'Dark Rain':0};
const mime={'.html':'text/html; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.js':'text/javascript','.css':'text/css'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
 if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 const p=fs.statSync(f,{throwIfNoEntry:false})?.isDirectory()?path.join(f,'index.html'):f;
 if(!fs.existsSync(p)){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});
 fs.createReadStream(p).pipe(res);
});
function capture(){
 const audit={rows:[],running:false,steering:false,waits:0,seeks:0};
 window.hostedRhythmAudit=audit;
 document.addEventListener('waiting',()=>{if(audit.running)audit.waits++;},true);
 document.addEventListener('seeking',()=>{if(audit.running)audit.seeks++;},true);
 let concept;
 Object.defineProperty(window,'PrimPongConcept',{configurable:true,get:()=>concept,set(v){
  const create=v.createGame;
  concept={...v,createGame(...args){
   const g=create(...args),step=g.step,drain=g.drain,{C}=v;
   g.step=(dt,input)=>{
    if(audit.steering&&g.state.phase==='play'){
     const b=g.state.balls[0];
     if(b&&Number.isFinite(b.x)&&Number.isFinite(b.vx)&&Math.abs(b.vx)>.01){
      const portion=b.vx<0?0:1,d=portion===0?1:-1;
      const plane=(portion===0?-C.paddleX:C.paddleX)+d*(.28+C.ball);
      const t=Math.max(0,(plane-b.x)/b.vx),wall=C.halfZ-C.ball;
      const reflect=z=>{let folded=((z+wall)%(4*wall)+4*wall)%(4*wall);return folded<=2*wall?folded-wall:3*wall-folded;};
      const z=reflect(b.z+b.vz*t), limit=C.halfZ-g.half(portion)-.12;
      // Legal paddle target only. The actual engine applies speed/limits, effects and collision.
      const target=Math.max(-limit,Math.min(limit,z+(portion===0?.55:-.55)));
      input={...input,targets:portion===0?[target,null]:[null,target]};
     }
    }
    step(dt,input);
   };
   g.drain=()=>{
    const events=drain();
    if(audit.running&&audit.rows.length<1000){
     const el=[...document.querySelectorAll('audio,video')].find(e=>e.currentSrc&&!e.paused&&!e.seeking);
     for(const e of events)if(e.main&&(e.type==='hit'||e.type==='wall')){
      audit.rows.push({kind:e.type, cue:e.cue, cueTime:e.cueTime, paired:Number.isFinite(e.error),
       reportedOffsetMs:Number.isFinite(e.error)?e.error*1000:null,
       drainOffsetMs:el&&Number.isFinite(e.cueTime)?(el.currentTime-e.cueTime)*1000:null,
       locked:e.synced, mediaTime:el?.currentTime??null, playbackRate:el?.playbackRate??null});
     }
    }
    return events;
   };
   return g;
  }};
 }});
}
function metrics(rows,key){
 const vals=rows.map(r=>r[key]).filter(Number.isFinite).sort((a,b)=>Math.abs(a)-Math.abs(b));
 const percentile=(p)=>vals.length?Math.round(Math.abs(vals[Math.ceil(p*vals.length)-1])*100)/100:null;
 return {n:vals.length,absMedianMs:percentile(.5),absP90Ms:percentile(.9),absMaxMs:percentile(1)};
}
async function observe(browser,url,title){
 const ctx=await browser.newContext({viewport:{width:1200,height:850},ignoreHTTPSErrors:true,reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',e=>{if(e.type()==='error'&&/content security policy|refused to execute/i.test(e.text()))errors.push(e.text());});
 try {
  await page.addInitScript(capture);
  await page.goto(url+'/games/prim-pong/');
  await page.getByRole('link',{name:'PRESS START'}).click();
  await page.waitForURL('**/play.html');
  await page.evaluate(()=>{const mode=document.querySelector('#mode'),rule=document.querySelector('#match-rule');mode.value='local';rule.value='track';rule.dispatchEvent(new Event('change'));window.hostedRhythmAudit.steering=true;});
  await page.getByRole('button',{name:new RegExp('^Select '+title+'(?: by|$)','i')}).click({force:true});
  assert.match(await page.locator('#selected-title').textContent(),new RegExp(title,'i'));
  await page.locator('#launch').click();
  await page.waitForFunction(()=>document.querySelector('#phase').textContent.startsWith('LIVE'),null,{timeout:20000});
  const start=process.env.SAMPLE_FROM_START==='1'?0:(offsets[title]||0);
  if(start>0){
   // Play naturally into this window. Hosted MP4 byte-range seeks may time out in
   // browser/proxy combinations; changing the media playback rate would confound timing.
   await page.waitForFunction(value=>[...document.querySelectorAll('audio,video')].some(e=>e.currentSrc&&!e.paused&&!e.seeking&&e.readyState>=3&&e.currentTime>=value)
    &&document.querySelector('#phase').textContent.startsWith('LIVE'),start,{timeout:(start*3+25)*1000});
  }
  const begin=await page.evaluate(()=>{
   const el=[...document.querySelectorAll('audio,video')].find(e=>e.currentSrc&&!e.paused&&e.readyState>=2);
   if(!el)throw Error('No active HTML media element');
   window.hostedRhythmAudit.running=true;
   return {time:el.currentTime,duration:el.duration,ready:el.readyState,source:el.currentSrc};
  });
  assert.match(begin.source,/^https:\/\/empireofdirtstudio\.github\.io\/Muisc\//);
  await new Promise(resolve=>setTimeout(resolve,seconds*1000));
  const final=await page.evaluate(()=>{
   const el=[...document.querySelectorAll('audio,video')].find(e=>e.currentSrc&&!e.paused);
   const audit=window.hostedRhythmAudit;audit.running=false;audit.steering=false;
   return {rows:audit.rows,waits:audit.waits,seeks:audit.seeks,time:el?.currentTime??null};
  });
  assert.deepEqual(errors,[]);assert(final.time>begin.time+3);
  const paired=final.rows.filter(r=>r.paired), locked=paired.filter(r=>r.locked).length;
  return {track:title,startRequested:start,begin,endMediaTime:final.time,wallSeconds:seconds,waits:final.waits,seeks:final.seeks,
   realContacts:final.rows.length,wallContacts:final.rows.filter(x=>x.kind==='wall').length,
   paddleContacts:final.rows.filter(x=>x.kind==='hit').length,paired:paired.length,locked,
   reported:metrics(paired,'reportedOffsetMs'),mediaAtDrain:metrics(paired,'drainOffsetMs'),
   rows:final.rows};
 } finally {await ctx.close();}
}
(async()=>{
 let browser;
 try{
  await new Promise((ok,fail)=>server.listen(0,'127.0.0.1',ok).once('error',fail));
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
   proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'localhost,127.0.0.1'}:undefined,
   args:['--no-sandbox','--disable-dev-shm-usage']});
  const source=createHash('sha256').update(fs.readFileSync(path.join(root,'games/prim-pong/play.html'))).digest('hex');
  const result={sourceSha256:source,notes:'One or more streamed tracks over actual local intro -> play entry. Instrumented observed collision events and legal steering only. Scores and physical state not injected.',tracks:[]};
  for(const t of tracks){try{result.tracks.push(await observe(browser,origin,t));}catch(e){result.tracks.push({track:t,error:String(e)});}}
  console.log(JSON.stringify(result,null,2));if(result.tracks.some(t=>t.error))process.exitCode=1;
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
