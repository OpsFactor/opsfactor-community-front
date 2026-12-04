import assert from 'node:assert/strict';
import test from 'node:test';
import { userViewValueLabel } from '../src/modules/planning-books/user-view-value-labels.ts';

test('Planning view labels localize known values without changing the canonical codes', () => {
  assert.equal(userViewValueLabel('Demand Planning Book', 'pt-BR'), 'Área de trabalho do planejador de demanda');
  assert.equal(userViewValueLabel('Direct Demand', 'pt-BR'), 'Demanda direta');
  assert.equal(userViewValueLabel('Direct Demand - Sales Orders-Working Plan', 'pt-BR'), 'Demanda direta - pedidos de venda (Plano de trabalho)');
  assert.equal(userViewValueLabel('Stock-Working Plan', 'en', 'Stock (Working Plan)'), 'Free Projected Stock (Working Plan)');
  assert.equal(userViewValueLabel('Customer-defined measure', 'pt-BR'), 'Customer-defined measure');
});
