import { legacyFrontFile } from './helpers/legacy-front-root.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildCommunityConfiguredViewPayload } from '../src/modules/planning-books/configured-views.contract.ts';
import { buildCommunityPlanningBookRichRows } from '../src/modules/planning-books/community-planning-book-grid-rich.utils.ts';
import { resolvePlanningBookPeriod } from '../src/modules/demand-planning/planning-book.utils.ts';
import type { PlanningBook } from '../src/modules/demand-planning/planning-book.types.ts';
import { SUPPLY_PLANNING_BOOK_DETAIL_ENDPOINTS } from '../src/modules/supply-planning/supply-planning-book.types.ts';
import {
  isSupplyPlanningBookDetailQuantityEditable,
  supportsSupplyPlanningBookDetails,
} from '../src/modules/supply-planning/supply-planning-book.utils.ts';

test('Planning Book resolves a summarized visual field to the canonical timestamp period', () => {
  const planningBook: PlanningBook = {
    viewName: 'Demand View',
    viewType: 'Demand Planning Book',
    autoSubmitChanges: true,
    keyFigures: ['Demand Adjustment'],
    bucketSize: 'MENSAL',
    uom: 'EA',
    periodList: ['2026-08-31T23:59:59.000Z'],
    columnDefs: [{ field: '2026-08-31', name: '2026-08-31', dataColumn: true }],
    groups: [],
  };

  assert.equal(resolvePlanningBookPeriod(planningBook, '2026-08-31'), '2026-08-31T23:59:59.000Z');
});

test('Demand Planning Book consumes the canonical legacy AG Grid with Community operational handlers', () => {
  const communityPage = readFileSync(new URL('../src/modules/demand-planning/DemandPlanningBookCommunityPage.vue', import.meta.url), 'utf8');
  const canonicalGrid = readFileSync(new URL('../packages/front-planning-book/src/components/LegacyPlanningBookGrid.vue', import.meta.url), 'utf8');

  assert.match(communityPage, /LegacyPlanningBookGrid/);
  assert.doesNotMatch(communityPage, /PlanningBookVirtualGrid|buildCommunityPlanningBookRichRows/);
  assert.match(communityPage, /loadPlanningBook\(/);
  assert.match(communityPage, /savePlanningBookCells\(/);
  assert.match(communityPage, /autoSubmitChanges/);
  assert.match(communityPage, /pendingCells/);
  assert.match(communityPage, /descriptorValues/);
  assert.match(communityPage, /queueCellUpdate/);
  assert.match(communityPage, /exportOpenedPlanningBook/);
  assert.match(communityPage, /openedPlanningBookSelection/);
  assert.match(communityPage, /exportXlsx/);
  assert.match(communityPage, /logTitle/);
  assert.match(communityPage, /reload/);
  assert.match(communityPage, /saveBatch/);
  assert.match(canonicalGrid, /AgGridVue/);
  assert.match(canonicalGrid, /PlanningBookTreeCellRenderer/);
  assert.match(canonicalGrid, /aggregatePlanningBookSubtotalField/);
  assert.match(canonicalGrid, /filter-changed/);
  assert.match(canonicalGrid, /sort-changed/);
  assert.doesNotMatch(canonicalGrid, /api\/secured|referencePlan|xlsx|upload|changeLog/i);
});

test('Planning Book tree-cell renderers are owned by the Community package and consumed by the Enterprise extension', () => {
  const packageIndex = readFileSync(new URL('../packages/front-planning-book/src/index.ts', import.meta.url), 'utf8');
  const packageRenderer = readFileSync(new URL('../packages/front-planning-book/src/components/PlanningBookTreeCellRenderer.vue', import.meta.url), 'utf8');
  const productionPackageRenderer = readFileSync(new URL('../packages/front-planning-book/src/components/ProductionPlanningTreeCellRenderer.vue', import.meta.url), 'utf8');
  const enterpriseAdapter = readFileSync(new URL('../../opsfactor-enterprise-front/src/components/ofx/planning/PlanningBookTreeCellRenderer.vue', import.meta.url), 'utf8');
  const enterpriseProductionAdapter = readFileSync(new URL('../../opsfactor-enterprise-front/src/components/ofx/planning/ProductionPlanningTreeCellRenderer.vue', import.meta.url), 'utf8');

  assert.match(packageIndex, /PlanningBookTreeCellRenderer/);
  assert.match(packageRenderer, /Neutral AG Grid renderer/);
  assert.match(packageRenderer, /params\.data/);
  assert.match(productionPackageRenderer, /Neutral AG Grid renderer/);
  assert.match(productionPackageRenderer, /toggleRow/);
  assert.match(enterpriseAdapter, /PlanningBookTreeCellRenderer as default.*@opsfactor\/front-planning-book/s);
  assert.match(enterpriseProductionAdapter, /ProductionPlanningTreeCellRenderer as default.*@opsfactor\/front-planning-book/s);
});

test('Production Planning grid is owned by the Community package while Enterprise injects its user theme policy', () => {
  const packageIndex = readFileSync(new URL('../packages/front-planning-book/src/index.ts', import.meta.url), 'utf8');
  const packageGrid = readFileSync(new URL('../packages/front-planning-book/src/components/ProductionPlanningBookGrid.vue', import.meta.url), 'utf8');
  const enterpriseAdapter = readFileSync(new URL('../../opsfactor-enterprise-front/src/components/ofx/planning/OfxProductionPlanningGrid.vue', import.meta.url), 'utf8');

  assert.match(packageIndex, /ProductionPlanningBookGrid/);
  assert.match(packageGrid, /Minimal workbook contract/);
  assert.match(packageGrid, /ProductionPlanningTreeCellRenderer/);
  assert.doesNotMatch(packageGrid, /@\/modules|useThemeStore|api\/secured/);
  assert.match(enterpriseAdapter, /ProductionPlanningBookGrid.*@opsfactor\/front-planning-book/);
  assert.match(enterpriseAdapter, /:theme-mode="themeStore\.mode"/);
});

test('Planning Book DTO contracts and normalization are owned by the Community package', () => {
  const packageTypes = readFileSync(new URL('../packages/front-planning-book/src/planning-book.dto.ts', import.meta.url), 'utf8');
  const packageNormalization = readFileSync(new URL('../packages/front-planning-book/src/planning-book.normalization.ts', import.meta.url), 'utf8');
  const communityTypes = readFileSync(new URL('../src/features/planning-book/planning-book.types.ts', import.meta.url), 'utf8');
  const communityNormalization = readFileSync(new URL('../src/features/planning-book/planning-book.utils.ts', import.meta.url), 'utf8');
  const enterpriseTypes = readFileSync(new URL('../../opsfactor-enterprise-front/src/features/planning-book/planning-book.types.ts', import.meta.url), 'utf8');
  const enterpriseNormalization = readFileSync(new URL('../../opsfactor-enterprise-front/src/features/planning-book/planning-book.utils.ts', import.meta.url), 'utf8');

  assert.match(packageTypes, /Edition-neutral DTO contracts/);
  assert.match(packageNormalization, /normalizePlanningBook/);
  assert.match(packageNormalization, /aggregatePlanningBookSubtotalField/);
  assert.doesNotMatch(packageNormalization, /api\/secured|requestJson|useThemeStore/);
  for (const adapter of [communityTypes, communityNormalization, enterpriseTypes, enterpriseNormalization]) {
    assert.match(adapter, /@opsfactor\/front-planning-book/);
    assert.doesNotMatch(adapter, /function normalizePlanningBook|type PlanningBookDto/);
  }
});

test('Legacy Planning Book AG Grid is supplied once by Community and Enterprise injects its theme policy', () => {
  const packageIndex = readFileSync(new URL('../packages/front-planning-book/src/index.ts', import.meta.url), 'utf8');
  const packageGrid = readFileSync(new URL('../packages/front-planning-book/src/components/LegacyPlanningBookGrid.vue', import.meta.url), 'utf8');
  const enterpriseAdapter = readFileSync(new URL('../../opsfactor-enterprise-front/src/components/ofx/planning/OfxPlanningBookGrid.vue', import.meta.url), 'utf8');

  assert.match(packageIndex, /LegacyPlanningBookGrid/);
  assert.match(packageGrid, /PlanningBookTreeCellRenderer/);
  assert.match(packageGrid, /aggregatePlanningBookSubtotalField/);
  assert.match(packageGrid, /request-details/);
  assert.doesNotMatch(packageGrid, /@\/|useThemeStore|api\/secured/);
  assert.match(enterpriseAdapter, /LegacyPlanningBookGrid.*@opsfactor\/front-planning-book/);
  assert.match(enterpriseAdapter, /:theme-mode="themeStore\.mode"/);
});

test('Planning Book detail dialog is supplied by Community while Enterprise injects its user theme policy', () => {
  const packageDialog = readFileSync(new URL('../packages/front-planning-book/src/components/PlanningBookDetailsDialog.vue', import.meta.url), 'utf8');
  const enterpriseAdapter = readFileSync(new URL('../../opsfactor-enterprise-front/src/components/ofx/planning/OfxPlanningBookDetailsDialog.vue', import.meta.url), 'utf8');

  assert.match(packageDialog, /Plan identity and update/);
  assert.match(packageDialog, /AgGridVue/);
  assert.doesNotMatch(packageDialog, /api\/secured|requestJson|updateSupplyPlanningBook/i);
  assert.match(enterpriseAdapter, /PlanningBookDetailsDialog.*@opsfactor\/front-planning-book/);
  assert.match(enterpriseAdapter, /:theme-mode="themeStore\.mode"/);
  assert.match(enterpriseAdapter, /@submit="emit\('submit', \$event\)"/);
});

test('Demand Planning Book preserves the legacy context and collaboration hierarchy while gating Enterprise workflow', () => {
  const communityPage = readFileSync(new URL('../src/modules/demand-planning/DemandPlanningBookCommunityPage.vue', import.meta.url), 'utf8');

  assert.match(communityPage, /DashboardPageLayout/);
  assert.match(communityPage, /planContext/);
  assert.match(communityPage, /collaboration/);
  assert.match(communityPage, /OfxLoadingState/);
  assert.match(communityPage, /OfxEmptyState/);
  assert.match(communityPage, /OfxSelectField/);
  assert.match(communityPage, /OfxToggleField/);
  assert.match(communityPage, /referencePlan/);
  assert.match(communityPage, /required-edition="Pro \/ Enterprise"/);
  assert.match(communityPage, /excelCollaboration/);
  assert.doesNotMatch(communityPage, /<em>Enterprise<\/em>/);
  assert.match(communityPage, /disabled>/);
  assert.match(communityPage, /exportXlsx/);
  assert.match(communityPage, /workspace/);
  assert.match(communityPage, /reopenSelection/);
  assert.match(communityPage, /function leavePlanningBook/);
  assert.match(communityPage, /v-if="!planningBook"/);
  assert.doesNotMatch(communityPage, /referencePlanId|xlsx\/import|change log|\/data\//i);
});

test('Community rich grid preserves real zero, unavailable state and a local key-figure tree', () => {
  const rows = buildCommunityPlanningBookRichRows([
    {
      rowKey: 'LOC::MAT::Direct Demand', keyFigure: 'Direct Demand',
      locationDescriptionCols: { locationId: 'LOC' }, materialDescriptionCols: { materialId: 'MAT' },
      values: { '2026-08-31': 0 }, unavailableReasons: {}, additionalClasses: {},
    },
    {
      rowKey: 'LOC::MAT::Demand Adjustment', keyFigure: 'Demand Adjustment',
      locationDescriptionCols: { locationId: 'LOC' }, materialDescriptionCols: { materialId: 'MAT' },
      values: { '2026-08-31': null }, unavailableReasons: { '2026-08-31': 'Not applicable' },
      additionalClasses: { '2026-08-31': ['crosshatch'] },
    },
  ]);

  assert.equal(rows[0]?.values['2026-08-31'], 0);
  assert.equal(rows[0]?.hierarchyDepth, 0);
  assert.equal(rows[0]?.hierarchyExpandable, true);
  assert.equal(rows[1]?.hierarchyDepth, 1);
  assert.equal(rows[1]?.hierarchyParentRowKey, 'LOC::MAT::Direct Demand');
  assert.equal(rows[1]?.unavailableReasons['2026-08-31'], 'Not applicable');
  assert.deepEqual(rows[1]?.additionalClasses['2026-08-31'], ['crosshatch']);
});

test('Demand Planning Book XLSX export uses only the opened view selection and authenticated binary endpoint', () => {
  const service = readFileSync(new URL('../src/modules/demand-planning/planning-book.service.ts', import.meta.url), 'utf8');
  const communityPage = readFileSync(new URL('../src/modules/demand-planning/DemandPlanningBookCommunityPage.vue', import.meta.url), 'utf8');

  assert.match(service, /requestBlob\('\/api\/secured\/planning\/demand\/planningbook\/xlsx'/);
  assert.match(service, /method: 'POST'/);
  assert.match(service, /JSON\.stringify\(selection\)/);
  for (const forbiddenFragment of ['/data/', 'reference', 'autofit', 'change log', 'upload']) {
    assert.equal(service.toLowerCase().includes(forbiddenFragment), false, `Export transport must not use ${forbiddenFragment}`);
  }
  assert.match(communityPage, /downloadPlanningBookSpreadsheet/);
  assert.match(communityPage, /URL\.revokeObjectURL/);
  assert.match(communityPage, /openedPlanningBookSelection\.value/);
});

test('Configured Views payload fixes every Community-only setting', () => {
  const payload = buildCommunityConfiguredViewPayload({
    userId: 'planner',
    viewName: 'Demand View',
    viewType: 'Demand Planning Book',
    unitOfMeasure: 'EA',
    keyFigureList: [{ keyFigure: 'Direct Demand', allowChanges: true }],
    materialIdFilterList: ['PAPER-01'],
    locationIdFilterList: ['MILL-01'],
    materialCharacteristicDetailList: [{
      characteristicId: 'MATERIAL_STATUS', characteristicDescription: undefined,
      aggregationType: 'Do Not Show Characteristic', columnPosition: null, filteredValues: ['Regular'],
    }],
    locationCharacteristicDetailList: [{
      characteristicId: 'COUNTRY', characteristicDescription: undefined,
      aggregationType: 'Do Not Show Characteristic', columnPosition: null, filteredValues: ['BR'],
    }],
    allowInputFrozenHorizon: true,
  });

  assert.deepEqual(payload, {
    userId: 'planner',
    viewName: 'Demand View',
    viewType: 'Demand Planning Book',
    unitOfMeasure: 'EA',
    keyFigureList: [
      { keyFigure: 'Direct Demand', allowChanges: true, position: 1 },
      { keyFigure: 'Baseline', allowChanges: false, position: 2 },
      { keyFigure: 'Demand Adjustment', allowChanges: true, position: 3 },
    ],
    materialIdFilterList: ['PAPER-01'],
    locationIdFilterList: ['MILL-01'],
    materialCharacteristicDetailList: [{
      characteristicId: 'MATERIAL_STATUS', characteristicDescription: undefined,
      aggregationType: null, columnPosition: null, filteredValues: ['Regular'],
    }],
    locationCharacteristicDetailList: [{
      characteristicId: 'COUNTRY', characteristicDescription: undefined,
      aggregationType: null, columnPosition: null, filteredValues: ['BR'],
    }],
    autoSubmitChanges: false,
    allowInputFrozenHorizon: false,
    showMaterialLevel: true,
    showLocationLevel: true,
    directDemandUpdateKeyFigure: 'Demand Adjustment',
    materialLocationCharacteristicDetailList: [],
    demandPlanWorkflowId: null,
    demandPlanWorkflowStageId: null,
  });
});

test('Supply Planning Book uses canonical on-demand detail endpoints only', () => {
  assert.deepEqual(SUPPLY_PLANNING_BOOK_DETAIL_ENDPOINTS, {
    read: '/api/secured/planning/supply/planningbook/detail',
    update: '/api/secured/planning/supply/planningbook/detail/update',
  });
});

test('Supply Planning Book restricts detail editing to planned Working Plan quantities', () => {
  assert.equal(supportsSupplyPlanningBookDetails('Planned Production-Working Plan'), true);
  assert.equal(supportsSupplyPlanningBookDetails('Planned Inbound-Working Plan'), true);
  assert.equal(supportsSupplyPlanningBookDetails('Indirect Demand-Constrained Plan'), true);
  assert.equal(supportsSupplyPlanningBookDetails('Stock-Working Plan'), false);
  assert.equal(isSupplyPlanningBookDetailQuantityEditable('Planned Production-Working Plan', { 'Production Version Id': 'PV-01' }), true);
  assert.equal(isSupplyPlanningBookDetailQuantityEditable('Planned Production-Working Plan', { 'Production Version Id': 'No Prod Version' }), false);
  assert.equal(isSupplyPlanningBookDetailQuantityEditable('Planned Inbound-Working Plan', { 'Origin Location Id': 'DC' }), true);
  assert.equal(isSupplyPlanningBookDetailQuantityEditable('Indirect Demand-Working Plan', { Quantity: 12 }), false);
  assert.equal(isSupplyPlanningBookDetailQuantityEditable('Planned Production-Constrained Plan', { 'Production Version Id': 'PV-01' }), false);
});

test('Supply Planning Book uses the canonical AG Grid while preserving Community detail and edit gates', () => {
  const communityPage = readFileSync(new URL('../src/modules/supply-planning/SupplyPlanningBookCommunityPage.vue', import.meta.url), 'utf8');

  assert.match(communityPage, /LegacyPlanningBookGrid/);
  assert.doesNotMatch(communityPage, /PlanningBookVirtualGrid|buildCommunityPlanningBookRichRows/);
  assert.match(communityPage, /getSupplyPlanningBookCatalog/);
  assert.match(communityPage, /saveSupplyPlanningBookCell\(/);
  assert.match(communityPage, /savePendingCells/);
  assert.match(communityPage, /saveBatch/);
  assert.match(communityPage, /saveSupplyPlanningBookCellDetails\(/);
  assert.match(communityPage, /openCellDetails\(/);
  assert.match(communityPage, /COMMUNITY_EDITABLE_KEY_FIGURES/);
  assert.match(communityPage, /DashboardPageLayout/);
  assert.match(communityPage, /selection/);
  assert.match(communityPage, /userView/);
  assert.match(communityPage, /supplyWorkspace/);
  assert.match(communityPage, /reopen/);
  assert.match(communityPage, /function leavePlanningBook/);
  assert.match(communityPage, /v-if="!planningBook"/);
  assert.match(communityPage, /isCommunityCellEditable/);
  assert.match(communityPage, /descriptorValues/);
  assert.match(communityPage, /:is-cell-editable="isCommunityCellEditable"/);
  assert.match(communityPage, /uom: planningBook\.value\.uom/);
  assert.match(communityPage, /setImmersiveWorkspace\(opened\)/);
  assert.doesNotMatch(communityPage, /read-only in Community|<span>•<\/span> Community/);
  assert.doesNotMatch(communityPage, /referencePlanId|xlsx\/import|change log|\/data\//i);
});

test('Demand Planning Book renders the plan UOM in its descriptor column', () => {
  const communityPage = readFileSync(new URL('../src/modules/demand-planning/DemandPlanningBookCommunityPage.vue', import.meta.url), 'utf8');
  const canonicalNormalization = readFileSync(new URL('../packages/front-planning-book/src/planning-book.normalization.ts', import.meta.url), 'utf8');

  assert.match(communityPage, /LegacyPlanningBookGrid/);
  assert.match(canonicalNormalization, /uom: dto\.uom/);
});

test('Production Planning Book preserves the legacy production workbook selection hierarchy', () => {
  const communityPage = readFileSync(new URL('../src/modules/production-planning/ProductionPlanningBookCommunityPage.vue', import.meta.url), 'utf8');

  assert.match(communityPage, /DashboardPageLayout/);
  assert.match(communityPage, /production[\s\S]*?title/);
  assert.match(communityPage, /selection/);
  assert.match(communityPage, /PlanningBookVirtualGrid/);
  assert.match(communityPage, /savePlannedQuantity/);
  assert.match(communityPage, /productionWorkspace/);
  assert.match(communityPage, /reopen/);
  assert.match(communityPage, /function leavePlanningBook/);
  assert.match(communityPage, /v-if="!planningBook"/);
});

test('User Views keeps characteristic controls readable without squeezing Position', () => {
  const userViewsPage = readFileSync(
    new URL('../src/modules/planning-books/UserViewsCommunityPage.vue', import.meta.url),
    'utf8',
  );

  assert.doesNotMatch(userViewsPage, /label="Characteristic presentation"/);
  assert.ok(userViewsPage.includes(":label=\"t('presentation')\""));
  assert.match(
    userViewsPage,
    /grid-template-columns: minmax\(15rem,\.9fr\) minmax\(22rem,1\.4fr\) minmax\(15rem,\.75fr\)/,
  );
});

test('Planning Book translates standard key figures and filters both languages without changing custom data', async () => {
  const { localizePlanningBookKeyFigure, matchesPlanningBookKeyFigureFilter } = await import('../packages/front-planning-book/src/planning-book-key-figure-labels.ts');
  assert.equal(localizePlanningBookKeyFigure('Stock-Working Plan', 'pt-BR'), 'Estoque livre projetado-Plano de trabalho');
  assert.equal(localizePlanningBookKeyFigure('Customer-defined KPI', 'pt-BR'), 'Customer-defined KPI');
  assert.equal(localizePlanningBookKeyFigure('Stock-Working Plan', 'en'), 'Free Projected Stock-Working Plan');
  assert.equal(localizePlanningBookKeyFigure('Projected Physical Stock-Working Plan', 'pt-BR'), 'Estoque físico projetado-Plano de trabalho');
  assert.equal(localizePlanningBookKeyFigure('Committed Stock Outbound', 'pt-BR'), 'Saída de estoque empenhado');
  assert.equal(localizePlanningBookKeyFigure('In Transit Inbound', 'pt-BR'), 'Remessas em trânsito a receber');
  assert.equal(localizePlanningBookKeyFigure('In Transit Inbound', 'en'), 'Shipments in Transit to Receive');
  assert.equal(localizePlanningBookKeyFigure('Shipments in Picking to Receive', 'pt-BR'),
    'Remessas em separação a receber');
  assert.equal(matchesPlanningBookKeyFigureFilter('In Transit Inbound', 'Entrada em trânsito', 'equals'), true);
  assert.equal(localizePlanningBookKeyFigure('Stock-Custom', 'en'), 'Stock-Custom');
  assert.equal(matchesPlanningBookKeyFigureFilter('stock-working plan', 'estoque', 'contains'), true);
  assert.equal(matchesPlanningBookKeyFigureFilter('stock-working plan', 'working', 'contains'), true);
  assert.equal(matchesPlanningBookKeyFigureFilter('stock-working plan', 'estoque', 'notContains'), false);
  assert.equal(matchesPlanningBookKeyFigureFilter('customer-defined kpi', 'customer', 'startsWith'), true);
  const referenceStock = 'Stock-Working Plan (Reference Plan)';
  const translatedReferenceStock = 'Estoque livre projetado-Plano de trabalho (Plano de referência)';
  assert.equal(localizePlanningBookKeyFigure(referenceStock, 'pt-BR'), translatedReferenceStock);
  assert.equal(localizePlanningBookKeyFigure('Projected Physical Stock-Working Plan (Reference Plan)', 'pt-BR'),
    'Estoque físico projetado-Plano de trabalho (Plano de referência)');
  assert.equal(localizePlanningBookKeyFigure('Stock-Custom (Reference Plan)', 'pt-BR'), 'Stock-Custom (Reference Plan)');
  assert.equal(matchesPlanningBookKeyFigureFilter(referenceStock.toLowerCase(), translatedReferenceStock, 'equals'), true);
  assert.equal(matchesPlanningBookKeyFigureFilter(referenceStock, 'Free Projected Stock-Working Plan (Reference Plan)', 'equals'), true);
  assert.equal(matchesPlanningBookKeyFigureFilter(referenceStock, referenceStock, 'equals'), true);
  assert.equal(matchesPlanningBookKeyFigureFilter(referenceStock, 'Plano de referência)', 'endsWith'), true);
  const sharedLabels = readFileSync(new URL('../packages/front-planning-book/src/planning-book-key-figure-labels.ts', import.meta.url), 'utf8');
  const legacyLabels = readFileSync(legacyFrontFile('src/components/ofx/planning/planning-book-key-figure-labels.ts'), 'utf8');
  assert.equal(legacyLabels.replaceAll('\r\n', '\n'), sharedLabels.replaceAll('\r\n', '\n'));
});
