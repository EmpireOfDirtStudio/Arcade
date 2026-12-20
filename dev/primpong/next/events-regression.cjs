'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createEventStream, abilityId } = require('./events.cjs');

test('hit, power, strike and final-result listeners retain their original data', () => {
  const { emit } = createEventStream('session-1');
  const input = [
    { type: 'serve' },
    { type: 'hit', side: 0, main: true, grade: 'PENDING', synced: true, arcadePoints: 14, x: -10, z: 3 },
    { type: 'power', owner: 0, target: 1, kind: 'invert', x: 5, z: 1 },
    { type: 'strikeResult', side: 1, grade: 'PERFECT' },
    { type: 'point', side: 0, miss: { main: true, x: 13, z: 2 } },
    { type: 'over', side: -1, reason: 'track' },
  ];
  const emitted = input.map((event, i) => emit(event, {
    rallyId: 1, simTime: i * .1, mediaTime: i === 0 ? null : 6 + i * .1,
  }));
  for (const [i, event] of emitted.entries()) {
    for (const [key, value] of Object.entries(input[i])) assert.deepEqual(event[key], value);
    assert.equal(event.eventId, 'session-1:' + (i + 1));
    assert.equal(event.matchId, 'session-1');
    assert.equal(event.rallyId, 1);
    assert.ok(Object.isFrozen(event));
    assert.equal(Object.hasOwn(input[i], 'eventId'), false);
  }
  assert.equal(emitted[2].abilityId, 'phys_grief');
  assert.equal(emitted[0].mediaTime, null);
  assert.ok(Object.isFrozen(emitted[4].miss));
});

test('an emission is counted once but repeated legitimate impacts are distinct', () => {
  const { emit } = createEventStream('set-a');
  const in1 = { type: 'wall', main: true };
  const out1 = emit(in1, { rallyId: 1, simTime: 2 });
  const out2 = emit({ ...in1 }, { rallyId: 2, simTime: 7 });
  assert.strictEqual(emit(in1, { rallyId: 2, simTime: 7 }), out1);
  assert.notEqual(out1.eventId, out2.eventId);
  assert.notEqual(out2.eventId, createEventStream('set-b').emit(in1, { rallyId: 2, simTime: 7 }).eventId);
  assert.throws(() => emit({}, { rallyId: 2, simTime: 7 }), TypeError);
  assert.throws(() => emit({ ...in1 }, { rallyId: 1, simTime: 8 }), RangeError);
  assert.throws(() => emit({ ...in1 }, { rallyId: 2, simTime: 6 }), RangeError);
  assert.throws(() => emit({ ...in1 }, { rallyId: 2, simTime: 8, mediaTime: Infinity }), RangeError);
  assert.equal(emit({ ...in1 }, { rallyId: 2, simTime: 8, mediaTime: 0 }).mediaTime, 0);
});

test('ability aliases do not imply a random Grief event is an inversion or a powerup', () => {
  assert.equal(abilityId('multi'), 'multisplit');
  assert.equal(abilityId('invert'), 'phys_grief');
  assert.equal(abilityId('__proto__'), null);
  const { emit } = createEventStream('match');
  const timing = { rallyId: 1, simTime: 9 };
  const ids = ['invert', 'phys_grief', 'none', 'phantom'];
  const hit = emit({ type: 'hit', effectIds: ids }, timing);
  assert.deepEqual(hit.effectIds, ['phys_grief', 'phantom']);
  assert.ok(Object.isFrozen(hit.effectIds));
  assert.equal(ids.length, 4);
  assert.equal(emit({ type: 'event', kind: 'grief' }, timing).abilityId, undefined);
  assert.equal(emit({ type: 'pickupCollect', kind: 'multi', side: 1, slot: 0 }, timing).abilityId, 'multisplit');
  assert.equal(emit({ type: 'phantomPass' }, timing).abilityId, 'phantom');
});
