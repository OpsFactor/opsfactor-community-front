import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { computed, nextTick, ref, watch } from 'vue';
import { createEmptyMaterialLocationScope } from '../src/features/material-location-scope/material-location-scope.types.ts';
import { buildPivotSeriesRows } from '../packages/front-perspective/src/pivot-series-aggregation.ts';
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
  assert.match(pageSource, /:key="pivotViewRevision"/);
  assert.match(pageSource, /:show-settings-toggle="false"/);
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

test('Community chart and pivot sum SKU policy results and calculate days from aggregated free stock', async () => {
  const page = await readFile(new URL('../src/modules/inventory-overview/InventoryOverviewPage.vue', import.meta.url), 'utf8');
  const source = page.split('<script setup lang="ts">')[1].split('</script>')[0];
  const syntax = ts.createSourceFile('InventoryOverviewPage.ts', source, ts.ScriptTarget.Latest, true);
  const compiled = ts.transpileModule(
    syntax.statements.filter((statement) => !ts.isImportDeclaration(statement)).map((statement) => statement.getText(syntax)).join('\n'),
    { compilerOptions: { target: ts.ScriptTarget.ES2022 } },
  ).outputText;
  const i18n = createI18n({ legacy: false, locale: 'en', messages: inventoryOverviewMessages });
  const context = vm.createContext({
    ref, computed, watch, i18n, inventoryOverviewMessages, localizeProductionPivotLabel, createEmptyMaterialLocationScope,
    useI18n: () => ({ t: i18n.global.t }), onMounted: () => {},
  });

  vm.runInContext(compiled + ';globalThis.page = { inventoryOverview, constrainedChartOption, displayedPivotRows, inventoryPivotAggregation, pivotGrouping, pivotRows, pivotViewRevision, selectedTableMetric, materialCharacteristics, analysisMaterialCharacteristicValues };', context);
  const view = context.page;
  const detail = (materialId: string, family: string, free: number, healthy: number, futureDemand: number) => ({
    materialId, materialDescription: null, locationId: 'L1', locationDescription: null,
    valuesByMaterialCharacteristicId: { family }, valuesByLocationCharacteristicId: {},
    blockedStock: [2, 2], committedStock: [3, 3],
    constrainedProjectedStock: [free, free], unconstrainedProjectedStock: [free, free],
    constrainedPhysicalStock: [free + 5, free + 5], unconstrainedPhysicalStock: [free + 5, free + 5],
    constrainedHealthyStock: [healthy, healthy], unconstrainedHealthyStock: [healthy, healthy],
    constrainedExcessStock: [free - healthy, free - healthy], unconstrainedExcessStock: [free - healthy, free - healthy],
    constrainedUnclassifiedStock: [0, 0], unconstrainedUnclassifiedStock: [0, 0],
    constrainedConsumption: [0, futureDemand], unconstrainedConsumption: [0, futureDemand],
  });
  const january = '2026-01-31T23:59:59';
  view.inventoryOverview.value = {
    unitOfMeasureId: 'EA',
    periods: [{ periodEnd: january }, { periodEnd: '2026-02-28T23:59:59' }],
    daysInPeriod: [31, 28],
    materialLocationDetails: [detail('A', 'PA', 6, 1, 10), detail('B', 'MP', 4, 4, 30)],
  };
  view.materialCharacteristics.value = [{ caracteristicaId: 'family', descricao: 'Family' }];

  const chart = view.constrainedChartOption.value;
  const series = (name: string) => chart.series.find((candidate: { name: string }) => candidate.name === name);
  assert.equal(chart.xAxis.data[0], 'Jan 31, 2026');
  assert.equal(series('Physical stock').data[0], 20);
  assert.equal(series('Free stock').data[0], 10);
  assert.equal(series('Free stock').stack, series('Committed to shipments').stack);
  assert.equal(series('Free stock').stack, series('Blocked stock').stack);
  assert.notEqual(series('Physical stock').stack, series('Free stock').stack);
  assert.equal(series('Healthy stock').stack, series('Excess stock').stack);
  assert.equal(series('Excess stock').data[0], 5);
  assert.equal(chart.series.filter((candidate: { type: string }) => candidate.type === 'bar').length, 6);
  assert.equal(series('Free stock (days)').yAxisIndex, 1);
  assert.equal(series('Free stock (days)').data[0], 7);

  const pivot = () => buildPivotSeriesRows(view.displayedPivotRows.value, view.pivotRows.value, view.inventoryPivotAggregation.value);
  const januaryValue = (metric: string) => pivot().find((row) => (
    row.plan === 'Constrained' && row.period === january && row.metric === metric
  ))?.value;
  assert.equal(view.pivotRows.value.join(','), 'plan');
  assert.equal(januaryValue('Free stock (days)'), 7);
  assert.equal(pivot().length, 4);

  view.pivotGrouping.value = ['material:family'];
  const januaryGroups = pivot().filter((row) => row.plan === 'Constrained' && row.period === january);
  assert.equal(januaryGroups.find((row) => row['Material: Family'] === 'PA')?.value, 28 * 6 / 10);
  assert.equal(januaryGroups.find((row) => row['Material: Family'] === 'MP')?.value, 28 * 4 / 30);

  view.pivotGrouping.value = [];
  await nextTick();
  const initialRevision = view.pivotViewRevision.value;
  view.analysisMaterialCharacteristicValues.value = { family: ['PA'] };
  await nextTick();
  assert.equal(view.pivotViewRevision.value, initialRevision + 1);
  assert.equal(januaryValue('Free stock (days)'), 28 * 6 / 10);
  assert.equal(view.constrainedChartOption.value.series.at(-1).data[0], 28 * 6 / 10);

  view.selectedTableMetric.value = 'QUANTITY';
  assert.ok(view.inventoryPivotAggregation.value.series.some((metric: { id: string }) => metric.id === 'unclassifiedStock'));
  assert.equal(view.pivotRows.value.join(','), 'plan,metric');
  assert.equal(januaryValue('Excess stock'), 5);
});
