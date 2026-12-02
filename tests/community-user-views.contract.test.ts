import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const communityUserViewsPage = readFileSync(new URL('../src/modules/planning-books/UserViewsCommunityPage.vue', import.meta.url), 'utf8');
const communityNavigation = readFileSync(new URL('../src/app/navigation.config.ts', import.meta.url), 'utf8');
const communityNavigationPolicy = readFileSync(new URL('../packages/front-shell/src/edition-navigation-policy.ts', import.meta.url), 'utf8');

test('Community preserves the canonical user-centric User Views flow', () => {
  assert.match(communityNavigation, /'admin-user-views': \(\) => import\('\@\/modules\/planning-books\/UserViewsCommunityPage\.vue'\)/);
  assert.doesNotMatch(communityNavigationPolicy, /'admin-user-views'/);
  assert.match(communityUserViewsPage, /const PLANNING_BOOK_VIEW_TYPES = \['Demand Planning Book', 'Supply Planning Book'\]/);
  assert.match(communityUserViewsPage, /getConfiguredViewUsers\(/);
  assert.match(communityUserViewsPage, /getConfiguredViewsForUser\(/);
  assert.match(communityUserViewsPage, /getUnitOfMeasureIds\(/);
  assert.match(communityUserViewsPage, /createConfiguredView\(/);
  assert.match(communityUserViewsPage, /saveConfiguredView\(/);
  assert.match(communityUserViewsPage, /deleteConfiguredView\(/);
  for (const key of ['new', 'copy', 'save', 'remove', 'user', 'view', 'summary']) {
    assert.ok(communityUserViewsPage.includes(`t('${key}')`));
  }
  assert.match(communityUserViewsPage, /v-if="draft"\s+:title="t\('summary'\)"/);
  assert.match(communityUserViewsPage, /workspace-grid/);
  assert.match(communityUserViewsPage, /metric\.detail/);
  assert.ok(communityUserViewsPage.includes("t('allDfus')"));
  assert.match(communityUserViewsPage, /OfxButton variant="secondary"/);
  assert.match(communityUserViewsPage, /OfxButton variant="danger"/);
});

test('Community User Views keeps private controls in place and visibly gated', () => {
  for (const enterpriseOnlyCapability of [
    'fetchProductCharacteristics',
    'fetchLocationCharacteristics',
    'fetchProductLocationCharacteristics',
    'fetchDemandPlanWorkflows',
    'fetchDemandPlanWorkflowStages',
    'materialLocationCharacteristicDetailList',
    'demandPlanWorkflowId',
    'demandPlanWorkflowStageId',
  ]) {
    assert.equal(communityUserViewsPage.includes(enterpriseOnlyCapability), false, `${enterpriseOnlyCapability} must remain Enterprise-only.`);
  }
  assert.match(communityUserViewsPage, /OfxEditionAvailabilityMark/);
  for (const key of ['materialFilters', 'locationFilters', 'dfuFilters', 'materialFiltersHelp', 'dfuPro']) {
    assert.ok(communityUserViewsPage.includes(`t('${key}')`));
  }
  assert.doesNotMatch(communityUserViewsPage, /class="locked-control"/);
  assert.match(communityUserViewsPage, /label: t\('none'\), value: ''/);
  assert.match(communityUserViewsPage, /userViewValueLabel\('Demand Adjustment', locale\.value\), value: 'Demand Adjustment'/);
  for (const key of ['workflow', 'workflowStage', 'directInput', 'frozen', 'materialLevel', 'locationLevel']) {
    assert.match(communityUserViewsPage, new RegExp(`:label="t\\('${key}'\\)"[\\s\\S]*?locked-label="Pro / Enterprise"`));
  }
  assert.doesNotMatch(communityUserViewsPage, /v-model="draft\.allowInputFrozenHorizon"/);
});

test('Community User Views provides persisted material and location ID filters', () => {
  assert.match(communityUserViewsPage, /loadCommunityMaterials\(\)/);
  assert.match(communityUserViewsPage, /loadCommunityLocations\(\)/);
  assert.match(communityUserViewsPage, /v-model="draft\.materialIdFilterList"/);
  assert.match(communityUserViewsPage, /v-model="draft\.locationIdFilterList"/);
  for (const key of ['materialIds', 'locationIds', 'figures']) {
    assert.ok(communityUserViewsPage.includes(`t('${key}')`));
  }
  assert.match(communityUserViewsPage, /COMMUNITY_DEMAND_KEY_FIGURES/);
  assert.match(communityUserViewsPage, /getMaterialCharacteristics\(\)/);
  assert.match(communityUserViewsPage, /getLocationCharacteristics\(\)/);
  assert.doesNotMatch(communityUserViewsPage, /MATERIAL_STATUS/);
  assert.doesNotMatch(communityUserViewsPage, /LOCATION_TYPE/);
  assert.match(communityUserViewsPage, /setCharacteristicFilterValues\('material'/);
  assert.match(communityUserViewsPage, /setCharacteristicFilterValues\('location'/);
  assert.doesNotMatch(communityUserViewsPage, /An empty selection includes every active/);
});

test('Community User Views defaults auto-submit to false and gates key-figure configuration', () => {
  assert.match(communityUserViewsPage, /autoSubmitChanges: view\.autoSubmitChanges \?\? false/);
  assert.match(communityUserViewsPage, /:title="t\('figures'\)"[\s\S]*?OfxEditionAvailabilityMark edition-label="Pro \/ Enterprise"/);
  assert.match(communityUserViewsPage, /:label="t\('visibleFigures'\)"[\s\S]*?disabled/);
  assert.ok(communityUserViewsPage.includes("t('positionNumber'"));
  assert.ok(communityUserViewsPage.includes("t('baselineReadOnly')"));
});
