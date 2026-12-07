<script setup lang="ts">
import { i18n } from '@/app/i18n';
import { useI18n } from 'vue-i18n';
import { localizeProductionPivotLabel } from '@opsfactor/front-core';
import { inventoryOverviewMessages } from './inventory-overview-messages';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref, watch } from 'vue';
import {
  OfxEmptyState,
  OfxEntityMultiSelect,
  OfxContextSummary,
  OfxPageHeader,
  OfxSectionCard,
  OfxSelectField,
} from '@opsfactor/front-shell';
import OfxPivotTable from '@/components/ofx/data-display/OfxPivotTable.vue';
import DashboardPageLayout from '@/layouts/page/DashboardPageLayout.vue';
import EChartAdapter from '@/wrappers/echarts/EChartAdapter.vue';
import MaterialLocationScopeFilters from '@/features/material-location-scope/MaterialLocationScopeFilters.vue';
import {
  createEmptyMaterialLocationScope,
  type MaterialLocationScope,
  type MaterialLocationScopeCatalog,
} from '@/features/material-location-scope/material-location-scope.types';
import { getInventoryOverview, getInventoryOverviewSelectors } from './inventory-overview.service';
import type {
  InventoryOverview,
  InventoryOverviewCharacteristic,
  InventoryOverviewMaterialLocationDetail,
  PostHorizonPolicy,
  SupplyPlanOption,
} from './inventory-overview.types';

const { t } = useI18n({ useScope: 'local', messages: inventoryOverviewMessages });

const stockBars = [
  { key: 'physicalStock', color: '#497bbb' },
  { key: 'freeStock', stack: 'position', color: '#36a394' },
  { key: 'committedStock', stack: 'position', color: '#8062b1' },
  { key: 'blockedStock', stack: 'position', color: '#68788d' },
  { key: 'healthyStock', stack: 'policy', color: '#54985d' },
  { key: 'excessStock', stack: 'policy', color: '#dc8237' },
] as const;

const stockMetrics = [...stockBars.map(({ key }) => key), 'unclassifiedStock'] as const;
type StockMetric = typeof stockMetrics[number];
type PlanSeries = Record<StockMetric | 'consumption', number[]>;
type PivotAggregation = NonNullable<InstanceType<typeof OfxPivotTable>['$props']['seriesAggregation']>;
type InventoryTableMetric = 'COVERAGE_DAYS' | 'QUANTITY';
type InventoryPivotDimension = {
  value: string;
  label: string;
  field: string;
  read: (detail: InventoryOverviewMaterialLocationDetail) => string;
};

const plans = ['Constrained', 'Unconstrained'] as const;
const pivotGrouping = ref<string[]>([]);
const pivotViewRevision = ref(0);
const selectedTableMetric = ref<InventoryTableMetric>('COVERAGE_DAYS');

const supplyPlans = ref<SupplyPlanOption[]>([]);
const unitOfMeasureIds = ref<string[]>([]);
const materialCharacteristics = ref<InventoryOverviewCharacteristic[]>([]);
const locationCharacteristics = ref<InventoryOverviewCharacteristic[]>([]);
const materialLocationCatalog = ref<MaterialLocationScopeCatalog>({
  materials: [],
  locations: [],
  materialCharacteristics: [],
  locationCharacteristics: [],
});
const supplyPlanId = ref<number | null>(null);
const unitOfMeasureId = ref('');
const initialScope = ref<MaterialLocationScope>(createEmptyMaterialLocationScope());
const analysisMaterialIds = ref<string[]>([]);
const analysisLocationIds = ref<string[]>([]);
const analysisMaterialCharacteristicValues = ref<Record<string, string[]>>({});
const analysisLocationCharacteristicValues = ref<Record<string, string[]>>({});
const postHorizonPolicy = ref<PostHorizonPolicy>('LIMIT_TO_PLANNING_HORIZON');
const openedPostHorizonPolicy = ref<PostHorizonPolicy>('LIMIT_TO_PLANNING_HORIZON');
const inventoryOverview = ref<InventoryOverview | null>(null);
const isEditingInitialSelection = ref(true);
const isLoadingSelectors = ref(true);
const isLoadingOverview = ref(false);
const errorMessage = ref<string | null>(null);

const canLoadOverview = computed(() => supplyPlanId.value !== null && unitOfMeasureId.value.length > 0);
const periodLabels = computed(() => inventoryOverview.value?.periods.map((period) => formatDate(period.periodEnd)) ?? []);
const supplyPlanOptions = computed(() => supplyPlans.value.map((supplyPlan) => ({ value: String(supplyPlan.supplyPlanId), label: supplyPlanLabel(supplyPlan) })));
const unitOfMeasureOptions = computed(() => unitOfMeasureIds.value.map((id) => ({ value: id, label: id })));
const tableMetricOptions = computed(() => [
  { value: 'COVERAGE_DAYS', label: t('daysOfSupply') },
  { value: 'QUANTITY', label: t('quantityUnit', { unit: inventoryOverview.value?.unitOfMeasureId ?? '' }) },
]);
const postHorizonOptions = computed(() => [
  { value: 'LIMIT_TO_PLANNING_HORIZON', label: t('limitHorizon') },
  { value: 'AVERAGE_ALL_PERIODS', label: t('averageDemand') },
]);

const loadedDetails = computed(() => inventoryOverview.value?.materialLocationDetails ?? []);
/** Distinguishes an old running backend (field absent) from a valid empty physical scope. */
const isDetailedSnapshotUnavailable = computed(() => (
  inventoryOverview.value !== null && (
    !Array.isArray(inventoryOverview.value.materialLocationDetails)
    || inventoryOverview.value.materialLocationDetails.some((detail) => plans.some((plan) => (
      Object.values(readPlanSeries(detail, plan)).some((values) => (
        !Array.isArray(values) || values.length !== inventoryOverview.value?.periods.length
      ))
    )))
  )
));
const analysisMaterialOptions = computed(() => distinctEntityOptions(loadedDetails.value, 'material'));
const analysisLocationOptions = computed(() => distinctEntityOptions(loadedDetails.value, 'location'));
const analysisMaterialCharacteristics = computed(() => characteristicOptionsFromSnapshot(
  materialCharacteristics.value,
  loadedDetails.value,
  'material',
));
const analysisLocationCharacteristics = computed(() => characteristicOptionsFromSnapshot(
  locationCharacteristics.value,
  loadedDetails.value,
  'location',
));
const pivotGroupingOptions = computed<InventoryPivotDimension[]>(() => [
  {
    value: 'location',
    label: t('byLocation'),
    field: t('byLocation'),
    read: (detail) => selectorLabel({ id: detail.locationId, description: detail.locationDescription }),
  },
  {
    value: 'material',
    label: t('byMaterial'),
    field: t('byMaterial'),
    read: (detail) => selectorLabel({ id: detail.materialId, description: detail.materialDescription }),
  },
  ...analysisLocationCharacteristics.value.map((characteristic): InventoryPivotDimension => {
    const label = t('locationCharacteristic', { name: characteristic.descricao });
    return {
      value: `location:${characteristic.caracteristicaId}`, label, field: label,
      read: (detail) => detail.valuesByLocationCharacteristicId[characteristic.caracteristicaId] ?? '',
    };
  }),
  ...analysisMaterialCharacteristics.value.map((characteristic): InventoryPivotDimension => {
    const label = t('materialCharacteristic', { name: characteristic.descricao });
    return {
      value: `material:${characteristic.caracteristicaId}`, label, field: label,
      read: (detail) => detail.valuesByMaterialCharacteristicId[characteristic.caracteristicaId] ?? '',
    };
  }),
]);
const activePivotDimensions = computed(() => (
  pivotGroupingOptions.value.filter((dimension) => pivotGrouping.value.includes(dimension.value))
));
const pivotRows = computed(() => [
  'plan',
  ...activePivotDimensions.value.map((dimension) => dimension.field),
  ...(selectedTableMetric.value === 'QUANTITY' ? ['metric'] : []),
]);

const filteredDetails = computed(() => loadedDetails.value.filter((detail) => (
  includesWhenSelected(analysisMaterialIds.value, detail.materialId)
  && includesWhenSelected(analysisLocationIds.value, detail.locationId)
  && hasCharacteristicValues(detail.valuesByMaterialCharacteristicId, analysisMaterialCharacteristicValues.value)
  && hasCharacteristicValues(detail.valuesByLocationCharacteristicId, analysisLocationCharacteristicValues.value)
)));

const constrainedSeries = computed(() => aggregateSeries(filteredDetails.value, 'Constrained'));
const unconstrainedSeries = computed(() => aggregateSeries(filteredDetails.value, 'Unconstrained'));
const constrainedCoverage = computed(() => calculateCoverageDays(constrainedSeries.value.freeStock, constrainedSeries.value.consumption));
const unconstrainedCoverage = computed(() => calculateCoverageDays(unconstrainedSeries.value.freeStock, unconstrainedSeries.value.consumption));

/** Pass complete temporal vectors so the pivot can calculate coverage after aggregation. */
const displayedPivotRows = computed(() => filteredDetails.value.flatMap((detail) => plans.map((plan) => ({
  ...Object.fromEntries(activePivotDimensions.value.map(({ field, read }) => [field, read(detail)])),
  plan: localizeProductionPivotLabel(plan, i18n.global.locale.value),
  ...readPlanSeries(detail, plan),
}))));

const inventoryPivotAggregation = computed<PivotAggregation>(() => ({
  columnField: 'period',
  columnValues: inventoryOverview.value?.periods.map((period) => period.periodEnd) ?? [],
  series: selectedTableMetric.value === 'QUANTITY'
    ? stockMetrics.map((key) => ({ id: key, label: t(key), kind: 'base' as const, sourceField: key }))
    : [
      { id: 'freeStock', kind: 'base', sourceField: 'freeStock', visible: false },
      { id: 'consumption', kind: 'base', sourceField: 'consumption', visible: false },
      {
        id: 'daysOfSupply',
        kind: 'custom',
        label: t('daysOfSupply'),
        dependsOn: ['freeStock', 'consumption'],
        calculate: ({ series }) => calculateCoverageDays(series.freeStock, series.consumption),
      },
    ],
}));

// The previous Perspective view can still be subscribed to its old calculated table after a scope change.
watch([displayedPivotRows, pivotRows, openedPostHorizonPolicy], () => { pivotViewRevision.value += 1; });

const selectedSupplyPlanLabel = computed(() => {
  const supplyPlan = supplyPlans.value.find((candidate) => candidate.supplyPlanId === supplyPlanId.value);
  return supplyPlan ? supplyPlanLabel(supplyPlan) : t('notSelected');
});
const initialSelectionSummary = computed(() => [
  { label: t('supplyPlan'), value: selectedSupplyPlanLabel.value },
  { label: t('unit'), value: unitOfMeasureId.value || t('notSelected') },
  { label: t('materials'), value: selectedScopeLabel(initialScope.value.materialIds, t('allActiveMaterials')) },
  { label: t('locations'), value: selectedScopeLabel(initialScope.value.locationIds, t('allActiveLocations')) },
  { label: t('materialCharacteristics'), value: selectedCharacteristicSummary(initialScope.value.valuesByMaterialCharacteristicId) },
  { label: t('locationCharacteristics'), value: selectedCharacteristicSummary(initialScope.value.valuesByLocationCharacteristicId) },
]);

function distinctEntityOptions(details: InventoryOverviewMaterialLocationDetail[], dimension: 'material' | 'location') {

  const entries = new Map<string, string>();
  details.forEach((detail) => {
    const id = dimension === 'material' ? detail.materialId : detail.locationId;
    const description = dimension === 'material' ? detail.materialDescription : detail.locationDescription;
    entries.set(id, selectorLabel({ id, description }));
  });
  return [...entries].map(([value, label]) => ({ value, label }));
}

function characteristicOptionsFromSnapshot(
  characteristics: InventoryOverviewCharacteristic[],
  details: InventoryOverviewMaterialLocationDetail[],
  dimension: 'material' | 'location',
) {

  return characteristics.map((characteristic) => {
    const values = new Set<string>();
    details.forEach((detail) => {
      const detailValues = dimension === 'material'
        ? detail.valuesByMaterialCharacteristicId
        : detail.valuesByLocationCharacteristicId;
      const value = detailValues[characteristic.caracteristicaId];
      if (value) values.add(value);
    });
    return {
      ...characteristic,
      options: [...values].sort().map((value) => ({ value, label: value })),
    };
  }).filter((characteristic) => characteristic.options.length > 0);
}

function selectorLabel(option: { id: string; description: string | null }): string {

  return option.description?.trim() ? `${option.id} — ${option.description}` : option.id;
}

function supplyPlanLabel(supplyPlan: SupplyPlanOption): string {

  return supplyPlan.description?.trim()
    ? `#${supplyPlan.supplyPlanId} — ${supplyPlan.description}`
    : t('planNumber', { id: supplyPlan.supplyPlanId });
}

function formatDate(value: string): string {

  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? value
    : new Intl.DateTimeFormat(i18n.global.locale.value, { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

function includesWhenSelected(selectedValues: string[], candidate: string): boolean {

  return !selectedValues.length || selectedValues.includes(candidate);
}

/** Applies AND across characteristics and OR across values in one characteristic. */
function hasCharacteristicValues(valuesByCharacteristicId: Record<string, string>, selectedValuesByCharacteristicId: Record<string, string[]>): boolean {

  return Object.entries(selectedValuesByCharacteristicId).every(([characteristicId, selectedValues]) => (
    !selectedValues.length || selectedValues.includes(valuesByCharacteristicId[characteristicId] ?? '')
  ));
}

/** The API has already classified each SKU and location for the period's policy. */
function readPlanSeries(detail: InventoryOverviewMaterialLocationDetail, plan: typeof plans[number]): PlanSeries {

  const prefix = plan === 'Constrained' ? 'constrained' : 'unconstrained';
  return {
    physicalStock: detail[`${prefix}PhysicalStock`],
    freeStock: detail[`${prefix}ProjectedStock`],
    committedStock: detail.committedStock,
    blockedStock: detail.blockedStock,
    healthyStock: detail[`${prefix}HealthyStock`],
    excessStock: detail[`${prefix}ExcessStock`],
    unclassifiedStock: detail[`${prefix}UnclassifiedStock`],
    consumption: detail[`${prefix}Consumption`],
  };

}

function aggregateSeries(details: InventoryOverviewMaterialLocationDetail[], plan: typeof plans[number]): PlanSeries {

  const numberOfPeriods = inventoryOverview.value?.periods.length ?? 0;
  const seriesKeys = [...stockMetrics, 'consumption'] as const;
  const aggregate = Object.fromEntries(seriesKeys.map((key) => [key, new Array<number>(numberOfPeriods).fill(0)])) as PlanSeries;
  for (const detail of details) {
    const series = readPlanSeries(detail, plan);
    for (const key of seriesKeys) {
      series[key].forEach((value, periodIndex) => { aggregate[key][periodIndex] += value; });
    }
  }
  return aggregate;

}

/** Coverage starts from free stock at closing and consumes subsequent calendar buckets. */
function calculateCoverageDays(freeStock: readonly number[], consumption: readonly number[]): number[] {

  const periodDays = inventoryOverview.value?.daysInPeriod ?? [];
  const totalDays = periodDays.reduce((total, days) => total + days, 0);
  const averageDailyConsumption = totalDays > 0
    ? consumption.reduce((total, value) => total + value, 0) / totalDays
    : 0;
  return freeStock.map((stockAtPeriodEnd, periodIndex) => {
    let remainingStock = stockAtPeriodEnd;
    let coverageDays = 0;
    for (let futurePeriodIndex = periodIndex + 1; futurePeriodIndex < consumption.length && remainingStock > 0; futurePeriodIndex += 1) {
      const futureConsumption = consumption[futurePeriodIndex];
      const days = periodDays[futurePeriodIndex];
      if (futureConsumption <= 0) coverageDays += days;
      else if (remainingStock > futureConsumption) { coverageDays += days; remainingStock -= futureConsumption; }
      else { coverageDays += days * remainingStock / futureConsumption; remainingStock = 0; }
    }
    if (remainingStock > 0 && openedPostHorizonPolicy.value === 'AVERAGE_ALL_PERIODS' && averageDailyConsumption > 0) coverageDays += remainingStock / averageDailyConsumption;
    return coverageDays;
  });

}

function buildInventoryChartOption(series: PlanSeries, coverage: number[]) {

  return {
    tooltip: { trigger: 'axis' },
    legend: { type: 'scroll', top: 0 },
    grid: { top: 62, left: 70, right: 70, bottom: 52 },
    xAxis: { type: 'category', data: periodLabels.value, axisLabel: { hideOverlap: true }, axisPointer: { type: 'shadow' } },
    yAxis: [
      { type: 'value', name: inventoryOverview.value?.unitOfMeasureId ?? '' },
      { type: 'value', name: t('daysAxis'), position: 'right', min: 0, splitLine: { show: false } },
    ],
    series: [
      ...stockBars.map((bar) => ({
        name: t(bar.key), type: 'bar', stack: 'stack' in bar ? bar.stack : undefined,
        data: series[bar.key], barMaxWidth: 28, itemStyle: { color: bar.color },
      })),
      {
        name: t('daysOfSupply'), type: 'line', yAxisIndex: 1, data: coverage,
        lineStyle: { color: '#bd5558', width: 2 }, itemStyle: { color: '#bd5558' },
      },
    ],
  };

}

const constrainedChartOption = computed(() => buildInventoryChartOption(constrainedSeries.value, constrainedCoverage.value));
const unconstrainedChartOption = computed(() => buildInventoryChartOption(unconstrainedSeries.value, unconstrainedCoverage.value));

function selectedScopeLabel(selectedValues: string[], allLabel: string): string {

  return selectedValues.length ? t('selectedCount', { count: selectedValues.length }) : allLabel;
}

function selectedCharacteristicSummary(valuesByCharacteristicId: Record<string, string[]>): string {

  const selectedValues = Object.values(valuesByCharacteristicId).flat();
  return selectedValues.length ? t(selectedValues.length === 1 ? 'selectedValue' : 'selectedValues', { count: selectedValues.length }) : t('noRestriction');
}

function createCharacteristicSelections(characteristics: InventoryOverviewCharacteristic[]): Record<string, string[]> {

  return Object.fromEntries(characteristics.map((characteristic) => [characteristic.caracteristicaId, []]));
}

function resetAnalysisFilters(): void {

  analysisMaterialIds.value = [];
  analysisLocationIds.value = [];
  analysisMaterialCharacteristicValues.value = createCharacteristicSelections(materialCharacteristics.value);
  analysisLocationCharacteristicValues.value = createCharacteristicSelections(locationCharacteristics.value);
}

function editInitialSelection(): void {

  isEditingInitialSelection.value = true;
  errorMessage.value = null;
}

async function loadSelectors(): Promise<void> {

  isLoadingSelectors.value = true;
  errorMessage.value = null;
  try {
    const selectors = await getInventoryOverviewSelectors();
    supplyPlans.value = selectors.supplyPlans;
    unitOfMeasureIds.value = selectors.unitOfMeasureIds;
    materialCharacteristics.value = selectors.materialCharacteristics;
    locationCharacteristics.value = selectors.locationCharacteristics;
    materialLocationCatalog.value = {
      materials: selectors.materials,
      locations: selectors.locations,
      materialCharacteristics: selectors.materialCharacteristics,
      locationCharacteristics: selectors.locationCharacteristics,
    };
    initialScope.value = createEmptyMaterialLocationScope(materialLocationCatalog.value);
    resetAnalysisFilters();
    supplyPlanId.value ??= selectors.supplyPlans[0]?.supplyPlanId ?? null;
    unitOfMeasureId.value ||= selectors.unitOfMeasureIds[0] ?? '';
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('selectorsError');
  } finally {
    isLoadingSelectors.value = false;
  }
}

async function loadOverview(): Promise<void> {

  if (!canLoadOverview.value || supplyPlanId.value === null) return;
  isLoadingOverview.value = true;
  errorMessage.value = null;
  try {
    const requestedPostHorizonPolicy = postHorizonPolicy.value;
    inventoryOverview.value = await getInventoryOverview({
      supplyPlanId: supplyPlanId.value,
      unitOfMeasureId: unitOfMeasureId.value,
      ...initialScope.value,
      postHorizonPolicy: requestedPostHorizonPolicy,
    });
    openedPostHorizonPolicy.value = requestedPostHorizonPolicy;
    resetAnalysisFilters();
    pivotGrouping.value = [];
    isEditingInitialSelection.value = false;
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('overviewError');
  } finally {
    isLoadingOverview.value = false;
  }
}

onMounted(loadSelectors);
</script>

<template>
  <DashboardPageLayout class="inventory-overview-page">
    <OfxPageHeader :eyebrow="t('visibility')" :title="t('title')" :description="t('pageHelp')" />

    <p v-if="errorMessage && inventoryOverview" class="message message-error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard v-if="isEditingInitialSelection || !inventoryOverview" :title="t('initialSelection')" :description="t('initialHelp')">
      <div class="grid gap-4 xl:grid-cols-4">
        <OfxSelectField :label="t('supplyPlanVersion')" :model-value="supplyPlanId === null ? '' : String(supplyPlanId)" :options="supplyPlanOptions" :disabled="isLoadingSelectors" @update:model-value="supplyPlanId = $event ? Number($event) : null" />
        <OfxSelectField v-model="unitOfMeasureId" :label="t('unit')" :options="unitOfMeasureOptions" :disabled="isLoadingSelectors" />
        <OfxSelectField v-model="postHorizonPolicy" :label="t('postHorizon')" :options="postHorizonOptions" :show-placeholder-option="false" :disabled="isLoadingSelectors" />
      </div>
      <MaterialLocationScopeFilters
        v-model="initialScope"
        class="mt-5"
        :catalog="materialLocationCatalog"
        :description="t('scopeHelp')"
      />
      <template #actions><OfxButton variant="secondary" icon="open" :disabled="!canLoadOverview || isLoadingOverview" @click="loadOverview">{{ isLoadingOverview ? t('loading') : inventoryOverview ? t('reload') : t('open') }}</OfxButton></template>
    </OfxSectionCard>

    <OfxEmptyState v-if="!isLoadingSelectors && errorMessage && !inventoryOverview" class="mt-6" :title="t('unavailable')" :description="errorMessage" />
    <OfxEmptyState v-else-if="!isLoadingSelectors && !inventoryOverview" class="mt-6" :title="t('selectScope')" :description="t('scopeDescription')" />

    <template v-else-if="inventoryOverview">
      <OfxContextSummary v-if="!isEditingInitialSelection" class="mt-6" :title="t('loadedSelection')" :description="t('loadedHelp')" :metrics="initialSelectionSummary">
        <template #actions><OfxButton variant="filter" icon="filter" :disabled="isLoadingOverview" @click="editInitialSelection">{{ t('changeSelection') }}</OfxButton></template>
      </OfxContextSummary>

      <OfxSectionCard class="mt-6" :title="t('analysisFilters')" :description="t('analysisHelp')">
        <div class="grid gap-4 xl:grid-cols-2">
          <OfxEntityMultiSelect v-model="analysisLocationIds" :label="t('locations')" :options="analysisLocationOptions" :placeholder="t('allLocations')" />
          <OfxEntityMultiSelect v-model="analysisMaterialIds" :label="t('materials')" :options="analysisMaterialOptions" :placeholder="t('allMaterials')" />
          <OfxEntityMultiSelect v-for="characteristic in analysisLocationCharacteristics" :key="`location-${characteristic.caracteristicaId}`" v-model="analysisLocationCharacteristicValues[characteristic.caracteristicaId]" :label="characteristic.descricao" :options="characteristic.options" :placeholder="t('allValues')" />
          <OfxEntityMultiSelect v-for="characteristic in analysisMaterialCharacteristics" :key="`material-${characteristic.caracteristicaId}`" v-model="analysisMaterialCharacteristicValues[characteristic.caracteristicaId]" :label="characteristic.descricao" :options="characteristic.options" :placeholder="t('allValues')" />
        </div>
        <template #actions><OfxButton variant="filter" icon="close" @click="resetAnalysisFilters">{{ t('clearFilters') }}</OfxButton></template>
      </OfxSectionCard>

      <OfxEmptyState v-if="isDetailedSnapshotUnavailable" class="mt-6" :title="t('snapshotUnavailable')" :description="t('snapshotHelp')" />
      <OfxEmptyState v-else-if="!filteredDetails.length" class="mt-6" :title="t('noRows')" :description="t('noRowsHelp')" />
      <template v-else>
        <div v-if="inventoryOverview.periods.length" class="mt-6 grid gap-6">
          <OfxSectionCard :title="t('constrainedTitle', { unit: inventoryOverview.unitOfMeasureId })"><EChartAdapter :option="constrainedChartOption" :height="380" /></OfxSectionCard>
          <OfxSectionCard :title="t('unconstrainedTitle', { unit: inventoryOverview.unitOfMeasureId })"><EChartAdapter :option="unconstrainedChartOption" :height="380" /></OfxSectionCard>
        </div>
        <OfxSectionCard class="mt-6" :title="t('inventoryAnalysis')" :description="t('inventoryHelp')">
          <div class="mb-4 grid gap-4 sm:max-w-2xl sm:grid-cols-2">
            <OfxEntityMultiSelect v-model="pivotGrouping" :label="t('groupBy')" :options="pivotGroupingOptions" :placeholder="t('wholeScope')" />
            <OfxSelectField :label="t('showTable')" :model-value="selectedTableMetric" :options="tableMetricOptions" :show-placeholder-option="false" @update:model-value="selectedTableMetric = $event as InventoryTableMetric" />
          </div>
          <OfxPivotTable :key="pivotViewRevision" :data="displayedPivotRows" :series-aggregation="inventoryPivotAggregation" :rows="pivotRows" :allow-row-selection="false" :columns="['period']" :measures="[{ field: 'value', label: t('periodValue'), aggregation: 'sum', allowAggregationChange: false, allowedAggregations: ['sum'] }]" :height="500" base-name="inventory-overview-analysis" :allow-measure-selection="false" :allow-aggregation-selection="false" :show-measure-controls="false" :show-totals-controls="false" :show-settings-toggle="false" :allow-split-by-selection="false" :show-datagrid-toolbar="false" :show-reset-control="false" :show-plugin-selector="false" :show-plugin-settings-control="false" :show-all-columns-section="false" :show-expressions-section="false" :show-status-metrics="false" :show-title-field="false" :show-actions="false" group-rollup-mode="flat" :hide-grand-totals="true" temporal-bucket-size="monthly" />
        </OfxSectionCard>
      </template>
    </template>
  </DashboardPageLayout>
</template>

<style scoped>
.message { border-radius: 14px; padding: .85rem 1rem; font-size: .875rem; }
.message-error { border: 1px solid #f0b7b2; background: #fff8f7; color: #b42318; }
</style>
