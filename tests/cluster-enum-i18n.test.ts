import assert from 'node:assert/strict';
import test from 'node:test';
import { clusterEnumLabel } from '../src/modules/cluster-scope/cluster-enum-labels.ts';

test('cluster enum labels change with the locale while unknown values remain intact', () => {
  assert.equal(clusterEnumLabel('NOT RELEASED', 'pt-BR'), 'Não liberado');
  assert.equal(clusterEnumLabel('NOT RELEASED', 'en'), 'NOT RELEASED');
  assert.equal(clusterEnumLabel('End Client', 'pt-BR'), 'Cliente final');
  assert.equal(clusterEnumLabel('STATUS_PRODUTO', 'en'), 'Material status');
  assert.equal(clusterEnumLabel('STATUS_PRODUTO', 'pt-BR'), 'Status do produto');
  assert.equal(clusterEnumLabel('Customer value', 'pt-BR'), 'Customer value');
});
