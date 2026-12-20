(() => {
  'use strict';
  const canvas=document.getElementById('court'), ctx=canvas.getContext('2d');
  const reduce=document.getElementById('reduced'), select=document.getElementById('ability');
  const status=document.getElementById('state');
  if(!ctx){status.textContent='Canvas unavailable. Preview requires a 2D canvas.';return;}
  const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
  reduce.checked=motionQuery.matches;
  for(const [id,title] of Object.entries(PrimSubsonicFX.abilities)){
    const option=document.createElement('option');option.value=id;option.textContent=title;select.append(option);
  }
  let fx,matchId,sequence=0,last=0,raf=0,paused=false,lastStep='idle';
  let traceAt=0, traceMatch=null;
  const W=canvas.width,H=canvas.height;
  function plate(x,y,w,h,fill,line){
    ctx.fillStyle=fill;ctx.strokeStyle=line;ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w-36,y+h);ctx.lineTo(x-36,y+h);ctx.closePath();ctx.fill();ctx.stroke();
  }
  function base(){
    ctx.fillStyle='#131025';ctx.fillRect(0,0,W,H);
    plate(245,42,453,96,'#1f3147','#394d72');plate(207,91,477,105,'#282440','#674893');
    plate(235,197,437,105,'#151426','#595077');plate(197,268,476,86,'#1d1733','#675692');
    ctx.strokeStyle='#706497';ctx.strokeRect(97,70,686,255);
    ctx.setLineDash([4,7]);ctx.beginPath();ctx.moveTo(W*.5,70);ctx.lineTo(W*.5,325);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#a396e0';ctx.font='12px monospace';ctx.fillText('A · SMOKED ACRYLIC',15,385);ctx.fillText('B · SMOKED ACRYLIC',709,385);
    for(const side of [.12,.88]){
      const x=W*side;
      ctx.fillStyle='#263346';ctx.fillRect(x-8,153,16,77);
      ctx.strokeStyle='#928ccb';ctx.strokeRect(x-8,153,16,77);
      ctx.fillStyle='#7dc0de';ctx.fillRect(x-2,157,4,69);
      ctx.fillStyle='#8475ba';ctx.fillRect(x+2,157,1,69);
    }
    ctx.strokeStyle='#eee9ff';ctx.strokeRect(435,210,11,11);ctx.strokeStyle='#8adbdf';ctx.strokeRect(438,207,11,11);
  }
  const emit=(type,fields={})=>fx.accept({type,...fields,matchId,eventId:++sequence});
  const at=(x,y)=>({point:{x,y}});
  function kickoff(){
    fx?.end();paused=false;fx=PrimSubsonicFX.create({reducedMotion:reduce.checked});matchId='preview-'+(++sequence);fx.start(matchId);last=0;
  }
  function showcase(step){
    if(step==='pause'){paused=!paused;fx.pause(paused);status.textContent=paused?'Paused.':'Resumed.';return;}
    if(step==='reset'){kickoff();step='idle';}
    if(step==='trace'){
      const batches=globalThis.PrimSubsonicTrace?.batches;
      if(!batches?.length){status.textContent='No captured NEXT trace loaded.';return;}
      if(lastStep!=='trace' || traceAt>=batches.length){traceAt=0;traceMatch=null;}
      const batch=batches[traceAt++];
      if(traceMatch!==batch.matchId){kickoff();traceMatch=batch.matchId;}
      if(paused){paused=false;fx.pause(false);}
      for(const event of batch.events)emit(event.type,event);
      fx.reconcile(matchId,{slots:batch.slots});
      status.textContent='Captured NEXT '+traceAt+'/'+batches.length+' · '+batch.events.map(e=>e.type).join(', ');
      lastStep='trace';if(reduce.checked){base();fx.draw(ctx,W,H);}return;
    }
    if(paused){paused=false;fx.pause(false);}
    lastStep=step;
    const abilityId=select.value, side=0, slot=0, label=PrimSubsonicFX.abilities[abilityId];
    const pickup={abilityId,...at(.5,.38)};
    if(step==='idle'){emit('pickup_spawn',pickup);status.textContent=label+' pickup · idle';}
    if(step==='collect'){emit('pickup_spawn',pickup);emit('pickup_collect',{...pickup,side,slot});status.textContent=label+' · collecting into P1 slot 1';}
    if(step==='stored'){emit('pickup_expire',pickup);emit('ability_arm',{abilityId,side,slot});status.textContent=label+' · P1 slot 1';}
    if(step==='activate'){emit('pickup_expire',pickup);emit('ability_arm',{abilityId,side,slot});emit('ability_activate',{abilityId,side,slot,target:1,...at(.60,.47)});status.textContent=label+' · activated by P1';}
    if(step==='counter'){emit('counter',{side,intensity:1,...at(.12,.48)});status.textContent='P1 · perfect reversal';}
    if(step==='integrity'){emit('integrity_change',{integrity:24});status.textContent='Integrity 24% · bounded registration damage';}
    if(step==='expire'){emit('pickup_expire',pickup);emit('ability_expire',{abilityId,side});status.textContent=label+' · active effect expired';}
    if(reduce.checked){base();fx.draw(ctx,W,H);}
  }
  function frame(now){
    if(last)fx.tick((now-last)/1000);
    last=now;base();fx.draw(ctx,W,H);raf=requestAnimationFrame(frame);
  }
  function configure(){
    cancelAnimationFrame(raf);kickoff();traceAt=0;traceMatch=null;showcase(lastStep);
    if(!reduce.checked)raf=requestAnimationFrame(frame);
  }
  document.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>showcase(b.dataset.step)));
  reduce.addEventListener('change',configure);
  motionQuery.addEventListener?.('change',e=>{reduce.checked=e.matches;configure();});
  select.addEventListener('change',()=>{kickoff();showcase('idle');});
  addEventListener('pagehide',()=>{cancelAnimationFrame(raf);fx.end();});
  addEventListener('pageshow',e=>{if(e.persisted)configure();});
  configure();
})();
