'use strict';

// Feature-branch presentation contract. Call from the simulation emitter once,
// not independently in each consumer. Keep legacy fields authoritative.
const knownAbilities = new Map([
  ['phantom', 'phantom'], ['multi', 'multisplit'], ['multisplit', 'multisplit'],
  ['invert', 'phys_grief'], ['phys_grief', 'phys_grief'],
  ['particle', 'particle'], ['mirror', 'mirror'],
  ['precision_serve', 'precision_serve'], ['cleanse', 'cleanse'],
]);
const abilityTypes = new Set([
  'pickupSpawn', 'pickupCollect', 'pickupExpire',
  'power', 'powerEnd', 'phantomPass',
]);
const abilityId = value => knownAbilities.get(value) ?? null;
const seconds = value => Number.isFinite(value) && value >= 0;
const positiveInteger = value => Number.isSafeInteger(value) && value > 0;

function createEventStream(matchId) {
  if (typeof matchId !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(matchId)) {
    throw new TypeError('Use a unique session-local match ID');
  }
  let sequence = 0;
  let lastTime = 0;
  let lastRally = 1;
  const emitted = new WeakMap();

  function emit(legacy, { rallyId, simTime, mediaTime = null } = {}) {
    if (!legacy || typeof legacy !== 'object' || Array.isArray(legacy) ||
        typeof legacy.type !== 'string' || !legacy.type) {
      throw new TypeError('An event must have a non-empty type');
    }
    // Simultaneous consumer handoff and retransmission keep the same payload/ID.
    if (emitted.has(legacy)) return emitted.get(legacy);
    if (!positiveInteger(rallyId) || rallyId < lastRally ||
        !seconds(simTime) || simTime < lastTime ||
        (mediaTime !== null && !seconds(mediaTime))) {
      throw new RangeError('Invalid rally or clock metadata');
    }
    let canonical = abilityId(legacy.abilityId);
    if (!canonical && abilityTypes.has(legacy.type)) {
      canonical = abilityId(legacy.kind) ||
        (legacy.type === 'phantomPass' ? 'phantom' : null);
    }
    const result = {
      ...legacy, version: 1, matchId,
      eventId: matchId + ':' + (++sequence), rallyId, simTime, mediaTime,
    };
    if (canonical) result.abilityId = canonical;
    if (Array.isArray(legacy.effectIds)) {
      result.effectIds = Object.freeze([...new Set(legacy.effectIds.map(abilityId).filter(Boolean))]);
    }
    // Point misses currently contain a ball snapshot. Snapshot it again without
    // freezing mutable game state or allowing viewers to alter the event.
    if (result.miss && typeof result.miss === 'object') result.miss = Object.freeze({ ...result.miss });
    lastTime = simTime;
    lastRally = rallyId;
    Object.freeze(result);
    emitted.set(legacy, result);
    return result;
  }

  return Object.freeze({ emit });
}

module.exports = { createEventStream, abilityId };
