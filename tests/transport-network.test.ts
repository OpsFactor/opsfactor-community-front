import assert from 'node:assert/strict';
import test from 'node:test';
import { fields, keySize, modes, prepareRow, prepareSteps } from '../src/modules/supply-network/services/transport-network.ts';
import { transportMessages } from '../src/modules/supply-network/pages/transport-network-messages.ts';

test('a direct lane needs no mode and preserves false, zero and unset lead time', () => {
  const lane = { originId: 'A', destinationId: 'B', active: false };
  assert.deepEqual(prepareRow('lanes', { ...lane, leadTimeDays: '0', mode: 'Road' }), { ...lane, leadTimeDays: 0 });
  assert.deepEqual(prepareRow('lanes', lane), { ...lane, leadTimeDays: null });
  assert.equal(keySize.lanes, 2);
});

test('a route edits its complete directed path in one update with integer sequence numbers', () => {
  const route = { originId: 'A', destinationId: 'B', alternativeNumber: 10 };
  assert.deepEqual(prepareSteps(route, [{ sequence: 1, legId: 'AW', transferDays: '0,5' }, { sequence: 2, legId: 'WB' }]), [
    { ...route, sequence: 1, legId: 'AW', transferDays: 0.5 }, { ...route, sequence: 2, legId: 'WB', transferDays: null },
  ]);
  for (const sequence of [0, 1.2, -1, 'NaN', '']) assert.throws(() => prepareSteps(route, [{ legId: 'AW', sequence }]));
  assert.throws(() => prepareSteps({ ...route, alternativeNumber: 1.5 }, [{ legId: 'AW', sequence: 1 }]));
});

test('route capacities preserve explicit closures and positive quantities per trip', () => {
  const route = { originId: 'A', destinationId: 'B', primaryMode: 'Road', active: true, alternativeNumber: 1 };
  const row = prepareRow('alternatives', { ...route, capacityPerPeriod: '0', tripCapacity: '12,5' });
  assert.equal(row.capacityPerPeriod, 0);
  assert.equal(row.tripCapacity, 12.5);
  assert.throws(() => prepareRow('alternatives', { ...route, tripCapacity: 0 }));
  assert.ok(!fields.overrides.includes('selectedAlternative'));
});

test('every register, field and mode has a label in each language', () => {
  for (const messages of Object.values(transportMessages)) {
    for (const key of [...Object.keys(fields), ...Object.values(fields).flat(), ...modes]) assert.ok(messages[key], key);
  }
  assert.equal(transportMessages.en.alternatives, 'Transportation Lane Route');
});

test('the Community request carries only core leg attributes', () => {
  const leg = { legId: 'AW', originId: 'A', destinationId: 'W', mode: 'Road', transitDays: 1 };
  assert.deepEqual(prepareRow('legs', { ...leg, tripCost: '0', distanceKm: '1' }), leg);
  assert.ok(!Object.hasOwn(fields, 'vehicleCosts'));
});
