import assert from 'node:assert/strict';
import test from 'node:test';
import { localizeDemandPlanTemplate } from '../packages/front-core/src/i18n/demand-plan-template.ts';

const header = ['Location Id', 'Product Id', 'Date (represents the end of each period : month/week/day)',
  'Unit of Measure Id', 'Baseline Quantity', 'New Products Quantity', 'Uplift Quantity', 'Adjustment Quantity', 'CUSTOM_KF'];

test('the XLSX template translates fixed headers and keeps custom indicator identifiers', () => {
  const original = [header];
  const translated = localizeDemandPlanTemplate(original, 'pt-BR');
  assert.equal(translated[0][0], 'Código da localidade');
  assert.equal(translated[0][1], 'Código do material');
  assert.equal(translated[0][8], 'CUSTOM_KF');
  assert.equal(original[0][0], 'Location Id');
  assert.deepEqual(localizeDemandPlanTemplate(original, 'en'), original);
});

test('a changed server contract is rejected instead of translating the wrong positions', () => {
  assert.throws(() => localizeDemandPlanTemplate([['Unexpected', ...header.slice(1)]], 'pt-BR'), /canonical layout/);
});
