import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fields, keySize, prepareRow } from '../src/modules/supply-network/services/transport-network.ts';
import { transportMessages } from '../src/modules/supply-network/pages/transport-network-messages.ts';

test('Community only exposes global lanes, version defaults and activation', () => {
  assert.deepEqual(fields, {
    lanes: ['originId', 'destinationId', 'active', 'leadTimeDays'],
    versions: ['versionId', 'includeUnspecified'],
    overrides: ['versionId', 'originId', 'destinationId', 'active'],
  });
  assert.deepEqual(keySize, { lanes: 2, versions: 1, overrides: 3 });
  const api = readFileSync(new URL('../src/modules/supply-network/services/transport-network.service.ts', import.meta.url), 'utf8');
  assert.deepEqual([...api.matchAll(/base \+ (?:\(remove \? )?'([^']+)'(?: : '([^']+)')?/g)]
    .flatMap(([, path, other]) => other ? [path, other] : [path]), ['/config', '/options', '/config/delete', '/config/upsert']);
});

test('direct lanes preserve false, zero and an optional lead time', () => {
  const lane = { originId: 'A', destinationId: 'B', active: false };
  assert.deepEqual(prepareRow('lanes', { ...lane, leadTimeDays: '0', extra: 'ignored' }), { ...lane, leadTimeDays: 0 });
  assert.deepEqual(prepareRow('lanes', lane), { ...lane, leadTimeDays: null });
  assert.equal(prepareRow('lanes', { ...lane, leadTimeDays: '0,5' }).leadTimeDays, 0.5);
  for (const leadTimeDays of ['-1', 'NaN', 'Infinity']) assert.throws(() => prepareRow('lanes', { ...lane, leadTimeDays }));
});

test('version defaults preserve opt-out and activation keys never inherit other editor fields', () => {
  const rule = { versionId: 'V', originId: 'A', destinationId: 'B', active: false };
  assert.deepEqual(prepareRow('versions', { ...rule, includeUnspecified: 'false' }), { versionId: 'V', includeUnspecified: false });
  assert.deepEqual(prepareRow('overrides', { ...rule, includeUnspecified: true, leadTimeDays: 2 }), rule);
  for (const key of fields.overrides) assert.throws(() => prepareRow('overrides', { ...rule, [key]: ' ' }));
  assert.throws(() => prepareRow('versions', { versionId: 'V', includeUnspecified: 'maybe' }));
});

test('every Community field and its section guidance are available in both languages', () => {
  for (const messages of Object.values(transportMessages)) {
    for (const key of [...Object.keys(fields), ...Object.values(fields).flat()]) assert.ok(messages[key], key);
    for (const key of Object.keys(fields)) assert.ok(messages[key + 'Help']);
    assert.doesNotMatch(Object.values(messages).join(' '), /\b(routes?|rotas?|legs?|trechos?|modal|multimodal|materials?|materiais|custos?|costs?)\b/i);
  }
});
