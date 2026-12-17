import assert from 'node:assert/strict';
import {createPowerSystem,POWER_LIMITS,POWERS} from '../src/powers.mjs';
const events=[],applied=[];
const powers=createPowerSystem({random:()=>.4,emit:(type,data)=>events.push([type,data]),apply:(kind)=>{applied.push(kind);}});
const origin={x:0,z:0};
powers.advance(4.49);powers.check(origin);assert.equal(powers.pickups.size,0);
powers.advance(.02);powers.check(origin);assert.equal(powers.pickups.size,1);
for(let i=0;i<4;i++){
 if(i>0){powers.advance(POWER_LIMITS.maxSpawn+.01);powers.check(origin);}
 assert.equal(powers.pickups.size,1);
 const p=powers.pickups.values().next().value;
 assert.ok(Math.hypot(p.x,p.z)>=2.5);powers.check({x:p.x,z:p.z});
 assert.equal(powers.pickups.size,0);assert.equal(applied.length,i+1);
 if(POWERS[p.kind].duration){assert.equal(powers.timers[p.kind],8);powers.advance(8.01);assert.equal(powers.active(p.kind),false);}
}
assert.equal(new Set(applied).size,4,'each shuffled-deck cycle has all four power-ups');
powers.reset();powers.advance(5);powers.check(origin,()=>[{x:-3.82,z:2.77,h:2}]);assert.equal(powers.pickups.size,0,'hazard-covered pickup rejected');
powers.advance(2);powers.check(origin);assert.equal(powers.pickups.size,1);
powers.advance(12);powers.check({x:6,z:-4});assert.ok(powers.pickups.size<=2);
powers.advance(16);assert.equal(powers.pickups.size,0,'pickups expire on simulation time');
powers.reset();assert.equal(powers.clock,0);assert.deepEqual(powers.timers,{boost:0,shield:0});assert.equal(powers.pickups.size,0);
console.log('PASS: first drop timing, four unique kinds, collection once, durations, expiry, safe placement, pickup cap and reset.');
