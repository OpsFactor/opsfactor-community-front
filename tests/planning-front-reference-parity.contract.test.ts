import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import {
  planningFrontVueComponentInventory,
  type PlanningFrontComponentInventoryEntry,
} from './fixtures/planning-front-vue-component-inventory.ts';

const environmentPath = resolve(process.env.CODEX_HOME || resolve(homedir(), '.codex'), 'environment.json');
const environmentRoots = existsSync(environmentPath) ? JSON.parse(readFileSync(environmentPath, 'utf8')).roots : undefined;
const legacyFrontRoot = resolve(process.env.OPSFACTOR_LEGACY_FRONT
  ?? resolve(environmentRoots?.frontendRoot || environmentRoots?.sourceRoot || resolve(homedir(), 'IdeaProjects'), 'planning-front'));
const referenceNavigationPath = resolve(legacyFrontRoot, 'src/app/navigation.config.ts');
const sharedNavigationPath = new URL('../packages/front-shell/src/legacy-navigation.ts', import.meta.url);
const enterpriseFrontRoot = process.env.OPSFACTOR_TEST_ENTERPRISE_FRONT_ROOT
  ? pathToFileURL(resolve(process.env.OPSFACTOR_TEST_ENTERPRISE_FRONT_ROOT) + '/').href
  : new URL('../../opsfactor-enterprise-front/', import.meta.url);
const enterpriseNavigationPath = new URL('src/app/navigation.config.ts', enterpriseFrontRoot);
const enterpriseSourceRoot = new URL('src/', enterpriseFrontRoot);
const communityFrontRoot = new URL('../', import.meta.url);
const communityNavigationPath = new URL('../src/app/navigation.config.ts', import.meta.url);
const policyPath = new URL('../packages/front-shell/src/edition-navigation-policy.ts', import.meta.url);
const communityDataTaxonomyPath = new URL('../src/modules/data/planning-front-data-taxonomy.ts', import.meta.url);
const referenceDataPagePath = resolve(legacyFrontRoot, 'src/modules/data/pages/DataDownloadUploadPage.vue');

interface NavigationPage {
  key: string;
  label: string;
  path: string;
  legacyPath: string | null;
  status: string;
  componentKey: string | null;
}

function readNavigationPageDefinitions(source: string, componentField: 'component' | 'componentKey') {
  const matches = [...source.matchAll(/^ {12}key: '([^']+)',$/gm)];

  return matches.map<NavigationPage>((match, index) => {
    const block = source.slice(match.index, matches[index + 1]?.index);
    const field = (name: string) => new RegExp(`^ {12}${name}: '([^']+)',$`, 'm').exec(block)?.[1] ?? null;

    return {
      key: match[1],
      label: field('label') ?? '',
      path: field('path') ?? '',
      legacyPath: field('legacyPath'),
      status: field('status') ?? '',
      componentKey: componentField === 'componentKey' ? field('componentKey') : /component:\s*\(\)\s*=>/.test(block) ? match[1] : null,
    };
  });
}

function readHostComponentKeys(source: string) {
  return new Set([
    ...source.matchAll(/^\s*'([^']+)'\s*:/gm),
  ].map((match) => match[1]));
}

function readReferenceComponentPaths(source: string) {
  const componentPaths = new Map<string, string>();
  const matches = [...source.matchAll(/^ {12}key: '([^']+)',$/gm)];

  for (const [index, match] of matches.entries()) {
    const block = source.slice(match.index, matches[index + 1]?.index);
    const componentPath = /component: \(\) => import\('([^']+)'\)/.exec(block)?.[1];
    if (componentPath) componentPaths.set(match[1], componentPath);
  }

  return componentPaths;
}

function readEnterpriseComponentPaths(source: string) {
  return new Map([
    ...source.matchAll(/^  '([^']+)': \(\) => import\('([^']+)'\),$/gm),
  ].map((match) => [match[1], match[2]]));
}

function stripImports(source: string) {
  return source.replace(/^import(?:.|\r?\n)*?;\r?\n/gm, '').replace(/\r\n/g, '\n');
}

const currentPlanningFrontComponentDispositions: readonly PlanningFrontComponentInventoryEntry[] = [
  {
    referencePath: 'modules/supply-network/pages/TransportNetworkPage.vue',
    disposition: 'edition-host',
    destinations: [
      { workspace: 'community', path: 'src/modules/supply-network/pages/TransportNetworkPage.vue' },
      { workspace: 'enterprise', path: 'src/modules/supply-network/pages/TransportNetworkPage.vue' },
    ],
    rationale: 'Lane, route and step editors use the registers supported in each edition.',
  },
  {
    referencePath: 'components/InterfaceLanguageSelector.vue',
    disposition: 'edition-host',
    destinations: [
      { workspace: 'community', path: 'src/components/InterfaceLanguageSelector.vue' },
      { workspace: 'enterprise', path: 'src/components/InterfaceLanguageSelector.vue' },
    ],
    rationale: 'Each edition exposes the same per-user language preference through its own host.',
  },
  ...[
    'components/ofx/data-operations/OfxDataOperationStatus.vue',
    'features/processed-reports/OfxReportProcessStatus.vue',
    'modules/data/components/ExtractedFileShareDialog.vue',
    'modules/data/pages/ExtractedFilesPage.vue',
    'modules/distribution/components/FreightCostMap.vue',
    'modules/supply-network/pages/AvailableToPromisePage.vue',
    'modules/visibility/pages/LocationMapPage.vue',
    'modules/admin/pages/McpConnectionPage.vue',
    'modules/admin/pages/McpConnectionSettings.vue',
    'modules/supply-network/pages/VatRegisters.vue',
  ].map((referencePath): PlanningFrontComponentInventoryEntry => ({
    referencePath,
    disposition: 'enterprise-host',
    destinations: [{ workspace: 'enterprise', path: `src/${referencePath}` }],
    rationale: 'The current Enterprise host retains this legacy operational component.',
  })),
  {
    referencePath: 'components/ofx/actions/OfxButton.vue',
    disposition: 'shared-package',
    destinations: [{ workspace: 'shared-package', path: 'packages/front-shell/src/OfxButton.vue' }],
    rationale: 'Semantic action buttons are shared through the Community-owned front shell for consistent behavior and appearance across editions.',
  },
  {
    referencePath: 'components/ofx/feedback/OfxInfoTooltip.vue',
    disposition: 'shared-package',
    destinations: [{ workspace: 'shared-package', path: 'packages/front-shell/src/OfxInfoTooltip.vue' }],
    rationale: 'The information tooltip is extracted to the Community-owned front shell used by both editions.',
  },
  {
    referencePath: 'components/ofx/navigation/OfxConfigurationShortcut.vue',
    disposition: 'enterprise-host',
    destinations: [{ workspace: 'enterprise', path: 'src/components/ofx/navigation/OfxConfigurationShortcut.vue' }],
    rationale: 'Dependent configuration shortcuts remain in the legacy and Enterprise hosts.',
  },
  ...[
    'OfxProcessedReportChooser.vue',
    'OfxReportExecutionActions.vue',
    'OfxReportResultFilters.vue',
  ].map((componentName): PlanningFrontComponentInventoryEntry => ({
    referencePath: `features/processed-reports/${componentName}`,
    disposition: 'enterprise-host',
    destinations: [{ workspace: 'enterprise', path: `src/features/processed-reports/${componentName}` }],
    rationale: 'Processed report controls remain in the legacy and Enterprise hosts.',
  })),
  {
    referencePath: 'modules/demand-planning/components/ForecastWorkflowFlowSummary.vue',
    disposition: 'approved-retirement',
    destinations: [],
    rationale: 'The standalone legacy workflow summary is not part of the current edition hosts.',
  },
  {
    referencePath: 'modules/processes/components/SupplyPlanImportFields.vue',
    disposition: 'shared-package',
    destinations: [{ workspace: 'shared-package', path: 'packages/front-processes/src/SupplyPlanImportFields.vue' }],
    rationale: 'Supply Plan file import uses shared fields in Community and Enterprise, with the freight workbook enabled in Enterprise.',
  },
  {
    referencePath: 'modules/visibility/components/ProductionSequencingPanel.vue',
    disposition: 'enterprise-host',
    destinations: [{ workspace: 'enterprise', path: 'src/modules/visibility/components/ProductionSequencingPanel.vue' }],
    rationale: 'Production sequencing remains an Enterprise host capability.',
  },
  {
    referencePath: 'modules/auth/pages/PasswordResetPage.vue',
    disposition: 'enterprise-host',
    destinations: [{ workspace: 'enterprise', path: 'src/modules/auth/pages/PasswordResetPage.vue' }],
    rationale: 'The password reset route remains available in the Enterprise authentication host; Community does not expose it.',
  },
  {
    referencePath: 'modules/admin/pages/GlobalLanguageSettings.vue',
    disposition: 'enterprise-host',
    destinations: [{ workspace: 'enterprise', path: 'src/modules/admin/pages/GlobalLanguageSettings.vue' }],
    rationale: 'Global language settings are available in the Legacy and Enterprise administration host.',
  },
  {
    referencePath: 'modules/admin/pages/SsoConfigurationPage.vue',
    disposition: 'enterprise-host',
    destinations: [{ workspace: 'enterprise', path: 'src/modules/admin/pages/SsoConfigurationPage.vue' }],
    rationale: 'SSO diagnostics remain an Enterprise and legacy administration capability.',
  },
];

test('Every Planning Front Vue component has one explicit migration disposition', () => {

  const referenceVueComponents = collectSourceFilePaths(resolve(legacyFrontRoot, 'src'))
    .filter((relativePath) => relativePath.endsWith('.vue'));
  const currentInventory = [...planningFrontVueComponentInventory, ...currentPlanningFrontComponentDispositions];
  const inventoryPaths = currentInventory
    .map((entry) => entry.referencePath)
    .sort();

  assert.equal(referenceVueComponents.length, 164, 'The audited Planning Front reference must contain exactly 164 Vue components.');
  assert.equal(currentInventory.length, 164, 'The migration inventory must classify all 164 reference components.');
  assert.equal(new Set(inventoryPaths).size, inventoryPaths.length, 'Every reference component must occur exactly once in the inventory.');
  assert.deepEqual(inventoryPaths, referenceVueComponents, 'The inventory must be updated whenever a reference Vue component is added, removed, or renamed.');

  const workspaceRoots = {
    community: communityFrontRoot,
    enterprise: enterpriseFrontRoot,
    'shared-package': communityFrontRoot,
  } as const;

  for (const entry of currentInventory) {
    assert.equal(entry.rationale.trim().length > 0, true, `Inventory entry ${entry.referencePath} needs a rationale.`);
    assert.equal(
      entry.disposition === 'approved-retirement' ? entry.destinations.length === 0 : entry.destinations.length > 0,
      true,
      `Inventory entry ${entry.referencePath} has an invalid destination policy.`,
    );

    for (const destination of entry.destinations) {
      const destinationPath = new URL(destination.path, workspaceRoots[destination.workspace]);
      assert.equal(
        existsSync(destinationPath),
        true,
        `Inventory destination ${destination.workspace}:${destination.path} for ${entry.referencePath} does not exist.`,
      );
    }
  }
});

test('Community Data preserves every Planning Front topic while separating Inventory and Sales as approved', () => {

  const referenceSource = readFileSync(referenceDataPagePath, 'utf8');
  const communitySource = readFileSync(communityDataTaxonomyPath, 'utf8');
  const referenceTaxonomy = /const themes: ThemeDefinition\[\] = \[([\s\S]*?)\r?\n\];\r?\n\r?\nconst selectedTheme/.exec(referenceSource)?.[1];
  const communityTaxonomy = /export const PLANNING_FRONT_DATA_THEMES: readonly DataCatalogTheme\[\] = \[([\s\S]*?)\r?\n\];/.exec(communitySource)?.[1];

  assert.ok(referenceTaxonomy, 'Planning Front Data taxonomy was not found.');
  assert.ok(communityTaxonomy, 'Community Data taxonomy was not found.');
  const referenceTopicIds = [...referenceTaxonomy.matchAll(/\{ id: '([^']+)', title:/g)].map((match) => match[1]).sort();
  const communityTopicIds = [...communityTaxonomy.matchAll(/\{ id: '([^']+)', title:/g)].map((match) => match[1]).sort();
  // Current catalogs have edition-specific capabilities; keep these explicit so new drift remains visible.
  const communityOnlyTopicIds = ['allocation-penalty-resource-routing', 'consolidated-loading-orders'];
  const referenceOnlyTopicIds = new Set(['fleet-allocation-plan', 'fleet-allocation-plan-items',
    'fleet-materials', 'loading-order-dropoffs', 'triggering-events', 'vehicle-allocation-plan']);
  const enterpriseOnlyTopicIds = new Set([
    'multiple-bill-of-materials',
    'multiple-bill-of-materials-components',
    'multiple-bill-of-materials-outputs',
    'multiple-production-routing',
    'multiple-production-routing-materials',
    'multiple-production-routing-operations',
    'production-plan-sequence',
    'production-plan-setups',
    'production-version-resource-setup-impact',
  ]);
  const communityUnifiedTopicIds = new Set(['maintenance-schedule']);
  const expectedCommunityTopicIds = referenceTopicIds
    .filter((topicId) => !enterpriseOnlyTopicIds.has(topicId) && !referenceOnlyTopicIds.has(topicId))
    .filter((topicId, index, topicIds) => !communityUnifiedTopicIds.has(topicId) || index === topicIds.indexOf(topicId))
    .concat(communityOnlyTopicIds)
    .sort();

  assert.deepEqual(communityTopicIds, expectedCommunityTopicIds);
  for (const publishedCommunityTopicId of [
    'distribution-plan',
    'production-plan-volume',
    'production-plan-occupation',
    'production-version',
  ]) {
    assert.equal(communityTopicIds.includes(publishedCommunityTopicId), true);
  }
  assert.match(communityTaxonomy, /id: 'inventory',\s+title: 'Inventory'/);
  assert.match(communityTaxonomy, /id: 'sales',\s+title: 'Sales'/);
  assert.doesNotMatch(communityTaxonomy, /id: 'sales-inventory'/);
  assert.doesNotMatch(communityTaxonomy, /title: 'Historical Sales'/);
});

/**
 * Lists authored Vue and TypeScript files relative to a source root.  This
 * deliberately ignores generated bundles: the contract protects the migration
 * source graph, where a parallel reconstruction would otherwise be hidden by
 * a successful production build.
 */
function collectSourceFilePaths(directory: string, relativeDirectory = ''): string[] {
  const sourceFilePaths: string[] = [];

  for (const entry of readdirSync(directory)) {
    const entryPath = resolve(directory, entry);
    const relativePath = `${relativeDirectory}${entry}`;

    if (statSync(entryPath).isDirectory()) {
      sourceFilePaths.push(...collectSourceFilePaths(entryPath, `${relativePath}/`));
      continue;
    }

    if (relativePath.endsWith('.ts') || relativePath.endsWith('.vue')) {
      sourceFilePaths.push(relativePath);
    }
  }

  return sourceFilePaths.sort();
}

test('Community-owned navigation preserves the planning-front structure with the corrected Transportation Lane terminology', () => {

  assert.equal(existsSync(referenceNavigationPath), true, `Missing planning-front reference at ${referenceNavigationPath}`);

  const referencePages = readNavigationPageDefinitions(readFileSync(referenceNavigationPath, 'utf8'), 'component');
  const sharedPages = readNavigationPageDefinitions(readFileSync(sharedNavigationPath, 'utf8'), 'componentKey');

  assert.equal(referencePages.length, 56);
  const expectedPages = referencePages;
  // These pages are injected by the Enterprise host and intentionally absent from the shared catalogue.
  const hostOnly = new Set(['supply-available-to-promise', 'data-extracted-files', 'supply-location-map']);
  // These published shared pages are newer than the current legacy reference.
  const sharedAdditions = new Set(['configuration-clustering-profiles', 'demand-analysis-profiles',
    'demand-external-series-coverage', 'demand-sharding-diagnostics']);
  assert.deepEqual(sharedPages.filter((page) => !sharedAdditions.has(page.key)),
    expectedPages.filter((page) => !hostOnly.has(page.key)));
  assert.deepEqual(sharedPages.filter((page) => sharedAdditions.has(page.key)).map((page) => page.key).sort(),
    [...sharedAdditions].sort());
  const enterpriseAdditions = readFileSync(new URL('src/app/enterprise-navigation-pages.ts', enterpriseFrontRoot), 'utf8');
  for (const key of hostOnly) assert.match(enterpriseAdditions, new RegExp(`key: '${key}'`));
});

test('Enterprise supplies every planning-front page loader while Community omits only explicitly Enterprise pages', () => {

  const referencePages = readNavigationPageDefinitions(readFileSync(referenceNavigationPath, 'utf8'), 'component');
  const referenceKeys = new Set(referencePages.map((page) => page.key));
  const enterpriseKeys = readHostComponentKeys(readFileSync(enterpriseNavigationPath, 'utf8'));
  const communityKeys = readHostComponentKeys(readFileSync(communityNavigationPath, 'utf8'));
  const enterprisePolicy = readFileSync(policyPath, 'utf8');
  const blockedKeys = new Set([
    ...enterprisePolicy.matchAll(/^\s*'([^']+)',$/gm),
  ].map((match) => match[1]));

  const enterpriseAdditions = new Set(['scheduled-activities', 'visibility-custom-reports', 'configuration-clustering-profiles', 'demand-analysis-profiles',
    'demand-external-series-coverage', 'demand-sharding-diagnostics']);
  assert.deepEqual([...enterpriseKeys].sort(), [...new Set([...referenceKeys, ...enterpriseAdditions])].sort());
  assert.equal([...communityKeys].every((key) => referenceKeys.has(key) || enterpriseAdditions.has(key)), true);

  for (const key of blockedKeys) {
    assert.equal(communityKeys.has(key), false, `Community must not supply the Enterprise page loader ${key}`);
  }

  assert.equal(communityKeys.has('data-api-documentation'), false, 'Community must not expose Swagger navigation.');
  assert.equal(enterpriseKeys.has('data-api-documentation'), true, 'Enterprise must retain the Swagger navigation loader.');
});

test('Enterprise preserves the current legacy module landing placeholders verbatim until those workflows are migrated', () => {

  const moduleLandingPages = [
    'modules/admin/pages/AdminPage.vue',
    'modules/configuration/pages/ConfigurationPage.vue',
    'modules/demand-planning/pages/DemandPlanningPage.vue',
    'modules/distribution/pages/DistributionPage.vue',
    'modules/pricing/pages/PricingPage.vue',
    'modules/production/pages/ProductionPage.vue',
  ];
  for (const relativePath of moduleLandingPages) {
    const referencePagePath = resolve(legacyFrontRoot, 'src', relativePath);
    const enterprisePagePath = new URL(relativePath, enterpriseSourceRoot);

    assert.equal(existsSync(referencePagePath), true, `Missing planning-front module landing reference ${relativePath}`);
    assert.equal(existsSync(enterprisePagePath), true, `Missing Enterprise module landing page ${relativePath}`);
    assert.equal(readFileSync(enterprisePagePath, 'utf8').replace(/\r\n/g, '\n'), readFileSync(referencePagePath, 'utf8').replace(/\r\n/g, '\n'), `Enterprise must preserve ${relativePath} from planning-front`);
  }
});

test('Enterprise loaders preserve the planning-front page component mapping except for the shared API redirect adapter', () => {

  const referenceComponents = readReferenceComponentPaths(readFileSync(referenceNavigationPath, 'utf8'));
  const enterpriseComponents = readEnterpriseComponentPaths(readFileSync(enterpriseNavigationPath, 'utf8'));
  const sharedAdapterKeys = new Set(['data-api-documentation', 'configuration-calendars']);

  for (const [key, referenceComponentPath] of referenceComponents) {
    if (sharedAdapterKeys.has(key)) continue;
    assert.equal(enterpriseComponents.get(key), referenceComponentPath, `Enterprise loader ${key} must retain the planning-front component path`);
  }

  const enterpriseNavigationSource = readFileSync(enterpriseNavigationPath, 'utf8');
  assert.match(enterpriseNavigationSource, /'data-api-documentation': OpsFactorApiDocumentationRedirect/);
});

test('Enterprise Data resolves only through the planning-front workspace, not an alternate private catalog', () => {

  const enterpriseComponents = readEnterpriseComponentPaths(readFileSync(enterpriseNavigationPath, 'utf8'));
  const enterpriseDataDirectory = new URL('modules/data/', enterpriseSourceRoot);
  const referenceNavigationSource = readFileSync(referenceNavigationPath, 'utf8');

  assert.match(referenceNavigationSource, /key: 'data-download-upload',[\s\S]*?component: \(\) => import\('\@\/modules\/data\/pages\/DataDownloadUploadPage\.vue'\)/);
  assert.equal(enterpriseComponents.get('data-download-upload'), '@/modules/data/pages/DataDownloadUploadPage.vue');
  assert.doesNotMatch(readFileSync(enterpriseNavigationPath, 'utf8'), /additionalDataSearchEntries|data-topic-inventory-policy/);
  for (const removedParallelModule of [
    'EnterpriseDataOperationsPage.vue',
    'enterprise-data-operations.service.ts',
    'enterprise-data-operations.types.ts',
    'pages/DataPage.vue',
    'pages/PlanningDataPage.vue',
    'components/DataContractViewer.vue',
    'components/DataHierarchyNavigator.vue',
    'components/DataInterfaceCardGrid.vue',
    'components/DataOperationPanel.vue',
    'composables/useDataWorkspaceContract.ts',
    'composables/useDataWorkspaceHierarchy.ts',
    'composables/useDataWorkspaceOperationPanel.ts',
    'services/data-operation-option-sources.service.ts',
    'services/data-operation-ui-contract.service.ts',
  ]) {
    assert.equal(existsSync(new URL(removedParallelModule, enterpriseDataDirectory)), false);
  }
});

test('Shared route page bodies stay equivalent while declared host-specific workflows remain separate', () => {

  const referenceComponents = readReferenceComponentPaths(readFileSync(referenceNavigationPath, 'utf8'));
  const hostWrappers = new Set([
    'data-api-documentation',
    'demand-plans',
    'supply-plans',
    'process-status',
    'process-execution',
    'demand-forecast-workflows',
    'demand-sales-demand-overview',
    'admin-sso-configuration',
  ]);
  // These hosts consume different edition APIs or policies. Their public UI
  // contracts are covered by dedicated tests; source identity is not valid.
  const editionSpecificPageBodies = new Set([
    // These screens have independent edition behavior or newer host-specific features.
    'demand-autofit-models',
    'demand-autofit-configuration',
    'supply-planning-book',
    'supply-available-to-promise',
    'supply-supply-plan-flows',
    'distribution-distribution-overview',
    'distribution-freight-cost',
    'data-download-upload',
    'visibility-plan-comparison', // Saved-report filters and plan presentation differ by host.
    'demand-demand-accuracy',
    'demand-cluster-level-configuration',
    'demand-execution-profiles',
    'supply-execution-profiles',
    'supply-inventory-overview',
    'production-production-overview',
    'configuration-global-parameters',
    'configuration-clustering',
    'admin-users',
    'admin-user-views',
    'admin-settings',
  ]);
  const communityAdapterPaths = new Set(
    planningFrontVueComponentInventory
      .filter((entry) => entry.disposition === 'community-adapter')
      .map((entry) => entry.referencePath),
  );
  // Both hosts retired this unused helper; it must not reappear in either implementation.
  for (const sourceRoot of [fileURLToPath(enterpriseSourceRoot), resolve(legacyFrontRoot, 'src')]) {
    const comparisonPage = readFileSync(resolve(sourceRoot, 'modules/visibility/pages/PlanComparisonPage.vue'), 'utf8');
    assert.doesNotMatch(comparisonPage, /\bsummarizeBucket\b/);
  }
  let comparedPageBodies = 0;

  assert.equal(referenceComponents.size, 56, 'The navigation parser must find every Planning Front route component before comparing page bodies.');

  for (const [key, componentPath] of referenceComponents) {
    const relativeComponentPath = componentPath.replace('@/', '');
    if (hostWrappers.has(key) || communityAdapterPaths.has(relativeComponentPath) || editionSpecificPageBodies.has(key)) continue;

    const referencePage = readFileSync(resolve(legacyFrontRoot, 'src', relativeComponentPath), 'utf8');
    const enterprisePage = readFileSync(new URL(relativeComponentPath, enterpriseSourceRoot), 'utf8');

    let referenceBody = stripImports(referencePage).trim();
    const enterpriseBody = stripImports(enterprisePage).trim();

    assert.match(referenceBody, /<template>/, `Planning Front page ${key} comparison body must include its template.`);
    assert.match(enterpriseBody, /<template>/, `Enterprise page ${key} comparison body must include its template.`);
    assert.equal(
      enterpriseBody,
      referenceBody,
      `Enterprise page ${key} may differ from planning-front only through Community-package imports`,
    );
    comparedPageBodies += 1;
  }

  assert.equal(comparedPageBodies, 20, 'All 20 shared route page bodies must be compared; a vacuous parser pass is forbidden.');
});

test('Enterprise remains a planning-front derivative with only declared Community extractions', () => {

  const referenceSourceDirectory = resolve(legacyFrontRoot, 'src');
  const enterpriseSourceDirectory = enterpriseSourceRoot;
  const referenceSourceFiles = collectSourceFilePaths(referenceSourceDirectory);
  const enterpriseSourceFiles = collectSourceFilePaths(fileURLToPath(enterpriseSourceDirectory));
  const declaredCommunityExtractions = [
    'app/messages/shell-interface-messages.ts',
    'app/pages/workspace-home-messages.ts',
    'components/ofx/planning/planning-book-detail-header-labels.ts',
    'components/ofx/planning/planning-book-key-figure-labels.ts',
    'layouts/page/workspace-navigation-messages.ts',
    'layouts/page/workspace-pages-messages.ts',
    'modules/processes/components/SupplyPlanImportFields.vue',
    'modules/processes/components/supply-plan-file-import.ts',
    'modules/visibility/pages/production-pivot.ts',
    'wrappers/perspective/perspective-select-localization.ts',
    'wrappers/perspective/pivot-filter-state.ts',
    'app/messages/calendar-labels.ts',
    'app/messages/calendar-profiles.ts',
    'app/messages/common.ts',
    'app/messages/data-catalog-text.ts',
    'app/messages/data-operations.ts',
    'app/messages/demand-plan-template.ts',
    'app/messages/number-input.ts',
    'app/messages/period-picker.ts',
    'app/messages/plan-history.ts',
    'app/messages/platform-error.ts',
    'app/messages/process-status.ts',
    'app/navigation-pt.ts',
    'components/ofx/actions/OfxButton.vue',
    'modules/configuration/pages/CalendarProfilesPage.vue',
    'modules/configuration/services/calendar-profiles.service.ts',
    'components/ofx/analytics/OfxKpiCard.vue',
    'components/ofx/data-display/OfxTableCellText.vue',
    'components/ofx/data-display/pivot-series-aggregation.ts',
    'components/ofx/data-operations/OfxOperationPanel.vue',
    'components/ofx/feedback/OfxEmptyState.vue',
    'components/ofx/feedback/OfxInfoTooltip.vue',
    'components/ofx/feedback/OfxLoadingState.vue',
    'components/ofx/forms/OfxFilterBar.vue',
    'components/ofx/layout/OfxPageHeader.vue',
    'components/ofx/navigation/OfxNavigationIcon.vue',
    'components/ofx/overlays/OfxConfirmDialog.vue',
    'components/ofx/overlays/OfxModalDialog.vue',
    'components/ofx/planning/planning-book-labels.ts',
    'components/ofx/surfaces/OfxSectionCard.vue',
    'features/planning-book/planning-book.conflicts.ts',
    'lib/arrow-records.ts',
    'lib/data-api.ts',
    'lib/data-format-reader.ts',
    'lib/parquet-records.ts',
    'layouts/app-shell/AppContentFrame.vue',
    'layouts/page/ModuleWorkspacePage.vue',
    'layouts/page/TaskPageLayout.vue',
    'modules/demand-planning/components/ForecastWorkflowFlowSummary.vue',
    'modules/data/services/data-export-format.ts',
    'modules/visibility/services/production-sequencing-normalization.ts',
    'modules/visibility/services/production-sequencing-timeline.ts',
  ];
  const removedParallelDataWorkspace = [
    'modules/data/components/DataContractViewer.vue',
    'modules/data/components/DataHierarchyNavigator.vue',
    'modules/data/components/DataInterfaceCardGrid.vue',
    'modules/data/components/DataOperationPanel.vue',
    'modules/data/components/index.ts',
    'modules/data/composables/data-workspace.types.ts',
    'modules/data/composables/index.ts',
    'modules/data/composables/useDataWorkspaceContract.ts',
    'modules/data/composables/useDataWorkspaceHierarchy.ts',
    'modules/data/composables/useDataWorkspaceOperationPanel.ts',
    'modules/data/pages/ApiDocumentationRedirectPage.vue',
    'modules/data/pages/DataPage.vue',
    'modules/data/pages/PlanningDataPage.vue',
    'modules/data/services/data-operation-option-sources.service.ts',
    'modules/data/services/data-operation-ui-contract.service.ts',
  ];
  const retiredParallelRouteRegistries = [
    'router/modules/_shared.ts',
    'router/modules/admin.routes.ts',
    'router/modules/configuration.routes.ts',
    'router/modules/data.routes.ts',
    'router/modules/demand.routes.ts',
    'router/modules/distribution.routes.ts',
    'router/modules/pricing.routes.ts',
    'router/modules/processes.routes.ts',
    'router/modules/production.routes.ts',
    'router/modules/supply.routes.ts',
    'router/modules/visibility.routes.ts',
  ];
  const declaredEnterpriseHostFiles = [
    'app/enterprise-navigation-pages.ts',
    'modules/configuration/pages/ClusteringProfilesPage.vue',
    'modules/demand-planning/components/ClusteringProfilesManager.vue',
    'modules/demand-planning/components/ForecastExecutionModels.vue',
    'modules/demand-planning/components/ShardingClusterOverrides.vue',
    'modules/demand-planning/components/ShardingResultsInspector.vue',
    'modules/demand-planning/components/clustering-profiles-messages.ts',
    'modules/demand-planning/components/forecast-inheritance-messages.ts',
    'modules/demand-planning/components/sharding-cluster-overrides-messages.ts',
    'modules/demand-planning/components/sharding-results-messages.ts',
    'modules/demand-planning/pages/ForecastAnalysisProfilesPage.vue',
    'modules/demand-planning/pages/ShardingDiagnosticsPage.vue',
    'modules/demand-planning/pages/VersionedExternalSeriesPage.vue',
    'modules/demand-planning/pages/forecast-analysis-profile-messages.ts',
    'modules/demand-planning/pages/versioned-external-series-messages.ts',
    'modules/demand-planning/services/auto-fit-metrics.ts',
    'modules/demand-planning/services/auto-fit-scope.ts',
    'modules/demand-planning/services/forecast-analysis-model.ts',
    'modules/demand-planning/services/forecast-analysis.service.ts',
    'modules/demand-planning/services/forecast-preview-materials.ts',
    'modules/demand-planning/services/forecast-profile-inheritance.ts',
    'modules/demand-planning/services/forecast-tree-history.ts',
    'modules/demand-planning/services/sharding-diagnostics.ts',
    'modules/demand-planning/services/sharding-status.ts',
    'modules/demand-planning/services/versioned-external-series.service.ts',
    'modules/visibility/services/overview-series-availability.ts',
    'modules/supply-network/services/location-period-horizon.contract.ts',
    'modules/supply-network/services/optimization-model.contract.ts',
    'modules/visibility/utils/production-overview-periods.ts',
    'modules/calendar-profiles/CalendarProfilesPage.vue',
    'modules/calendar-profiles/calendar-profiles.service.ts',
    'modules/calendar-profiles/calendar-profiles.types.ts',
    'app/edition.ts',
    'app/security/navigation-access.ts',
    'modules/runtime/RuntimeIncompatiblePage.vue',
    'features/processed-reports/OfxReportRetentionSettings.vue',
    'services/enterprise-authentication.service.ts',
  ];

  assert.deepEqual(
    referenceSourceFiles.filter((sourceFile) => !enterpriseSourceFiles.includes(sourceFile)),
    [...declaredCommunityExtractions, ...removedParallelDataWorkspace, ...retiredParallelRouteRegistries].sort(),
    'Every planning-front source missing from Enterprise must be an explicit shared extraction or retired parallel registry.',
  );
  assert.deepEqual(
    enterpriseSourceFiles.filter((sourceFile) => !referenceSourceFiles.includes(sourceFile)),
    declaredEnterpriseHostFiles.sort(),
    'Enterprise may add only declared edition identity, runtime, authentication, and private feature overlays.',
  );
});
