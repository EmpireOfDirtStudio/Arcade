import assert from 'node:assert/strict';
import {difficultyForWave} from '../src/difficulty.mjs';
import {createPowerSystem} from '../src/powers.mjs';
const low=difficultyForWave(1),high=difficultyForWave(11);
assert.equal(low.pull,1.9);assert.equal(high.pull,4);assert.equal(high.maxSpeed,8.9);
assert.equal(high.dropMin,6);assert.equal(high.dropMax,8);
assert.equal(high.powerDuration,12);assert.equal(high.pulseRadius,9.5);assert.equal(high.pulseCap,10);
for(let n=2;n<=1000;n++){
 const a=difficultyForWave(n-1),b=difficultyForWave(n);
 for(const key of ['pull','maxSpeed','spawnMin','spawnMax','powerDuration','pulseRadius','pulseCap'])assert.ok(b[key]>=a[key]);
 for(const key of ['spread','dropMin','dropMax'])assert.ok(b[key]<=a[key]);
 assert.ok(b.dropMin>0&&b.dropMax>=b.dropMin);
 assert.ok(Object.values(b).every(Number.isFinite));
}
assert.deepEqual(difficultyForWave(100000),high);assert.deepEqual(difficultyForWave(-20),low);assert.deepEqual(difficultyForWave(NaN),low);
const events=[],applied=[],origin={x:0,z:0};
const p=createPowerSystem({random:()=>.4,emit:(kind,data)=>events.push([kind,data]),apply:(kind,player,profile)=>applied.push([kind,profile])});
p.onWave(11);p.advance(2.24);p.check(origin);assert.equal(p.pickups.size,0);p.advance(.02);p.check(origin);assert.equal(p.pickups.size,1);
let pickup=p.pickups.values().next().value;assert.equal(pickup.kind,'shield');
p.check(pickup);assert.equal(p.timers.shield,12);assert.equal(p.pickups.size,0);assert.match(events.at(-1)[1].detail,/12 seconds/);assert.deepEqual(applied.at(-1)[1],high);
p.advance(6.79);p.check(origin);assert.equal(p.pickups.size,0);p.advance(.02);p.check(origin);assert.equal(p.pickups.size,1);
pickup=p.pickups.values().next().value;p.check(pickup);
assert.deepEqual(applied.at(-1)[1],high);assert.ok(p.pickups.size<=2);
p.reset();p.advance(4.49);p.check(origin);assert.equal(p.pickups.size,0);p.advance(.02);p.check(origin);pickup=p.pickups.values().next().value;p.check(pickup);assert.equal(p.timers.shield,8);assert.deepEqual(applied.at(-1)[1],low);
console.log('PASS: monotone capped progression through 1000 waves, faster late drops, 12-second buff, dynamic pickup notice, applied pulse profile, and wave-one reset.');
