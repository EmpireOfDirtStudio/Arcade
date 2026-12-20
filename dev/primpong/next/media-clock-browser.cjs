'use strict';
// Optional browser integration smoke. Uses a generated local media fixture; no soundtrack copy.
// Run: CHROMIUM_PATH=/path/to/chromium node dev/primpong/next/media-clock-browser.cjs
const assert=require('node:assert/strict'), fs=require('node:fs'), http=require('node:http'), os=require('node:os'), path=require('node:path');
const {execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..');
const fixtureDir=fs.mkdtempSync(path.join(os.tmpdir(),'prim-clock-'));
const fixture=path.join(fixtureDir,'fixture.mp4');
const mime={'.html':'text/html; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.gif':'image/gif','.woff2':'font/woff2','.js':'text/javascript','.css':'text/css'};
const server=http.createServer((req,res)=>{
  const name=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!name.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  const p=fs.statSync(name,{throwIfNoEntry:false})?.isDirectory()?path.join(name,'index.html'):name;
  if(!fs.existsSync(p)){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});
  fs.createReadStream(p).pipe(res);
});
const visible=(page,id)=>page.locator(id).waitFor({state:'visible',timeout:12000});
async function run(){
 let browser;
 try{
  execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=purple:s=160x90:r=15','-f','lavfi','-i','sine=frequency=110','-t','45','-c:v','libx264','-c:a','aac','-movflags','+faststart',fixture]);
  const body=fs.readFileSync(fixture);
  await new Promise((ok,fail)=>server.listen(0,'127.0.0.1',ok).once('error',fail));
  const url='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1250,height:900}});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error'&&/content security policy|refused to execute/i.test(e.text()))errors.push(e.text());});
  await page.route('**/*',async route=>{
   const req=route.request();
   if(req.resourceType()!=='media'||req.url().startsWith(url))return route.continue();
   const h={'Content-Type':'video/mp4','Access-Control-Allow-Origin':'*','Accept-Ranges':'bytes'};
   const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers().range||'');
   if(!range)return route.fulfill({status:200,headers:h,body});
   const start=Number(range[1]),end=Math.min(body.length-1,range[2]?Number(range[2]):body.length-1);
   if(start>end)return route.fulfill({status:416,headers:{...h,'Content-Range':'bytes */'+body.length}});
   return route.fulfill({status:206,headers:{...h,'Content-Range':`bytes ${start}-${end}/${body.length}`},body:body.subarray(start,end+1)});
  });
  try{
   await page.goto(url+'/games/prim-pong/play.html');
   await visible(page,'#launch');
   await page.locator('#orbit-preview').click();
   await page.waitForFunction(()=>[...document.querySelectorAll('video,audio')].some(e=>!e.paused&&!e.seeking&&e.currentTime>0),null,{timeout:10000});
   await page.locator('#orbit-preview').click();
   await page.locator('#launch').click();
   await visible(page,'#cabinet');
   await page.waitForFunction(()=>document.querySelector('#phase').textContent.startsWith('LIVE'),null,{timeout:10000});
   await page.evaluate(()=>[...document.querySelectorAll('video,audio')].find(e=>!e.paused).dispatchEvent(new Event('waiting')));
   await page.waitForFunction(()=>document.querySelector('#phase').textContent==='SYNC BUFFERING');
   assert.ok(await page.locator('#strike-p1').isDisabled());
   await page.evaluate(()=>[...document.querySelectorAll('video,audio')].find(e=>!e.paused).dispatchEvent(new Event('playing')));
   await page.waitForFunction(()=>document.querySelector('#phase').textContent.startsWith('LIVE'));
   await page.evaluate(()=>[...document.querySelectorAll('video,audio')].find(e=>!e.paused).currentTime=12);
   await page.waitForFunction(()=>[...document.querySelectorAll('video,audio')].some(e=>!e.paused&&!e.seeking&&e.currentTime>=12)
     &&document.querySelector('#phase').textContent.startsWith('LIVE'));
   await page.locator('#pause').click();
   assert.equal(await page.locator('#phase').textContent(),'SIM PAUSED');
   await page.locator('#pause').click();
   await page.waitForFunction(()=>document.querySelector('#phase').textContent.startsWith('LIVE'));
   await page.evaluate(()=>{const e=[...document.querySelectorAll('video,audio')].find(e=>!e.paused);e.currentTime=e.duration-.1;});
   await page.waitForFunction(()=>document.querySelector('#phase').textContent==='MATCH COMPLETE');
   assert.ok(await page.evaluate(()=>[...document.querySelectorAll('video,audio')].some(e=>!e.paused&&e.loop)));
   if(await page.locator('#record-entry').isVisible())await page.locator('#record-skip').click();
   await page.locator('#return-lobby').click();
   await visible(page,'#lobby');
   assert.ok(await page.evaluate(()=>[...document.querySelectorAll('video,audio')].every(e=>e.paused&&!e.getAttribute('src'))));
   assert.deepEqual(errors,[]);
   console.log('PASS play.html: fixture preview, first match, waiting/playing, actual seek, pause/resume, actual track end, return to lobby, and no script/CSP errors.');
  }catch(e){
   console.error(await page.evaluate(()=>({phase:document.querySelector('#phase')?.textContent,media:[...document.querySelectorAll('video,audio')].map(v=>({src:v.currentSrc,ready:v.readyState,t:v.currentTime,paused:v.paused,err:v.error?.message})),lobby:document.querySelector('#lobby')?.innerText?.slice(-400)})));
   throw e;
  }
 } finally {
  await browser?.close();server.close();fs.rmSync(fixtureDir,{force:true,recursive:true});
 }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
