/* Original, presentation-only Subsonic study. Works as a browser global or CommonJS. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PrimSubsonicFX = api;
})(globalThis, function () {
  'use strict';
  const abilities = Object.freeze({
    phantom: 'PHANTOM', multisplit: 'MULTISPLIT', phys_grief: 'PHYS GRIEF',
    mirror: 'MIRROR', precision_serve: 'PRECISION', cleanse: 'CLEANSE', particle: 'PARTICLE EMITTER'
  });
  const aliases = Object.freeze({multi:'multisplit', invert:'phys_grief'});
  const legacy = Object.freeze({
    pickupSpawn:'pickup_spawn', pickupCollect:'pickup_collect', pickupExpire:'pickup_expire',
    power:'ability_activate', powerEnd:'ability_expire', hit:'paddle_return', wall:'wall_hit',
    matchEnd:'match_end', over:'match_end', integrity:'integrity_change', strike:'paddle_return',
    strikeResult:'strike_result', phantomPass:'phantom_pass',
    precisionCapture:'precision_capture', precisionRelease:'precision_release'
  });
  const colors = ['#ad9dff','#68e2dc','#ff917f','#e5e3ff'];
  const clamp = (x, a=0, b=1) => Math.max(a,Math.min(b,x));
  const finite = (x,d=0) => Number.isFinite(x) ? x : d;
  const sideOf = v => v===0 || v===1 ? v : null;
  const playerX = side => side===1 ? .88 : .12;
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj,key);
  const abilityOf = key => own(abilities,key) ? key : own(aliases,key) ? aliases[key] : null;
  const ids = new Set([
    'pickup_spawn','pickup_collect','pickup_expire','ability_arm','ability_activate',
    'ability_expire','paddle_return','wall_hit','counter','spike','point','combo_change',
    'integrity_change','match_end','serve','strike_result','phantom_pass','precision_capture','precision_release'
  ]);
  // No mutable game object is stored. The caller projects world coordinates to [0,1].
  function adapt(event, {matchId,eventId,project}={}) {
    if (!event || typeof event.type!=='string') return null;
    const type = own(legacy,event.type) ? legacy[event.type] : event.type;
    if (!ids.has(type) || ((type==='paddle_return'||type==='wall_hit') && event.main===false)) return null;
    const key = event.abilityId ?? event.kind;
    const abilityId = abilityOf(key);
    const side = sideOf(type==='ability_activate' ? event.owner ?? event.side : event.side);
    const world = type==='point' && event.miss ? event.miss : event;
    const incoming = event.point || (Number.isFinite(world.x) && Number.isFinite(world.z) &&
      typeof project==='function' ? project(world.x,world.z) : null);
    return {type,abilityId,side,slot:event.slot,target:sideOf(event.target),grade:event.grade,
      intensity:event.intensity, integrity:event.integrity, combo:event.combo, powered:event.powered===true,
      matchId:event.matchId ?? matchId,eventId:event.eventId ?? eventId,
      x:clamp(finite(incoming?.x,side===null?.5:playerX(side))), y:clamp(finite(incoming?.y,.5))};
  }
  function effect(ctx, kind, x, y, r, coherence, role) {
    // All silhouettes remain distinct in monochrome. Chromatic offsets are two small
    // registration passes, never a fullscreen flash or chromatic physics distortion.
    const shape = () => {
      const path = coordinates => {
        ctx.beginPath(); coordinates.forEach(([a,b],i)=>i?ctx.lineTo(x+a*r,y+b*r):ctx.moveTo(x+a*r,y+b*r));
        ctx.stroke();
      };
      switch(kind){
        case 'phantom':path([[0,-1],[1,0],[0,1],[-1,0],[0,-1]]);path([[-.55,.55],[.55,-.55]]);break;
        case 'multisplit':for(let i=-1;i<=1;i++)ctx.strokeRect(x+(i*.55-.24)*r,y+(-.7+i*.28)*r,.48*r,1.07*r);break;
        case 'phys_grief':path([[-.95,-.66],[.82,-.66],[.35,-1],[.82,-.66],[.35,-.26]]);path([[.95,.66],[-.82,.66],[-.35,1],[-.82,.66],[-.35,.26]]);break;
        case 'mirror':path([[-.63,-.82],[-.63,.82]]);path([[.63,-.82],[.63,.82]]);path([[-1,-.48],[0,0],[1,.48]]);break;
        case 'precision_serve':path([[0,-.92],[.88,.76],[0,.41],[-.88,.76],[0,-.92]]);break;
        case 'cleanse':path([[-.8,0],[-.4,.51],[.85,-.65]]);break;
        case 'particle':for(const [dx,dy] of [[-.5,-.5],[.46,-.4],[0,.53]])ctx.strokeRect(x+dx*r-r*.22,y+dy*r-r*.22,r*.44,r*.44);break;
      }
    };
    ctx.save(); ctx.lineWidth=Math.max(1,r*.1);
    if(coherence>0){ctx.save();ctx.translate(r*.12*coherence,-r*.08*coherence);ctx.globalAlpha*=.42;ctx.strokeStyle=colors[1];shape();ctx.restore();}
    ctx.strokeStyle=role==='active'?colors[2]:colors[3];shape();ctx.restore();
  }
  function create({reducedMotion=false, lowSpec=false}={}) {
    const limit = lowSpec ? 24 : 72, dedupeLimit = 160;
    const pool=Array.from({length:limit},()=>({life:0}));
    const transferPool=Array.from({length:6},()=>({life:0}));
    const tags=Array.from({length:4},()=>({life:0}));
    const slots=[[null,null],[null,null]], active=[null,null], eventIds=new Set(), ring=new Array(dedupeLimit);
    let next=0,cursor=0,transferCursor=0,tagCursor=0,time=0,matchId=null,pickup=null,integrity=100,paused=false,ended=true;
    let lastLabel=null;
    function clearVisuals() {
      for(const p of pool)p.life=0;
      for(const p of transferPool)p.life=0;
      for(const tag of tags)tag.life=0;
      for(let i=0;i<2;i++){ slots[i].fill(null); active[i]=null; }
      pickup=null; lastLabel=null;
    }
    function end(){clearVisuals();eventIds.clear();ring.fill(undefined);ended=true;}
    function start(id) {
      if(typeof id!=='string' || !id.length || id.length>80) throw new TypeError('match ID required');
      clearVisuals(); eventIds.clear(); ring.fill(undefined); next=cursor=transferCursor=tagCursor=time=0;
      matchId=id; integrity=100; paused=false; ended=false;
    }
    function burst(x,y,color,scale) {
      if(reducedMotion)return;
      const n=Math.min(lowSpec?6:14,Math.round(5+9*scale));
      for(let i=0;i<n;i++){
        const angle=i/n*Math.PI*2+time*.21;
        const p=pool[cursor];cursor=(cursor+1)%limit;
        Object.assign(p,{x,y,dx:Math.cos(angle)*(.18+.14*(i%3)),dy:Math.sin(angle)*(.17+.08*(i%4)),
          life:.23+(i%4)*.09,max:.23+(i%4)*.09,color:(color+i%2)%colors.length,size:2+i%5});
      }
    }
    function label(text,side,x,y) {
      const p=tags[tagCursor];tagCursor=(tagCursor+1)%tags.length;
      Object.assign(p,{text,x:side===null?x:side===0?.16:.84,y,life:.85});
      lastLabel={text,side};
    }
    function accept(raw,options) {
      if(ended)return false;
      const e=adapt(raw,options);
      if(!e||(paused&&e.type!=='match_end') || e.matchId!==matchId || !['number','string'].includes(typeof e.eventId) ||
          (typeof e.eventId==='string' && (!e.eventId.length || e.eventId.length>100)) ||
          (typeof e.eventId==='number' && !Number.isSafeInteger(e.eventId)) || eventIds.has(e.eventId))return false;
      const {type,abilityId,side,x,y}=e;
      const storage = type==='pickup_collect' || type==='ability_arm';
      if((storage||type==='ability_activate'||type==='pickup_spawn')&&!abilityId)return false;
      if((storage || type==='ability_activate')&&side===null)return false;
      if(storage && ![0,1].includes(e.slot))return false;
      if(ring[next]!==undefined)eventIds.delete(ring[next]);
      ring[next]=e.eventId; next=(next+1)%dedupeLimit; eventIds.add(e.eventId);
      const strength=clamp(finite(e.intensity,.55));
      switch(type){
        case 'pickup_spawn':pickup={abilityId,x,y};break;
        case 'pickup_expire':if(!abilityId||pickup?.abilityId===abilityId)pickup=null;break;
        case 'pickup_collect':
        case 'ability_arm':{
          if(type==='pickup_collect' && pickup?.abilityId===abilityId)pickup=null;
          const previous=slots[side][e.slot];slots[side][e.slot]=abilityId;
          if(type==='pickup_collect'&&previous!==abilityId){
            if(!reducedMotion){Object.assign(transferPool[transferCursor],{abilityId,x,y,side,life:.35});transferCursor=(transferCursor+1)%transferPool.length;}
            label(abilities[abilityId]+' STORED',side,x,.18);
          }
          break;
        }
        case 'ability_activate':{
          const held=slots[side];
          const explicit=[0,1].includes(e.slot);
          const first=held.indexOf(abilityId);
          const consumed=explicit ? (held[e.slot]===abilityId ? e.slot : -1) :
            first===held.lastIndexOf(abilityId) ? first : -1;
          if(consumed>=0)held[consumed]=null;
          active[side]={abilityId,target:e.target,ttl:1.4};
          burst(x,y,2,strength);label(abilities[abilityId],side,x,.22);break;
        }
        case 'ability_expire':
          for(let i=0;i<2;i++)if((side===null||side===i)&&(!abilityId||active[i]?.abilityId===abilityId))active[i]=null;
          for(const p of transferPool)if((side===null||side===p.side)&&(!abilityId||p.abilityId===abilityId))p.life=0;
          break;
        case 'paddle_return':
          burst(x,y,0,strength);
          if(e.grade==='PERFECT')label('PERFECT RETURN',side,x,.29);
          break;
        case 'wall_hit':burst(x,y,1,.4);break;
        case 'strike_result':
          if(e.powered){burst(x,y,2,strength);label('SPIKE',side,x,.29);}
          else if(e.grade==='PERFECT')label('PERFECT STRIKE',side,x,.29);
          break;
        case 'phantom_pass':label('PHANTOM: TOP EDGE',side,x,.27);break;
        case 'precision_capture':label('PRECISION: AIM',side,x,.27);break;
        case 'precision_release':burst(x,y,1,.6);label('PRECISION SERVE',side,x,.27);break;
        case 'serve':
          // A new point clears the physical pickup without emitting pickupExpire.
          // Retained slots intentionally persist across serves.
          pickup=null;active.fill(null);break;
        case 'counter':burst(x,y,1,strength);label('PERFECT REVERSAL',side,x,.29);break;
        case 'spike':burst(x,y,2,strength);label('SPIKE',side,x,.29);break;
        case 'point':burst(x,y,2,.85);label('POINT',side,x,.29);break;
        case 'combo_change':if(Number.isInteger(e.combo)&&e.combo>=3)label(e.combo+'× COMBO',side,x,.32);break;
        case 'integrity_change':integrity=clamp(finite(e.integrity,100),0,100);break;
        case 'match_end':end();break;
      }
      return true;
    }
    // Read after a complete drain. NEXT f012740a does not emit the consumed slot
    // on legacy power events, so duplicate abilities require this authoritative copy.
    function reconcile(id, power){
      const incoming=power?.slots;
      if (ended||paused||id!==matchId||!Array.isArray(incoming)||incoming.length!==2||
          incoming.some(row=>!Array.isArray(row)||row.length!==2))return false;
      for(let side=0;side<2;side++)for(let slot=0;slot<2;slot++)slots[side][slot]=abilityOf(incoming[side][slot]);
      if(Object.prototype.hasOwnProperty.call(power,'pickup') && power.pickup===null)pickup=null;
      if(Object.prototype.hasOwnProperty.call(power,'active') && power.active===null)active.fill(null);
      return true;
    }
    function tick(dt) {
      if(paused||ended||!Number.isFinite(dt)||dt<=0)return;
      dt=Math.min(.1,dt); time+=dt;
      for(const p of pool)if(p.life>0){p.life=Math.max(0,p.life-dt);p.x+=p.dx*dt;p.y+=p.dy*dt;}
      for(const p of transferPool)if(p.life>0)p.life=Math.max(0,p.life-dt);
      for(const p of tags)if(p.life>0)p.life=Math.max(0,p.life-dt);
      for(let s=0;s<2;s++)if(active[s]&&(active[s].ttl-=dt)<=0)active[s]=null;
    }
    function draw(ctx,w,h){
      if(!ctx||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||ended)return;
      ctx.save();
      // Tight clip: game UI remains untouched even while overlapping effects fill the court.
      ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
      const coherence=reducedMotion?0:1;
      if(integrity<60){
        ctx.fillStyle=colors[2];ctx.globalAlpha=.1*(60-integrity)/60;
        for(let i=0;i<6;i++)ctx.fillRect(w*.16,h*(.24+i*.104),w*(.67-(i%2)*.15),2);
        ctx.globalAlpha=1;
      }
      const glyphR=Math.max(9,Math.min(w,h)*.035);
      if(pickup)effect(ctx,pickup.abilityId,pickup.x*w,(pickup.y+coherence*Math.sin(time*3)*.015)*h,glyphR,coherence,'pickup');
      for(let s=0;s<2;s++){
        for(let i=0;i<2;i++)if(slots[s][i])effect(ctx,slots[s][i],(playerX(s)+(i-.5)*.045)*w,h*.84,glyphR*.68,coherence,'stored');
        if(active[s])effect(ctx,active[s].abilityId,playerX(s)*w,h*.60,glyphR*(1+coherence*Math.min(.7,1.4-active[s].ttl)),coherence,'active');
      }
      if(!reducedMotion){
        for(const p of transferPool)if(p.life>0){const f=1-p.life/.35;effect(ctx,p.abilityId,(p.x+(playerX(p.side)-p.x)*f)*w,(p.y+(.84-p.y)*f)*h,glyphR*(1-f*.37),coherence,'stored');}
        for(const p of pool)if(p.life>0){ctx.fillStyle=colors[p.color];ctx.globalAlpha=.58*p.life/p.max;ctx.save();ctx.translate(p.x*w,p.y*h);ctx.rotate(p.dx*4);ctx.fillRect(-p.size,-1,p.size*2,2);ctx.restore();}
      }
      ctx.textAlign='center';ctx.font='bold 13px monospace';ctx.fillStyle=colors[3];
      for(const p of tags)if(p.life>0){ctx.globalAlpha=reducedMotion?1:Math.min(1,p.life/.18);ctx.fillText(p.text,p.x*w,p.y*h);}
      ctx.restore();
    }
    return Object.freeze({ start, accept, reconcile, tick, draw, pause(flag=true){paused=!!flag;},end,
      metrics(){return {matchId,ended,paused,time,integrity,pickup:pickup?.abilityId??null, slots:slots.map(x=>x.slice()),
        active:active.map(x=>x?.abilityId??null),activeTargets:active.map(x=>x?.target??null),
        lastLabel:lastLabel?{...lastLabel}:null,particleCount:pool.filter(p=>p.life>0).length,
        transfers:transferPool.filter(p=>p.life>0).length,tags:tags.filter(p=>p.life>0).length, dedupe:eventIds.size,limit};}
    });
  }
  return Object.freeze({create,adapt,abilities});
});
