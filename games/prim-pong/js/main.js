// Composition root: only module responsible for connecting gameplay, UI and storage.
import {createState,scopeFromQuery,STEP} from './config.js';
import {createEngine} from './engine.js';
import {createRenderer} from './renderer.js';
import {bindControls} from './controls.js';
import {createScoreStore} from './score-store.js';
import {createUI} from './ui.js';
const scope=scopeFromQuery(location.search);
const s=createState(),store=createScoreStore(scope);
Object.assign(s,store.settings());
const saved=store.readCheckpoint(),ui=createUI(s,store,scope);
const engine=createEngine(s,{log:ui.log,beep:ui.beep,notice:ui.notice,clearNotices:ui.clearNotices,
 changed(){ui.update();store.saveSettings(s);store.checkpoint(s);},
 completed(result){store.record(result);ui.update();}
});
ui.bind(engine);if(!store.status().pending)bindControls(ui.canvas,s,engine,{checkpoint:()=>store.checkpoint(s),startAction:()=>document.getElementById('start').click()});
const renderer=createRenderer(ui.canvas,s);
if(saved&&!store.status().pending)engine.restore(saved);else engine.reset();
if(store.status().pending||store.status().ack)ui.openScores();
let last=0,acc=0,frames=0,fpsClock=0,saveClock=0;
function frame(t){
 if(!last)last=t;const dt=Math.min(.1,(t-last)/1000);last=t;acc+=dt;frames++;fpsClock+=dt;saveClock+=dt;
 if(fpsClock>=1){document.getElementById('fps').textContent=Math.round(frames/fpsClock);frames=0;fpsClock=0;}
 while(acc>=STEP){engine.step(STEP);acc-=STEP;}renderer.render();
 if(saveClock>=5){saveClock=0;if(s.phase==='play')store.checkpoint(s);}
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
