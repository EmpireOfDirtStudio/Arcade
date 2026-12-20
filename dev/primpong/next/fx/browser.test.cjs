'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const types={'preview.html':'text/html','preview.js':'text/javascript','next-trace.js':'text/javascript','subsonic.js':'text/javascript','preview.css':'text/css'};
(async()=>{
  const server=http.createServer(async (req,res)=>{
    const file=req.url.slice(1);
    if(!Object.hasOwn(types,file)){res.writeHead(404).end();return;}
    try{res.writeHead(200,{'Content-Type':types[file]});res.end(await fs.readFile(path.join(__dirname,file)));}
    catch{res.end();}
  });
  let browser;
  try{
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
    const url='http://127.0.0.1:'+server.address().port+'/preview.html';
    for(const reducedMotion of ['no-preference','reduce']){
      const page=await browser.newPage({viewport:{width:reducedMotion==='reduce'?390:1050,height:820},reducedMotion});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error'&&/refused|content security/i.test(m.text()))errors.push(m.text());});
      await page.goto(url);
      assert.equal(await page.locator('#reduced').isChecked(),reducedMotion==='reduce');
      assert.equal(await page.locator('#ability option').count(),7);
      await page.selectOption('#ability','phys_grief');
      for(const [step,status] of [
        ['idle',/pickup · idle/],['collect',/collecting/],['stored',/P1 slot 1/],
        ['activate',/activated by P1/],['counter',/perfect reversal/],['integrity',/24%/],['expire',/expired/],
        ['pause',/Paused/],['pause',/Resumed/],['reset',/pickup · idle/],
        ['trace',/Captured NEXT 1\//],['trace',/Captured NEXT 2\//]
      ]){
        await page.locator('[data-step="'+step+'"]').click();
        assert.match(await page.locator('#state').textContent(),status);
        if(process.env.PREVIEW_SHOTS && reducedMotion==='no-preference' && ['idle','stored','counter','integrity'].includes(step)){
          await page.screenshot({path:path.join(process.env.PREVIEW_SHOTS,step+'.png')});
        }
      }
      const perf=await page.evaluate(reduce=>{
        const canvas=document.createElement('canvas');canvas.width=880;canvas.height=400;
        const ctx=canvas.getContext('2d'), fx=PrimSubsonicFX.create({reducedMotion:reduce});
        const start=performance.now();
        for(let run=0;run<20;run++){
          const matchId='perf-'+run;fx.start(matchId);
          for(let i=0;i<100;i++){
            fx.accept({type:'counter',matchId,eventId:i,side:i%2,intensity:1,point:{x:i%100/100,y:.5}});
            fx.tick(1/60);fx.draw(ctx,880,400);
          }
          fx.end();
        }
        return {frames:2000,elapsedMs:Math.round(performance.now()-start),final:fx.metrics()};
      },reducedMotion==='reduce');
      assert.equal(perf.final.ended,true);
      assert.equal(perf.final.particleCount+perf.final.tags+perf.final.transfers,0);
      assert.deepEqual(errors,[]);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      console.log(reducedMotion,perf.frames+' synthetic frames;',perf.elapsedMs+' ms CPU dispatch; retained visuals 0; no UI overflow or JS/CSP errors.');
      await page.close();
    }
  }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
