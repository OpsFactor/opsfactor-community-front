import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createI18n } from 'vue-i18n';
import { inventoryOverviewMessages } from '../src/modules/inventory-overview/inventory-overview-messages.ts';
import { localizeProductionPivotLabel, remapProductionPivotFilter } from '../packages/front-core/src/i18n/production-pivot.ts';
import { buildInventoryOverviewRequest, type InventoryOverviewSelection } from '../src/modules/inventory-overview/inventory-overview.types.ts';

for (const postHorizonPolicy of ['LIMIT_TO_PLANNING_HORIZON', 'AVERAGE_ALL_PERIODS'] as const) {
  test(`Inventory Overview preserves the physical snapshot contract for ${postHorizonPolicy}`, () => {
    const request = buildInventoryOverviewRequest({
      supplyPlanId: 42,
      unitOfMeasureId: 'EA',
      materialIds: ['M-1'],
      locationIds: ['L-1'],
      valuesByMaterialCharacteristicId: { brand: ['White Paper'] },
      valuesByLocationCharacteristicId: { region: ['South'] },
      postHorizonPolicy,
    } satisfies InventoryOverviewSelection);

    assert.deepEqual(Object.keys(request).sort(), [
      'locationIds',
      'materialIds',
      'postHorizonPolicy',
      'supplyPlanId',
      'unitOfMeasureId',
      'valuesByLocationCharacteristicId',
      'valuesByMaterialCharacteristicId',
    ]);
    assert.equal(request.postHorizonPolicy, postHorizonPolicy);
    assert.equal('primaryAxis' in request, false);
    assert.equal('financialAxis' in request, false);
  });
}

test('Inventory Overview opens one detailed snapshot then confines refinement to local analysis filters', async () => {
  const pageSource = await readFile(
    new URL('../src/modules/inventory-overview/InventoryOverviewPage.vue', import.meta.url),
    'utf8',
  );

  assert.match(pageSource, /DashboardPageLayout/);
  assert.match(pageSource, /constrainedTitle/);
  assert.match(pageSource, /unconstrainedTitle/);
  assert.match(pageSource, /visibility/);
  assert.match(pageSource, /unavailable/);
  assert.match(pageSource, /selectScope/);
  assert.match(pageSource, /open/);
  assert.match(pageSource, /loadedSelection/);
  assert.match(pageSource, /OfxContextSummary/);
  assert.match(pageSource, /changeSelection/);
  assert.match(pageSource, /locationCharacteristics/);
  assert.match(pageSource, /materialCharacteristics/);
  assert.match(pageSource, /materialLocationDetails/);
  assert.match(pageSource, /snapshotUnavailable/);
  assert.match(pageSource, /OfxPivotTable/);
  assert.match(pageSource, /temporal-bucket-size="monthly"/);
  assert.match(pageSource, /analysisHelp/);
  assert.doesNotMatch(pageSource, /required-edition="Pro \/ Enterprise"/);
  assert.match(pageSource, /<EChartAdapter :option="constrainedChartOption"/);
  assert.doesNotMatch(pageSource, /financialAxis/);
});

test('Inventory presentation follows the locale while preserving plan filter meaning', () => {
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: inventoryOverviewMessages });
  assert.equal(i18n.global.t('projectedStock'), inventoryOverviewMessages['pt-BR'].projectedStock);
  assert.equal(localizeProductionPivotLabel('Constrained', 'pt-BR'), 'Restrito');
  assert.deepEqual(remapProductionPivotFilter('planVersion', '==', 'Constrained', 'pt-BR',
    [{ planVersion: 'Restrito' }], 'en'), { operator: '==', value: 'Restrito' });
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('projectedStock'), 'Free projected stock');
});
