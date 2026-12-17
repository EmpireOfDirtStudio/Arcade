// Precision chain: real, deliberate single-shot hits earn RPM. Held and auto fire
// never increase or receive the precision multiplier. Script Boost stacks within the cap.
import {CFG} from './core.mjs';
export const PRECISION=Object.freeze({timeout:4.5,maxMultiplier:2,perHit:.125,threshold:2,maxRPM:1080});
export function precisionMultiplier(streak){return 1+Math.min(PRECISION.maxMultiplier-1,Math.max(0,streak-PRECISION.threshold)*PRECISION.perHit);}
export function shotInterval({scriptBoost=false,single=false,streak=0}={}){
 const multiplier=(scriptBoost?2.5:1)*(single?precisionMultiplier(streak):1);
 return Math.max(60/PRECISION.maxRPM,CFG.shotDelay/multiplier);
}
export function createPrecision(){
 const state={hits:0,shots:0,streak:0,remaining:0,multiplier:1};
 function reset(){Object.assign(state,{hits:0,shots:0,streak:0,remaining:0,multiplier:1});}
 function breakChain(){state.streak=0;state.remaining=0;state.multiplier=1;}
 function advance(dt){if(state.remaining>0){state.remaining=Math.max(0,state.remaining-dt);if(state.remaining===0)breakChain();}}
 function register(hit){state.shots++;if(hit){state.hits++;state.streak++;state.remaining=PRECISION.timeout;state.multiplier=precisionMultiplier(state.streak);}else breakChain();return state;}
 return {state,reset,advance,register,get accuracy(){return state.shots?Math.round(state.hits/state.shots*100):0;}};
}
