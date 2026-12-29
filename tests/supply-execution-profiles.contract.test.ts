import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  COMMUNITY_EDITABLE_SUPPLY_EXECUTION_PROFILE_FIELDS,
  toCommunitySupplyExecutionProfilePayload,
} from '../src/modules/supply-execution-profiles/community-supply-execution-profile.contract.ts';

test('Supply Execution Profile adapter preserves Community fields and fixes heuristic invariants', () => {

  const payload = toCommunitySupplyExecutionProfilePayload({
    id: ' SUPPLY-01 ',
    useDemandPlanAverageBeyondHorizon: true,
    description: ' Operational heuristic profile ',
    planHorizonInDays: 90,
    calendarProfileId: 'CALENDAR-DAILY',
    generatePlannedInboundOrders: true,
    generatePlannedProductionOrders: true,
    generateUnconstrainedPlan: false,
    heuristicUnconstrainedPlanCapacityLeveling: true,
    consolidateClientDemand: true,
    inventoryPolicyIdSet: ['IP-02', 'IP-01'],
    executionModel: 'Optimizer',
    productiveCapacityType: 'Shift Allocation / Day',
    directDemandFairShare: false,
    executeSupplyPlanForAllLocations: false,
    materialFilterId: 'FILTER-01',
    considerStorageCost: true,
    productionResourceConfigurationSet: [{ productionResourceId: 'LINE-01' }],
  });

  assert.equal(payload.useDemandPlanAverageBeyondHorizon, true);
  assert.equal(payload.calendarProfileId, 'CALENDAR-DAILY');
  assert.equal('planHorizonInDays' in payload, false);
  assert.equal(payload.id, 'SUPPLY-01');
  assert.equal(payload.description, 'Operational heuristic profile');
  assert.equal(payload.executionModel, 'Heuristic');
  assert.equal(payload.considerForecastForMto, true);
  assert.equal(payload.automaticallyRunConstrainedPlan, true);
  assert.equal(payload.productiveCapacityType, 'Total Hours / Day');
  assert.equal(payload.directDemandFairShare, true);
  assert.equal(payload.executeSupplyPlanForAllLocations, true);
  assert.deepEqual(payload.inventoryPolicyIdSet, ['IP-02', 'IP-01']);

  for (const enterpriseField of [
    'materialFilterId',
    'allocateTransfersInFleets',
    'enableLineSequencing',
    'generateProductionScheduling',
    'considerStorageCost',
    'considerSellinOrdersFuture',
    'productionResourceConfigurationSet',
    'hardOccupationRate',
    'generateUnconstrainedPlan',
    'heuristicUnconstrainedPlanCapacityLeveling',
    'ignoreProductionConstraintsForUnconstrainedPlan',
    'consolidateClientDemand',
    'demandConsolidationMode',
  ]) {
    assert.equal(
      enterpriseField in payload,
      false,
      `${enterpriseField} must remain outside the Community request.`,
    );
  }

});

test('Supply Execution Profile adapter rejects a blank persisted identity', () => {

  assert.throws(
    () => toCommunitySupplyExecutionProfilePayload({ id: '   ' }),
    /profile id is required/i,
  );

});

test('Supply Execution Profile adapter declares the complete editable Community field set', () => {

  assert.deepEqual(COMMUNITY_EDITABLE_SUPPLY_EXECUTION_PROFILE_FIELDS, [
    'calendarProfileId',
    'generatePlannedInboundOrders',
    'generatePlannedProductionOrders',
    'generatePlannedInboundOrdersWhenProductionIsViable',
    'alwaysUseDrp',
    'roundRequisitionsByMoqAndLotSize',
    'roundRequisitionsByMoqAndLotSizeForAllExpeditionPeriods',
    'expeditionPeriodsToRoundRequisitionsByMoqAndLotSize',
    'roundProductionByMoqAndLotSize',
    'roundProductionByMoqAndLotSizeForAllPeriods',
    'periodsToRoundProductionByMoqAndLotSize',
    'considerInitialStock',
    'saveInventoryPlan',
    'considerProductionConstraints',
    'targetStockModel',
    'useDemandPlanAverageBeyondHorizon',
    'planTypeForWorkVersion',
  ]);

});

test('Supply Execution Profiles uses the canonical Planning Front composition with a Community API boundary', () => {

  const service = readFileSync(
    new URL('../src/modules/supply-execution-profiles/supply-execution-profiles.service.ts', import.meta.url),
    'utf8',
  );
  const page = readFileSync(
    new URL('../src/modules/supply-execution-profiles/SupplyExecutionProfilesInspectorPage.vue', import.meta.url),
    'utf8',
  );

  assert.match(service, /requestJson<SupplyExecutionProfile\[\]>\('\/api\/secured\/supplyplanexecutionprofile'\)/);
  assert.match(service, /httpRequest\('\/api\/secured\/supplyplanexecutionprofile'/);
  assert.match(service, /const communityPayload = toCommunitySupplyExecutionProfilePayload\(calendarBasedProfile\)/);
  assert.match(service, /body: JSON\.stringify\(communityPayload\)/);
  assert.match(service, /'\/api\/secured\/configs\/inventorypolicy'/);

  for (const forbiddenTransport of [
    '/api/secured/supplyplanexecutionprofile/location',
    '/api/secured/supplyplanexecutionprofile/processchainsteps',
    '/api/secured/dataupload/json/',
    '/api/secured/logistics/costcurves',
    '/planning/supply/execute',
  ]) {
    assert.equal(service.includes(forbiddenTransport), false, `Transport must not use ${forbiddenTransport}`);
  }

  assert.ok(page.split('\n').length > 2_300, 'The canonical Planning Front form must not be replaced by a reduced inspector.');
  assert.match(page, /pageTitle/);
  assert.match(page, /<OfxSectionCard v-if="!loadError" :title="t\('profileSelection'\)">/);
  assert.match(page, /closeNewProfile[\s\S]*?newProfile/);
  assert.match(page, /copyAction/);
  assert.match(page, /saving[\s\S]*?saveProfile/);
  assert.match(page, /<OfxSelectField[\s\S]*?profile/);
  assert.match(page, /identity/);
  assert.match(page, /engine/);
  assert.match(page, /inventoryPolicy/);
  assert.match(page, /capacityLeveling/);
  assert.match(page, /demandInputs/);
  assert.match(page, /id: 'demand',[\s\S]*?requiredEdition: 'Pro \/ Enterprise'/);
  assert.match(page, /current\.consolidateClientDemand[\s\S]*?locked-label="Pro \/ Enterprise"/);
  assert.match(page, /constraints/);
  assert.match(page, /resourceExceptions/);
  assert.match(page, /startingInventory/);
  assert.match(page, /locationConfig/);
  assert.match(page, /locked-label="Pro \/ Enterprise"/);
  assert.match(page, /requiredEdition: 'Pro \/ Enterprise'/);
  assert.doesNotMatch(page, /Refresh catalog/);
  assert.doesNotMatch(page, /Review save/);

});

test('Community shows both heuristic plans as active and reserves the edition mark for customization', async () => {
  const page = readFileSync(new URL('../src/modules/supply-execution-profiles/SupplyExecutionProfilesInspectorPage.vue', import.meta.url), 'utf8');
  const navigation = page.split("id: 'unconstrained',")[1].split('});')[0];
  assert.match(navigation, /isHeuristic.value \? t\('planCalculation'\)/);
  assert.match(navigation, /requiredEdition: isOptimizer.value \? 'Pro \/ Enterprise' : undefined/);

  const summary = page.split("selectedSection === 'unconstrained'")[1].split('</OfxSectionCard>')[0];
  assert.doesNotMatch(summary, /OfxToggleField|v-model/);
  assert.match(summary, /v-for="calculation in heuristicCalculations"[\s\S]*t\('active'\)/);
  assert.match(summary, /t\('customizeLeveling'\)[\s\S]*OfxEditionAvailabilityMark/);
  const { communityPlanCalculationMessages } = await import('../src/modules/supply-execution-profiles/community-plan-calculation-messages.ts');
  for (const title of ['constrainedPlan', 'unconstrainedPlan', 'capacityLeveling']) {
    assert.ok(page.includes(`{ title: '${title}', description:`));
  }
  assert.match(communityPlanCalculationMessages['pt-BR'].planCalculationSummary, /restrito e irrestrito/);
  assert.match(communityPlanCalculationMessages.en.planCalculationSummary, /constrained and unconstrained/);
});

test('Supply execution enum options translate labels and preserve backend values', async () => {
  const { createI18n } = await import('vue-i18n');
  const { supplyExecutionProfileMessages } = await import('../src/modules/supply-execution-profiles/supply-execution-profile-messages.ts');
  const { supplyExecutionEnumOptions } = await import('../src/modules/supply-execution-profiles/supply-execution-profile-enums.ts');
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: supplyExecutionProfileMessages });
  const codes = ['Heuristic', 'Client Orders over fixed Horizon', 'custom'];
  assert.deepEqual(supplyExecutionEnumOptions(codes, i18n.global.t), [
    { value: 'Heuristic', label: 'Heurística' },
    { value: 'Client Orders over fixed Horizon', label: 'Pedidos de clientes em horizonte fixo' },
    { value: 'custom', label: 'custom' },
  ]);
  i18n.global.locale.value = 'en';
  assert.deepEqual(supplyExecutionEnumOptions(codes, i18n.global.t).map((option) => option.label), codes);
});
