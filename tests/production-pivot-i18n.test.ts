import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { remapPivotFilters } from '../packages/front-perspective/src/pivot-filter-state.ts';
import test from 'node:test';
import { localizeProductionPivotLabel, localizeProductionPivotRows, remapProductionPivotFilter } from '../packages/front-core/src/i18n/production-pivot.ts';

test('production pivot translates only display dimensions and preserves source data', () => {
  const rows = [
    { planVersion: 'Constrained', series: 'Stock', value: 1234.5, location: 'Stock', sku: 'SKU-1' },
    { planVersion: 'Gap vs Unconstrained', series: 'Direct demand', value: -3, location: 'Cliente', sku: 'X' },
    { planVersion: 'Custom', series: 'Custom series', value: 0, location: 'Y', sku: 'Z' },
  ];
  const localized = localizeProductionPivotRows(rows, 'pt-BR');
  assert.deepEqual(localized.map(({ planVersion, series }) => [planVersion, series]), [
    ['Restrito', 'Estoque'], ['Diferença em relação ao irrestrito', 'Demanda direta'], ['Custom', 'Custom series'],
  ]);
  assert.equal(localized[0].location, 'Stock');
  assert.equal(localized[0].value, 1234.5);
  assert.equal(rows[0].planVersion, 'Constrained');
  assert.equal(rows[0].series, 'Stock');
  assert.deepEqual(localizeProductionPivotRows(rows, 'en'), rows);
  assert.equal(localizeProductionPivotLabel('Quantity', 'pt-BR'), 'Quantidade');
});

test('Legacy pivot label mapping matches the shared package', () => {
  const legacyRoot = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const legacy = readFileSync(resolve(legacyRoot, 'src/modules/visibility/pages/production-pivot.ts'), 'utf8');
  const shared = readFileSync(new URL('../packages/front-core/src/i18n/production-pivot.ts', import.meta.url), 'utf8');
  assert.equal(legacy.replace(/\r\n/g, '\n'), shared.replace(/\r\n/g, '\n'));
});


test('saved filters follow translated pivot values and preserve customer dimensions', () => {
  const rows = [
    { planVersion: 'Restrito', series: 'Demanda direta', period: '2027-04-04 · 01 de abr.–04 de abr.' },
    { planVersion: 'Irrestrito', series: 'Estoque', period: '2027-04-04 · 01 de abr.–04 de abr.' },
  ];
  const original = [
    ['planVersion', '==', 'Constrained'],
    ['series', 'in', ['Direct Demand', 'Stock']],
    ['period', '==', '2027-04-04 · Apr 01–Apr 04'],
    ['location', '==', 'Stock'],
  ];
  const translated = remapPivotFilters(original, (field, operator, value) =>
    remapProductionPivotFilter(field, operator, value, 'pt-BR', rows, 'en'));
  assert.deepEqual(translated, [
    ['planVersion', '==', 'Restrito'],
    ['series', 'in', ['Demanda direta', 'Estoque']],
    ['period', '==', '2027-04-04 · 01 de abr.–04 de abr.'],
    ['location', '==', 'Stock'],
  ]);
  assert.equal(original[0][2], 'Constrained');
  assert.deepEqual(remapProductionPivotFilter('series', 'contains', 'demand', 'pt-BR', rows, 'en'), {
    operator: 'in', value: ['Demanda direta', 'Demanda indireta'],
  });
  assert.deepEqual(remapProductionPivotFilter('planVersion', 'contains', 'res', 'pt-BR', rows, 'en'), {
    operator: 'in', value: ['__OPSFACTOR_NO_MATCHING_PIVOT_VALUE__'],
  });
  assert.deepEqual(remapProductionPivotFilter('series', 'begins with', 'direct', 'pt-BR', rows, 'en'), {
    operator: 'in', value: ['Demanda direta'],
  });
  const englishRows = [{ planVersion: 'Constrained', series: 'Direct demand', period: '2027-04-04 · Apr 01–Apr 04' }];
  assert.deepEqual(remapProductionPivotFilter('series', '==', 'Demanda direta', 'en', englishRows, 'pt-BR'), {
    operator: '==', value: 'Direct demand',
  });
});

test('pivot filter state helper remains aligned with Legacy', () => {
  const legacyRoot = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const legacy = readFileSync(resolve(legacyRoot, 'src/wrappers/perspective/pivot-filter-state.ts'), 'utf8');
  const shared = readFileSync(new URL('../packages/front-perspective/src/pivot-filter-state.ts', import.meta.url), 'utf8');
  assert.equal(legacy.replace(/\r\n/g, '\n'), shared.replace(/\r\n/g, '\n'));
});


test('restore reads the prior filter and preserves OR conjunction only on locale change', () => {
  const shared = readFileSync(new URL('../packages/front-perspective/src/PerspectivePivotAdapter.vue', import.meta.url), 'utf8');
  const legacyRoot = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const legacy = readFileSync(resolve(legacyRoot, 'src/wrappers/perspective/PerspectivePivotAdapter.vue'), 'utf8');
  for (const source of [shared, legacy]) {
    assert.match(source, /requestedFilterLocale !== lastLoadedFilterLocale/);
    assert.match(source, /previousFilters = saved\.filter/);
    assert.match(source, /previousFilterOp = saved\.filter_op/);
    assert.match(source, /remapPivotFilters\(previousFilters/);
    assert.match(source, /requestedFilterLocale, nextRows/);
  }
});
