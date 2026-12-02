import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  buildProductionOverviewRequest,
  buildProductionOverviewResourceDetailRequest,
} from '../src/modules/production-overview/production-overview.types.ts';

test('Production Overview sends only the canonical physical selection', () => {
  const request = buildProductionOverviewRequest({
    supplyPlanId: 42,
    uomId: 'EA',
    locationIds: ['LOC-1', 'LOC-2'],
    materialIds: ['MAT-1'],
  });

  assert.deepEqual(request, {
    supplyPlanId: 42,
    uomId: 'EA',
    locationDTOs: [{ id: 'LOC-1' }, { id: 'LOC-2' }],
    valuesByMaterialCharacteristicId: { materialId: ['MAT-1'] },
  });
  assert.equal('workPlan' in request, false);
  assert.equal('characteristicPivot' in request, false);
});

test('Production Overview resource detail sends only the published material filter', () => {
  const request = buildProductionOverviewResourceDetailRequest(['MAT-1', 'MAT-2']);

  assert.deepEqual(request, {
    valuesByMaterialCharacteristicId: { materialId: ['MAT-1', 'MAT-2'] },
  });
  assert.equal('supplyPlanId' in request, false);
  assert.equal('uomId' in request, false);
  assert.equal('locationDTOs' in request, false);
});

test('Production Overview resource detail uses only the canonical on-demand POST endpoint', () => {
  const service = readFileSync(new URL('../src/modules/production-overview/production-overview.service.ts', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../src/modules/production-overview/ProductionOverviewPage.vue', import.meta.url), 'utf8');

  assert.match(service, /productionoverview\/\$\{supplyPlanId\}\/\$\{encodeURIComponent\(productionResourceId\)\}\/\$\{periodIndex\}\/details/);
  assert.match(service, /method: 'POST'/);
  assert.doesNotMatch(service, /volumesandcapacities|method: 'GET'/);
  assert.match(page, /@cell-click="loadResourceDetailFromCell"/);
  assert.doesNotMatch(page, /Work Plan.*edit|updateProductionOverviewResourceDetail/i);
});

test('Production Overview Community retains the canonical Planning Front dashboard hierarchy', () => {
  const page = readFileSync(new URL('../src/modules/production-overview/ProductionOverviewPage.vue', import.meta.url), 'utf8');

  assert.match(page, /DashboardPageLayout/);
  assert.match(page, /supplyPlanSelection/);
  assert.match(page, /productionDataUnavailable/);
  assert.match(page, /selectPlanAndUnitToOpenTheDashboard/);
  assert.match(page, /stockDemandInboundAndProductionConstrained/);
  assert.match(page, /stockDemandInboundAndProductionUnconstrained/);
  assert.match(page, /productionCapacityProductionResourcesSelection/);
  assert.match(page, /productionResources/);
  assert.match(page, /productionVolumeOccupationConstrained/);
  assert.match(page, /productionVolumeOccupationUnconstrained/);
  assert.match(page, /noConstrainedResourceRows/);
  assert.match(page, /noUnconstrainedResourceRows/);
  assert.match(page, /productionResourceDetailUnavailable/);
  assert.match(page, /noAllocationDetails/);
  assert.match(page, /resourceDetailSummaryCards/);
  assert.match(page, /productionLine/);
  assert.match(page, /availableHours/);
  assert.match(page, /detail-summary-cards/);
  assert.match(page, /<OfxTableToolbar v-if="resourceDetailRows\.length"/);
  assert.doesNotMatch(page, /Read-only physical lines|class="secondary-button"/);
  assert.match(page, /<OfxPivotTable :data="displayedPivotRows"/);
  assert.match(page, /:rows="\['planVersion', 'series'\]"/);
  assert.match(page, /:temporal-bucket-size="selectedSupplyPlanMeta\?\.bucketSize"/);
  assert.match(page, /period: row\.periodEnd/);
  const availability = readFileSync(new URL('../src/modules/production-overview/overview-availability.ts', import.meta.url), 'utf8');
  assert.match(page, /availableValues\(/);
  assert.match(availability, /Gap vs Unconstrained/);
  assert.match(page, /OfxDataTable/);
  assert.match(page, /OfxTableToolbar/);
  assert.match(page, /getCapacityUtilizationCellStyle/);
  assert.match(page, /occupationByProductionResourceConstrained/);
  assert.doesNotMatch(page, /OfxEditionAvailabilityMark/);
  assert.doesNotMatch(page, /Dynamic characteristics|enterprise-slot|Not available in the current edition/);
  assert.doesNotMatch(page, /Available in Enterprise/);
  assert.doesNotMatch(page, /Refresh selectors|Production sequencing|<table/);
  assert.doesNotMatch(page, /volumesandcapacities|fetchProductionPlanOccupationSequence/);

  const sectionOrder = [
    'stockDemandInboundAndProductionConstrained',
    'pivotTable',
    'productionCapacityProductionResourcesSelection',
    'productionVolumeOccupationConstrained',
    'occupationByProductionResourceConstrained',
  ].map((sectionTitle) => page.indexOf(sectionTitle));
  assert.deepEqual(sectionOrder, [...sectionOrder].sort((left, right) => left - right));
});

test('Production Overview follows the legacy optional-filter contract', () => {
  const page = readFileSync(new URL('../src/modules/production-overview/ProductionOverviewPage.vue', import.meta.url), 'utf8');

  // Planning Front and the legacy service both load the whole scope when these selections are empty.
  assert.match(page, /supplyPlanId\.value !== null\s*&& uomId\.value\.length > 0/);
  assert.match(page, /allLocationsSelected/);
  assert.match(page, /allMaterials/);
  assert.match(page, /isIncludedInSelectedScope\(selectedLocationIds\.value, stockAndProduction\.locationId\)/);
  assert.match(page, /isIncludedInSelectedScope\(selectedMaterialIds\.value, stockAndProduction\.materialId\)/);
  assert.match(page, /scopeHelp/);
  assert.doesNotMatch(page, /supplyPlanId\.value \?\?=|uomId\.value \|\|=/);
  assert.match(page, /avgConstrainedMetDemand/);
  assert.match(page, /avgConstrainedProduction/);
  assert.match(page, /avgUnconstrainedMetDemand/);
  assert.match(page, /avgUnconstrainedProduction/);
  assert.match(page, /summarizeBucket\(period, selectedSupplyPlanMeta\.value\?\.bucketSize\)/);
});

test('Production Overview keeps the resource-detail workspace stable while a new cell loads', () => {
  const page = readFileSync(new URL('../src/modules/production-overview/ProductionOverviewPage.vue', import.meta.url), 'utf8');

  assert.match(page, /const resourceDetailSelection = ref<ResourceDetailSelection \| null>\(null\)/);
  assert.match(page, /periodLabel: periodLabels\.value\[row\.periodIndex\][\s\S]*?summarizeBucket\(row\.periodEnd, selectedSupplyPlanMeta\.value\?\.bucketSize\)/);
  assert.match(page, /value: periodLabels\.value\[selection\.periodIndex\] \?\? selection\.periodLabel/);
  assert.match(page, /<OfxSectionCard v-if="resourceDetailSelection" :title="t\(\x27productionResourceDetail\x27\)">/);
  assert.match(page, /const requestId = \+\+resourceDetailRequestId/);
  assert.doesNotMatch(page, /resourceDetail\.value = null;\s*\n\s*try \{/);
  assert.match(page, /loadingProductionResourceDetail/);
});

test('Shared select delays overflow help for a chosen value and keeps it out of card clipping', () => {
  const selectField = readFileSync(new URL('../packages/front-shell/src/OfxSelectField.vue', import.meta.url), 'utf8');

  assert.match(selectField, /overflowTooltipDelayMs: 550/);
  assert.match(selectField, /if \(!hasValue\.value\) return/);
  assert.match(selectField, /window\.setTimeout\([\s\S]*?props\.overflowTooltipDelayMs/);
  assert.match(selectField, /<Teleport to="body">[\s\S]*?ref="tooltipRef"/);
  assert.match(selectField, /syncSelectedLabelTooltipPosition/);
});
