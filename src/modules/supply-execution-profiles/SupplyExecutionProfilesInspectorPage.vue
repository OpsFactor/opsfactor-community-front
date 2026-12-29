<script setup lang="ts">
import { calendarBucketLabel } from '@opsfactor/front-core';
import { useI18n } from 'vue-i18n';
import { supplyExecutionProfileMessages } from './supply-execution-profile-messages';
import { communityPlanCalculationMessages } from './community-plan-calculation-messages';
import { supplyExecutionEnumOptions } from './supply-execution-profile-enums';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref, watch } from 'vue';
import { TaskPageLayout } from '@opsfactor/front-shell';
import { OfxPageHeader } from '@opsfactor/front-shell';
import { OfxSectionCard } from '@opsfactor/front-shell';
import OfxTextField from '@/components/ofx/forms/OfxTextField.vue';
import OfxSelectField from '@/components/ofx/forms/OfxSelectField.vue';
import OfxToggleField from '@/components/ofx/forms/OfxToggleField.vue';
import OfxEntityMultiSelect from '@/components/ofx/data-entry/OfxEntityMultiSelect.vue';
import OfxDataTable from '@/components/ofx/data-display/OfxDataTable.vue';
import { OfxEmptyState } from '@opsfactor/front-shell';
import { OfxModalDialog } from '@opsfactor/front-shell';
import { OfxEditionAvailabilityMark } from '@opsfactor/front-shell';
import { useNotificationsStore } from '@/stores/app/notifications.store';
import { useThemeStore } from '@/stores/app/theme.store';
import { ApiError } from '@/services/api/errors/api-error';
import type { OfxSelectOption, OfxTableColumn } from '@/types/ui';
import {
  fetchDemandPrioritizationModels,
  fetchInventoryPolicies,
  fetchLocations,
  fetchLogisticsCostCurves,
  fetchProductionResources,
  fetchProductFilters,
  fetchSafetyStockPrioritizationModels,
  fetchSupplyExecutionProfileLocations,
  fetchSupplyExecutionProfileProcessChainSteps,
  fetchSupplyExecutionProfiles,
  fetchTemporalSplitCurves,
  fetchUomIds,
  deleteSupplyExecutionProfileLocation,
  saveSupplyExecutionProfile,
  saveSupplyExecutionProfileLocation,
  saveSupplyExecutionProfileLocations,
  saveSupplyExecutionProfileProcessChainStep,
  type LocationDto,
  type NamedOptionDto,
  type ProductionResourceDto,
  type SupplyExecutionProfile,
  type SupplyExecutionProfileLocation,
  type SupplyExecutionProfileProcessChainStep,
  type SupplyExecutionProfileProductionResourceConfiguration,
} from './supply-execution-profiles.service';

import { fetchCalendarProfiles, type CalendarProfile } from '@/modules/calendar-profiles/calendar-profiles.service';

const { locale, t } = useI18n({
  useScope: 'local',
  messages: {
    en: { ...supplyExecutionProfileMessages.en, ...communityPlanCalculationMessages.en },
    'pt-BR': { ...supplyExecutionProfileMessages['pt-BR'], ...communityPlanCalculationMessages['pt-BR'] },
  },
});

const calendars = ref<CalendarProfile[]>([]);
const calendarOptions = computed(() => calendars.value.map((calendar) => ({ value: calendar.id, label: `${calendar.id} — ${calendarBucketLabel(calendar.baseBucketSize, t)}` })));
const newCalendarProfileId = ref('');

type SectionId =
  | 'general'
  | 'unconstrained'
  | 'replenishment'
  | 'demand'
  | 'optimizer'
  | 'constraints'
  | 'costs'
  | 'penalties'
  | 'resources'
  | 'operations'
  | 'location';

type PillTone = 'default' | 'info' | 'success' | 'warning';

type SummaryCard = {
  title: string;
  headline?: string;
  subline?: string;
  pills: Array<{ label: string; tone?: PillTone }>;
};

type SectionButton = {
  id: SectionId;
  title: string;
  subtitle: string;
  requiredEdition?: 'Pro / Enterprise';
};

type ProfileDraft = SupplyExecutionProfile & {
  inventoryPolicyIdSet?: string[];
  temporalSplitCurveIdSet?: string[];
  optimizationModelType?: string | null;
  cpSatContinuousVariableScale?: number | string | null;
  enableLineSequencing?: boolean;
  enableGreenfield?: boolean;
  enableGreenfieldBrownfield?: boolean;
  aiOptimizer?: string | null;
  generateProductionScheduling?: boolean;
  salesMeasure?: string | null;
  optimizationUom?: string | null;
  planTypeForWorkVersion?: string | null;
  targetStockModel?: string | null;
  useDemandPlanAverageBeyondHorizon?: boolean | null;
  logisticsCapacityLevel?: string | null;
  roundRequisitionsByMoqAndLotSizeForAllExpeditionPeriods?: boolean;
  expeditionPeriodsToRoundRequisitionsByMoqAndLotSize?: number | string | null;
  roundProductionByMoqAndLotSize?: boolean;
  roundProductionByMoqAndLotSizeForAllPeriods?: boolean;
  periodsToRoundProductionByMoqAndLotSize?: number | string | null;
  safetyStockPrioritizationModelId?: string | null;
  customerOrdersAndForecastReconciliationModelForProjectedInventory?: string | null;
  customerOrdersAndForecastReconciliationModelForSafetyStock?: string | null;
  customerOrderHorizonInDays?: number | string | null;
  demandPlanMetDemandImpactCoefficient?: number | string | null;
  customerOrderMetDemandImpactCoefficient?: number | string | null;
  increaseObjectiveFunctionImpactInEarlierPeriods?: boolean;
  maximumPercentageIncreaseObjectiveFunctionImpactAtFirstPeriod?: number | string | null;
  objectiveFunctionTemporalImpactDecayModel?: string | null;
  objectiveFunctionTemporalImpactExponentialDecayFactor?: number | string | null;
  objectiveFunctionTemporalImpactMinimumMultiplier?: number | string | null;
  increaseMetDemandImpactInEarlierPeriods?: boolean;
  maximumPercentageIncreaseMetDemandImpactAtFirstPeriod?: number | string | null;
  metDemandTemporalImpactDecayModel?: string | null;
  metDemandTemporalImpactExponentialDecayFactor?: number | string | null;
  metDemandTemporalImpactMinimumMultiplier?: number | string | null;
  considerForecastForMto?: boolean;
  allowBacklogCarryOver?: boolean;
  forceMakeToOrderModel?: boolean;
  enableDemandCatchUpFromPastSellout?: boolean;
  penalizeUnmetDemand?: boolean;
  unmetDemandPenalizationAsFractionOfGrossSales?: number | string | null;
  unmetDemandPenalizationAsUnitImpact?: number | string | null;
  unmetDemandPenalizationAsUnitImpactUomId?: string | null;
  taxApportionmentModel?: string | null;
  maximumOptimizerExecutionTime?: number | string | null;
  acceptedCountLimit?: number | string | null;
  generateDetailedPlan?: boolean;
  detailedPlanBucketSize?: string | null;
  detailedPlanPlanningHorizonInBuckets?: number | string | null;
  generatePL?: boolean;
  generateUnconstrainedPlan?: boolean;
  ignoreProductionConstraintsForUnconstrainedPlan?: boolean;
  ignoreStorageConstraintsForUnconstrainedPlan?: boolean;
  ignoreOutboundConstraintsForUnconstrainedPlan?: boolean;
  ignoreInboundConstraintsForUnconstrainedPlan?: boolean;
  ignoreLeadTimeConstraintsForUnconstrainedPlan?: boolean;
  maximumTransferCostImpactForLeadTimeReduction?: number | string | null;
  maximumMaterialObjectiveValueImpactForLeadTimeReduction?: number | string | null;
  ignoreMarginConstraintsForUnconstrainedPlan?: boolean;
  metDemandObjectiveValueIncreasePercentage?: number | string | null;
  minimumMetDemandObjectiveValue?: number | string | null;
  considerProductionConstraints?: boolean;
  productiveCapacityType?: string | null;
  considerStorageConstraints?: boolean;
  considerInboundConstraints?: boolean;
  considerOutboundConstraints?: boolean;
  allocateTransfersInFleets?: boolean;
  consolidateClientDemand?: boolean;
  demandConsolidationMode?: string | null;
  allowStockAtClients?: boolean;
  allowStockAtTransshipmentPoints?: boolean;
  considerBudgetForGreenfieldLocationActivation?: boolean;
  greenfieldLocationActivationBudget?: number | string | null;
  saveConstraintBacktracking?: boolean;
  directDemandFairShare?: boolean;
  numberSegmentsDirectDemandGapLinearization?: number | string | null;
  fairShareMaximumPercentagePenaltyUnmetDemand?: number | string | null;
  safetyStockFairShare?: boolean;
  numberSegmentsSafetyStockGapLinearization?: number | string | null;
  fairShareMaximumPercentagePenaltySafetyStockGap?: number | string | null;
  estimateUnitCogsForWorkingCapitalAndInventoryPolicy?: boolean;
  workingCapitalPercentualCost?: number | string | null;
  safetyStockGapPercentualCost?: number | string | null;
  considerProductionCost?: boolean;
  considerTransferCost?: boolean;
  considerStorageCost?: boolean;
  considerSupplierPrices?: boolean;
  considerProductionResourceFixedCost?: boolean;
  considerLocationFixedCost?: boolean;
  considerTaxesInTransportationLines?: boolean;
  considerInboundOutboundCosts?: boolean;
  logisticsCostCurvesId?: string | null;
  applyFreightCostCurves?: boolean;
  applyLocationCostCurves?: boolean;
  considerSelloutOrdersBacklog?: boolean;
  considerSelloutOrdersFuture?: boolean;
  considerSellinOrdersBacklog?: boolean;
  considerSellinOrdersFuture?: boolean;
  considerTransferOrdersBacklog?: boolean;
  considerTransferOrdersFuture?: boolean;
  considerPurchaseOrdersBacklog?: boolean;
  considerPurchaseOrdersFuture?: boolean;
  considerProductionOrdersBacklog?: boolean;
  considerProductionOrdersFuture?: boolean;
  considerInitialStock?: boolean;
  unitValueByOptimizationUom?: number | string | null;
  softTargetMaximumPercentPenalty?: number | string | null;
  softTargetDeviationAmplitudeAsTargetPercent?: number | string | null;
  softTargetDeviationLinearizationNumberSegments?: number | string | null;
  firmOrderCogsIncentivePercentage?: number | string | null;
  consolidateClientDemandOnInternalLocations?: boolean;
  productionResourceConfigurationSet?: SupplyExecutionProfileProductionResourceConfiguration[] | null;
};

const notifications = useNotificationsStore();
const themeStore = useThemeStore();

const profiles = ref<SupplyExecutionProfile[]>([]);
const newProfileId = ref('');
const newProfileDescription = ref('');
const isCreateProfilePanelOpen = ref(false);
const selectedProfileId = ref('');
const selectedSection = ref<SectionId>('general');
const draft = ref<ProfileDraft | null>(null);
const locationRows = ref<SupplyExecutionProfileLocation[]>([]);
const processChainRows = ref<SupplyExecutionProfileProcessChainStep[]>([]);
const selectedLocationOverride = ref<(SupplyExecutionProfileLocation & { executionProfileId?: string }) | null>(null);
const selectedLocationOverrideIds = ref<string[]>([]);
const selectedProductionResourceIds = ref<string[]>([]);
const selectedProcessChainStep = ref<(SupplyExecutionProfileProcessChainStep & { baseProcessChainExecutionProfileId?: string }) | null>(null);
const isLoading = ref(false);
const loadError = ref<string | null>(null);
const isSaving = ref(false);
const isSavingLocation = ref(false);
const isSavingProcessChain = ref(false);
const isAddingProductionResources = ref(false);
const isCpSatPrecisionInfoOpen = ref(false);
const isCopyProfileDialogOpen = ref(false);
const isCopyingProfile = ref(false);
const copiedProfileId = ref('');
const copiedProfileDescription = ref('');
const locations = ref<LocationDto[]>([]);
const productionResources = ref<ProductionResourceDto[]>([]);
const productFilters = ref<NamedOptionDto[]>([]);
const demandModels = ref<NamedOptionDto[]>([]);
const safetyStockModels = ref<NamedOptionDto[]>([]);
const inventoryPolicies = ref<NamedOptionDto[]>([]);
const temporalSplitCurves = ref<NamedOptionDto[]>([]);
const logisticsCurves = ref<NamedOptionDto[]>([]);
const uomIds = ref<string[]>([]);
const isLightTheme = computed(() => themeStore.mode === 'light');
const createPanelClass = computed(() => [
  'mt-5 rounded-[12px] border px-5 py-5',
  isLightTheme.value ? 'border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-elevated)]' : 'border-white/8 bg-white/[0.03]',
]);

const reconciliationValues = [
  'Largest by Period',
  'Client Orders over fixed Horizon',
  'Demand Plan only',
  'Client Orders only',
  'Demand Plan + Client Orders',
] as const;

const locationColumns = computed<OfxTableColumn[]>(() => [
  { field: 'locationId', header: t('location'), dataType: 'text' },
  { field: 'executeSupplyPlan', header: t('execute'), dataType: 'boolean-nullable' },
  { field: 'alwaysUseDrp', header: t('alwaysDrp'), dataType: 'boolean-nullable' },
  { field: 'customerOrdersAndForecastReconciliationModelForProjectedInventory', header: t('projectionModel'), dataType: 'text' },
  { field: 'generatePlannedInboundOrders', header: t('inbound'), dataType: 'boolean-nullable' },
  { field: 'generatePlannedProductionOrders', header: t('production'), dataType: 'boolean-nullable' },
  { field: 'considerProductionConstraints', header: t('productionConstraintsShort'), dataType: 'boolean-nullable' },
  { field: 'considerStorageConstraints', header: t('storageConstraintsShort'), dataType: 'boolean-nullable' },
  { field: 'maximumReplenishmentLeadTimeInDays', header: t('maxLeadTime'), dataType: 'number-0' },
  { field: 'planHorizonInDays', header: t('horizon'), dataType: 'number-0' },
  { field: 'greenfieldLocation', header: 'Greenfield', dataType: 'boolean-nullable' },
  { field: 'editAction', header: '', dataType: 'text' },
  { field: 'removeAction', header: '', dataType: 'text' },
]);

const processChainColumns = computed<OfxTableColumn[]>(() => [
  { field: 'step', header: t('step'), dataType: 'number-0' },
  { field: 'referencedProcessChainExecutionProfileId', header: t('referencedProfileShort'), dataType: 'text' },
  { field: 'considerPreviousStepRequisitions', header: t('reuseRequisitions'), dataType: 'boolean-nullable' },
  { field: 'considerPreviousStepPlannedProductionOrders', header: t('reuseProduction'), dataType: 'boolean-nullable' },
  { field: 'editAction', header: '', dataType: 'text' },
]);

const productionResourceColumns = computed<OfxTableColumn[]>(() => [
  { field: 'productionResourceId', header: t('resource'), dataType: 'text' },
  { field: 'locationId', header: t('location'), dataType: 'text' },
  { field: 'description', header: t('description'), dataType: 'text' },
  { field: 'activeConfig', header: t('active'), dataType: 'text' },
  { field: 'hardOccupationRate', header: t('hardOccupation'), dataType: 'text' },
  { field: 'removeAction', header: '', dataType: 'text' },
]);

const transactionGroups = computed(() => [
  { id: 'sellout', title: t('selloutOrders'), backlogKey: 'considerSelloutOrdersBacklog', futureKey: 'considerSelloutOrdersFuture' },
  { id: 'sellin', title: t('sellinOrders'), backlogKey: 'considerSellinOrdersBacklog', futureKey: 'considerSellinOrdersFuture' },
  { id: 'transfer', title: t('transferOrders'), backlogKey: 'considerTransferOrdersBacklog', futureKey: 'considerTransferOrdersFuture' },
  { id: 'purchase', title: t('purchaseOrders'), backlogKey: 'considerPurchaseOrdersBacklog', futureKey: 'considerPurchaseOrdersFuture' },
  { id: 'production', title: t('transactionProductionOrders'), backlogKey: 'considerProductionOrdersBacklog', futureKey: 'considerProductionOrdersFuture' },
] as const);

function stringOptions(items: readonly string[]): OfxSelectOption[] {
  return items.map((item) => ({ value: item, label: item }));
}

function withPlaceholder(label: string, options: OfxSelectOption[]): OfxSelectOption[] {
  return [{ value: '', label }, ...options];
}


const enumOptions = (items: readonly string[]) => supplyExecutionEnumOptions(items, t);

const executionModelOptions = computed(() => enumOptions(['Heuristic', 'Optimizer', 'Process Chain']));
const workVersionOptions = computed(() => withPlaceholder(t('selectWorkVersion'), enumOptions(['Constrained Plan', 'Unconstrained Plan'])));
const targetStockOptions = computed(() => withPlaceholder(t('selectStockModel'), enumOptions(['Min/Max', 'Average Stock'])));
const reconciliationOptions = computed(() => withPlaceholder(t('selectReconciliation'), enumOptions(reconciliationValues)));
const taxApportionmentOptions = computed(() => withPlaceholder(t('selectTax'), [
  { value: 'Simplified Tax Calculation', label: t('simplifiedTax') },
  { value: 'ICMS Apportionment', label: t('icmsCalculation') },
]));
const productiveCapacityOptions = computed(() => withPlaceholder(t('selectCapacity'), enumOptions(['Total Hours / Day', 'Quantity in UOM', 'Shift Allocation / Day'])));
const logisticsCapacityOptions = computed(() => withPlaceholder(t('selectLogistics'), enumOptions(['Location Level', 'Location / Date Level'])));
const demandConsolidationOptions = computed(() => withPlaceholder(t('selectConsolidation'), enumOptions(['Propagate Demand to Internal Locations', 'Propagate Demand to Commercial Regions'])));
const temporalImpactDecayOptions = computed(() => enumOptions(['Linear', 'Exponential']));
const salesMeasureOptions = computed<OfxSelectOption[]>(() => [
  { value: '', label: t('selectSales') },
  { value: 'Quantity', label: t('fixedSoldValue') },
  { value: 'Gross', label: t('grossSales') },
  { value: 'Net', label: t('netSales') },
]);
const optimizationModelOptions = computed<OfxSelectOption[]>(() => [
  { value: 'Continuo', label: t('linear') },
  { value: 'Mixed Integer', label: 'MIP' },
  { value: 'Integer / Combinatorial', label: t('combinatorialModel') },
]);

const DEFAULT_CP_SAT_CONTINUOUS_VARIABLE_SCALE = 1_000;
const MINIMUM_CP_SAT_CONTINUOUS_VARIABLE_SCALE = 1;
const MAXIMUM_CP_SAT_CONTINUOUS_VARIABLE_SCALE = 1_000_000;
function dtoOptions(items: NamedOptionDto[]): OfxSelectOption[] {
  return items.map((item) => ({
    value: String(item.id),
    label: item.description ? `${item.id} - ${item.description}` : String(item.id),
  }));
}

function enrichProductionResourceConfigurations(
  configurations: SupplyExecutionProfileProductionResourceConfiguration[] | null | undefined,
) {
  const resourceById = new Map(
    productionResources.value.map((resource) => [resource.productionResourceId, resource]),
  );

  return (configurations ?? []).map((configuration) => {
    const resource = resourceById.get(configuration.productionResourceId);
    return {
      ...configuration,
      locationId: resource?.locationId ?? configuration.locationId ?? '',
      description: resource?.description ?? configuration.description ?? '',
      active: configuration.active === false ? false : null,
      hardOccupationRate: configuration.hardOccupationRate ?? null,
    } as SupplyExecutionProfileProductionResourceConfiguration;
  });
}

function cloneProfile(profile: SupplyExecutionProfile): ProfileDraft {
  const copy = JSON.parse(JSON.stringify(profile)) as ProfileDraft;
  copy.productFilterId = copy.productFilterId ?? '';
  copy.customerDemandPrioritizationModelId = copy.customerDemandPrioritizationModelId ?? '';
  copy.safetyStockPrioritizationModelId = copy.safetyStockPrioritizationModelId ?? '';
  copy.logisticsCostCurvesId = copy.logisticsCostCurvesId ?? '';
  copy.unmetDemandPenalizationAsUnitImpactUomId = copy.unmetDemandPenalizationAsUnitImpactUomId ?? '';
  copy.inventoryPolicyIdSet = copy.inventoryPolicyIdSet ?? [];
  copy.temporalSplitCurveIdSet = copy.temporalSplitCurveIdSet ?? [];
  copy.optimizationModelType = copy.optimizationModelType ?? 'Mixed Integer';
  copy.cpSatContinuousVariableScale =
    copy.cpSatContinuousVariableScale ?? DEFAULT_CP_SAT_CONTINUOUS_VARIABLE_SCALE;
  copy.consolidateClientDemand = copy.consolidateClientDemand ?? copy.consolidateClientDemandOnInternalLocations ?? false;
  copy.enableLineSequencing = copy.enableLineSequencing ?? copy.generateProductionScheduling ?? false;
  copy.enableGreenfield = copy.enableGreenfield
    ?? copy.enableGreenfieldBrownfield
    ?? copy.aiOptimizer === 'Greenfield';
  copy.salesMeasure = copy.salesMeasure ?? '';
  copy.optimizationUom = copy.optimizationUom ?? '';
  copy.planTypeForWorkVersion = copy.planTypeForWorkVersion ?? '';
  copy.targetStockModel = copy.targetStockModel ?? '';
  copy.useDemandPlanAverageBeyondHorizon = copy.useDemandPlanAverageBeyondHorizon ?? false;
  copy.taxApportionmentModel = copy.taxApportionmentModel ?? '';
  copy.demandConsolidationMode = copy.demandConsolidationMode ?? '';
  copy.logisticsCapacityLevel = copy.logisticsCapacityLevel ?? '';
  copy.generateUnconstrainedPlan = true;
  copy.heuristicUnconstrainedPlanCapacityLeveling = true;
  copy.ignoreProductionConstraintsForUnconstrainedPlan = false;
  copy.ignoreStorageConstraintsForUnconstrainedPlan = copy.ignoreStorageConstraintsForUnconstrainedPlan ?? true;
  copy.ignoreOutboundConstraintsForUnconstrainedPlan = copy.ignoreOutboundConstraintsForUnconstrainedPlan ?? true;
  copy.ignoreInboundConstraintsForUnconstrainedPlan = copy.ignoreInboundConstraintsForUnconstrainedPlan ?? true;
  copy.ignoreLeadTimeConstraintsForUnconstrainedPlan = copy.ignoreLeadTimeConstraintsForUnconstrainedPlan ?? true;
  copy.maximumTransferCostImpactForLeadTimeReduction = copy.maximumTransferCostImpactForLeadTimeReduction ?? 0.1;
  copy.maximumMaterialObjectiveValueImpactForLeadTimeReduction = copy.maximumMaterialObjectiveValueImpactForLeadTimeReduction ?? 0.01;
  copy.ignoreMarginConstraintsForUnconstrainedPlan = copy.ignoreMarginConstraintsForUnconstrainedPlan ?? true;
  copy.metDemandObjectiveValueIncreasePercentage = copy.metDemandObjectiveValueIncreasePercentage ?? 100;
  copy.minimumMetDemandObjectiveValue = copy.minimumMetDemandObjectiveValue ?? 10;
  copy.increaseObjectiveFunctionImpactInEarlierPeriods =
    copy.increaseObjectiveFunctionImpactInEarlierPeriods ?? copy.increaseMetDemandImpactInEarlierPeriods ?? true;
  copy.maximumPercentageIncreaseObjectiveFunctionImpactAtFirstPeriod =
    copy.maximumPercentageIncreaseObjectiveFunctionImpactAtFirstPeriod
    ?? copy.maximumPercentageIncreaseMetDemandImpactAtFirstPeriod
    ?? 0.01;
  copy.objectiveFunctionTemporalImpactDecayModel =
    copy.objectiveFunctionTemporalImpactDecayModel ?? copy.metDemandTemporalImpactDecayModel ?? 'Linear';
  copy.objectiveFunctionTemporalImpactExponentialDecayFactor =
    copy.objectiveFunctionTemporalImpactExponentialDecayFactor
    ?? copy.metDemandTemporalImpactExponentialDecayFactor
    ?? 0.35;
  copy.objectiveFunctionTemporalImpactMinimumMultiplier =
    copy.objectiveFunctionTemporalImpactMinimumMultiplier
    ?? copy.metDemandTemporalImpactMinimumMultiplier
    ?? 0.20;
  copy.productionResourceConfigurationSet = enrichProductionResourceConfigurations(copy.productionResourceConfigurationSet);
  /*
   * Community keeps the canonical Planning Front controls visible, but these
   * values are fixed by the public heuristic runtime. Materializing them in
   * the draft lets the locked controls explain the effective behavior instead
   * of displaying an ambiguous empty selection.
   */
  copy.executionModel = 'Heuristic';
  copy.customerOrdersAndForecastReconciliationModelForProjectedInventory = 'Demand Plan only';
  copy.customerOrdersAndForecastReconciliationModelForSafetyStock = 'Demand Plan only';
  copy.considerForecastForMto = true;
  copy.automaticallyRunConstrainedPlan = true;
  copy.consolidateClientDemand = false;
  copy.demandConsolidationMode = '';
  copy.productiveCapacityType = 'Total Hours / Day';
  copy.executeSupplyPlanForAllLocations = true;
  copy.directDemandFairShare = true;
  return copy;
}

function cloneLocationOverride(row: SupplyExecutionProfileLocation) {
  const copy = JSON.parse(JSON.stringify(row)) as SupplyExecutionProfileLocation & { executionProfileId?: string };
  copy.alwaysUseDrp = copy.alwaysUseDrp ?? copy.priority ?? false;
  return copy;
}

function cloneProcessChainStep(row: SupplyExecutionProfileProcessChainStep) {
  return JSON.parse(JSON.stringify(row)) as SupplyExecutionProfileProcessChainStep & { baseProcessChainExecutionProfileId?: string };
}

function nullableString(value: unknown) {
  return typeof value === 'string' && value.trim() === '' ? null : value;
}

function hardOccupationPercent(row: SupplyExecutionProfileProductionResourceConfiguration) {
  if (row.hardOccupationRate === null || row.hardOccupationRate === undefined || row.hardOccupationRate === '') {
    return '';
  }
  const rate = Number(row.hardOccupationRate);
  return Number.isFinite(rate) ? String(rate * 100) : '';
}

function setProductionResourceActive(row: SupplyExecutionProfileProductionResourceConfiguration, value: boolean) {
  row.active = value ? null : false;
}

function setProductionResourceHardOccupationPercent(row: SupplyExecutionProfileProductionResourceConfiguration, value: string) {
  if (value.trim() === '') {
    row.hardOccupationRate = null;
    return;
  }
  row.hardOccupationRate = Number(value) / 100;
}

function startAddingProductionResources() {
  selectedProductionResourceIds.value = [];
  isAddingProductionResources.value = true;
}

function addSelectedProductionResources() {
  if (!current.value || selectedProductionResourceIds.value.length === 0) return;

  const resourceById = new Map(
    productionResources.value.map((resource) => [resource.productionResourceId, resource]),
  );
  const existingConfigurations = current.value.productionResourceConfigurationSet ?? [];
  const addedConfigurations = selectedProductionResourceIds.value.map((productionResourceId) => {
    const resource = resourceById.get(productionResourceId);
    return {
      productionResourceId,
      locationId: resource?.locationId ?? '',
      description: resource?.description ?? '',
      active: null,
      hardOccupationRate: null,
    } as SupplyExecutionProfileProductionResourceConfiguration;
  });

  current.value.productionResourceConfigurationSet = [...existingConfigurations, ...addedConfigurations];
  selectedProductionResourceIds.value = [];
  isAddingProductionResources.value = false;
}

function removeProductionResourceConfiguration(row: SupplyExecutionProfileProductionResourceConfiguration) {
  if (!current.value) return;

  current.value.productionResourceConfigurationSet = (current.value.productionResourceConfigurationSet ?? [])
    .filter((configuration) => configuration.productionResourceId !== row.productionResourceId);
}

function payloadProductionResourceConfigurations(
  rows: SupplyExecutionProfileProductionResourceConfiguration[] | null | undefined,
) {
  return enrichProductionResourceConfigurations(rows).map((row) => ({
    productionResourceId: row.productionResourceId,
    active: row.active === false ? false : null,
    hardOccupationRate: row.hardOccupationRate === '' ? null : row.hardOccupationRate ?? null,
  }));
}

const current = computed(() => draft.value);
const selectedCalendar = computed(() => calendars.value.find((calendar) => calendar.id === current.value?.calendarProfileId));
const isOptimizer = computed(() => current.value?.executionModel === 'Optimizer');
const isHeuristic = computed(() => current.value?.executionModel === 'Heuristic');
const isProcessChain = computed(() => current.value?.executionModel === 'Process Chain');
const isCpSat = computed(
  () => isOptimizer.value && current.value?.optimizationModelType === 'Integer / Combinatorial',
);
const currentCpSatContinuousVariableScale = computed(() => {
  const configuredScale = Number(current.value?.cpSatContinuousVariableScale);
  return Number.isInteger(configuredScale) && configuredScale > 0
    ? configuredScale
    : DEFAULT_CP_SAT_CONTINUOUS_VARIABLE_SCALE;
});
const currentCpSatResolution = computed(
  () => 1 / currentCpSatContinuousVariableScale.value,
);
const optimizerCapabilitiesEnabled = computed(
  () => Boolean(current.value?.enableLineSequencing || current.value?.enableGreenfield),
);
const usesIntegerRoutines = computed(() => {
  if (!current.value || !isOptimizer.value) return false;
  return Boolean(
    current.value.roundRequisitionsByMoqAndLotSize
      || current.value.roundProductionByMoqAndLotSize
      || current.value.allocateTransfersInFleets
      || optimizerCapabilitiesEnabled.value,
  );
});
const optimizerStructureLabel = computed(() => {
  if (current.value?.optimizationModelType === 'Continuo') return 'Linear';
  if (current.value?.optimizationModelType === 'Integer / Combinatorial') return t('combinatorialModel');
  return 'MIP';
});
const optimizerStructureTone = computed<PillTone>(() => {
  if (current.value?.optimizationModelType === 'Continuo') return 'success';
  if (current.value?.optimizationModelType === 'Integer / Combinatorial') return 'info';
  return usesIntegerRoutines.value ? 'warning' : 'default';
});

const salesComponentSummaryLabel = computed(() => {
  if (!current.value?.salesMeasure) return '';
  if (current.value.salesMeasure === 'Quantity') return t('fixedSalesSummary');
  if (current.value.salesMeasure === 'Gross') return t('grossSalesSummary');
  if (current.value.salesMeasure === 'Net') return t('netSalesSummary');
  return '';
});

const enabledConstraintCount = computed(() => {
  const profile = current.value;
  if (!profile) return 0;
  const keys = [
    'considerProductionConstraints',
    'considerStorageConstraints',
    'considerInboundConstraints',
    'considerOutboundConstraints',
    'consolidateClientDemand',
    'allowStockAtClients',
    'allowStockAtTransshipmentPoints',
    'saveConstraintBacktracking',
  ];
  return keys.reduce((total, key) => total + (profile[key] ? 1 : 0), 0);
});

const enabledCostCount = computed(() => {
  const profile = current.value;
  if (!profile || isProcessChain.value || !isOptimizer.value) return 0;
  const keys = [
    'estimateUnitCogsForWorkingCapitalAndInventoryPolicy',
    'considerSupplierPrices',
    'considerProductionResourceFixedCost',
    'considerProductionCost',
    'considerLocationFixedCost',
    'considerStorageCost',
    'considerTransferCost',
    'considerTaxesInTransportationLines',
    'considerInboundOutboundCosts',
    'applyFreightCostCurves',
    'applyLocationCostCurves',
  ];
  return keys.reduce((total, key) => total + (profile[key] ? 1 : 0), 0) + (profile.logisticsCostCurvesId ? 1 : 0);
});

const hardOccupationResourceCount = computed(() => {
  const rows = current.value?.productionResourceConfigurationSet ?? [];
  return rows.filter((row) => row.active !== false
    && row.hardOccupationRate !== null
    && row.hardOccupationRate !== undefined
    && row.hardOccupationRate !== '').length;
});

const profileOptions = computed<OfxSelectOption[]>(() => [
  { value: '', label: t('selectExecutionProfile') },
  ...profiles.value.map((profile) => ({
    value: profile.id,
    label: `${profile.id}${profile.description && profile.description !== profile.id ? ` - ${profile.description}` : ''}`,
  })),
]);

const locationSelectOptions = computed<OfxSelectOption[]>(() =>
  locations.value.map((item) => ({
    value: item.id,
    label: item.description ? `${item.id} - ${item.description}` : item.id,
  })),
);

const availableLocationSelectOptions = computed<OfxSelectOption[]>(() => {
  const configuredIds = new Set(locationRows.value.map((row) => row.locationId));

  return locationSelectOptions.value.filter((option) => !configuredIds.has(option.value));
});

const availableProductionResourceSelectOptions = computed<OfxSelectOption[]>(() => {
  const configuredIds = new Set(
    current.value?.productionResourceConfigurationSet?.map((configuration) => configuration.productionResourceId) ?? [],
  );

  return productionResources.value
    .filter((resource) => !configuredIds.has(resource.productionResourceId))
    .map((resource) => ({
      value: resource.productionResourceId,
      label: [resource.productionResourceId, resource.locationId, resource.description].filter(Boolean).join(' - '),
    }));
});

const processChainReferenceOptions = computed<OfxSelectOption[]>(() =>
  profiles.value
    .filter((item) => item.executionModel !== 'Process Chain')
    .map((item) => ({
      value: item.id,
      label: item.description ? `${item.id} - ${item.description}` : item.id,
    })),
);

// These calculations always run for Community heuristic profiles. Only customization is gated.
const heuristicCalculations = [
  { title: 'constrainedPlan', description: 'constrainedPlanHelp' },
  { title: 'unconstrainedPlan', description: 'unconstrainedPlanHelp' },
  { title: 'capacityLeveling', description: 'levelingHelp' },
] as const;

const sectionButtons = computed(() => {
  const buttons = [
    { id: 'general', title: t('general'), subtitle: t('generalHelp') },
  ] as SectionButton[];

  if ((isOptimizer.value || isHeuristic.value) && !isProcessChain.value) {
    buttons.push({
      id: 'unconstrained',
      title: isHeuristic.value ? t('planCalculation') : t('unconstrained'),
      subtitle: isHeuristic.value ? t('planCalculationSummary') : t('unconstrainedSubtitle'),
      requiredEdition: isOptimizer.value ? 'Pro / Enterprise' : undefined,
    });
  }

  if (isOptimizer.value) {
    buttons.push({
      id: 'optimizer',
      title: t('objective'),
      subtitle: t('objectiveSubtitle'),
    });
  }

  buttons.push(
    { id: 'replenishment', title: t('replenishment'), subtitle: t('replenishmentSubtitle') },
    {
      id: 'demand',
      title: t('demand'),
      subtitle: t('demandSubtitle'),
      requiredEdition: 'Pro / Enterprise',
    },
  );

  if (!isProcessChain.value) {
    buttons.push({ id: 'constraints', title: t('constraintsShort'), subtitle: t('constraintsSubtitle') });
    buttons.push({
      id: 'resources',
      title: t('resources'),
      subtitle: t('resourcesSubtitle'),
      requiredEdition: 'Pro / Enterprise',
    });
  }

  if (isOptimizer.value && !isProcessChain.value) {
    buttons.push({ id: 'costs', title: t('costs'), subtitle: t('costsSubtitle') });
    buttons.push({ id: 'penalties', title: t('fairShareShort'), subtitle: t('fairShareSubtitle') });
  }

  buttons.push({
    id: 'operations',
    title: isProcessChain.value ? t('processChainShort') : t('transactionalData'),
    subtitle: isProcessChain.value ? t('stepsOrchestration') : t('orderStockInputs'),
  });

  if (!isProcessChain.value) {
    buttons.push({
      id: 'location',
      title: t('locationLevel'),
      subtitle: t('locationOverrides'),
      requiredEdition: 'Pro / Enterprise',
    });
  }

  return buttons;
});

watch(
  sectionButtons,
  (buttons) => {
    if (!buttons.some((button) => button.id === selectedSection.value)) {
      selectedSection.value = buttons[0]?.id ?? 'general';
    }
  },
  { immediate: true },
);

const summaryCards = computed<SummaryCard[]>(() => {
  if (!current.value) return [];

  const profileCard: SummaryCard = {
    title: t('profile'),
    headline: current.value.description || current.value.id,
    subline: current.value.description && current.value.description !== current.value.id ? current.value.id : undefined,
    pills: [],
  };

  const modelCard: SummaryCard = {
    title: t('modelSummary'),
    pills: isProcessChain.value
      ? [
          { label: t('processChainShort'), tone: 'warning' },
          { label: t(processChainRows.value.length === 1 ? 'stepCountOne' : 'stepCountMany', { count: processChainRows.value.length }), tone: 'info' },
        ]
      : isOptimizer.value
        ? [
            { label: t('optimizer'), tone: 'info' },
            { label: optimizerStructureLabel.value, tone: optimizerStructureTone.value },
            ...(current.value.enableLineSequencing ? [{ label: t('lineSequencingSummary'), tone: 'warning' as const }] : []),
            ...(current.value.enableGreenfield ? [{ label: 'Greenfield', tone: 'success' as const }] : []),
            ...(salesComponentSummaryLabel.value ? [{ label: salesComponentSummaryLabel.value }] : []),
          ]
        : [
            { label: t('heuristic'), tone: 'info' },
            { label: current.value.targetStockModel ? enumOptions([current.value.targetStockModel])[0].label : t('targetStockOpen') },
          ],
  };

  const scopeCard: SummaryCard = {
    title: t('scopeSummary'),
    pills: [
      { label: current.value.calendarProfileId || t('calendarRequired'), tone: 'default' as const },
      {
        label: isProcessChain.value ? t(processChainRows.value.length === 1 ? 'stepCountOne' : 'stepCountMany', { count: processChainRows.value.length }) : t(locationRows.value.length === 1 ? 'locationOverrideOne' : 'locationOverrideMany', { count: locationRows.value.length }),
        tone: 'info',
      },
      ...(!isProcessChain.value ? [{ label: t(enabledConstraintCount.value === 1 ? 'constraintCountOne' : 'constraintCountMany', { count: enabledConstraintCount.value }), tone: 'default' as const }] : []),
      ...(hardOccupationResourceCount.value ? [{ label: t(hardOccupationResourceCount.value === 1 ? 'resourceTargetOne' : 'resourceTargetMany', { count: hardOccupationResourceCount.value }), tone: 'warning' as const }] : []),
      ...(isOptimizer.value && !isProcessChain.value ? [{ label: t(enabledCostCount.value === 1 ? 'costCountOne' : 'costCountMany', { count: enabledCostCount.value }), tone: 'default' as const }] : []),
      ...(current.value.generatePL ? [{ label: t('pnlEnabled'), tone: 'success' as const }] : []),
    ],
  };

  return [profileCard, modelCard, scopeCard];
});

const isNewLocationOverride = computed(() => {
  if (!selectedLocationOverride.value?.locationId) return true;
  return !locationRows.value.some((row) => row.locationId === selectedLocationOverride.value?.locationId);
});

const showCustomerOrderHorizon = computed(() =>
  current.value?.customerOrdersAndForecastReconciliationModelForProjectedInventory === 'Client Orders over fixed Horizon'
  || current.value?.customerOrdersAndForecastReconciliationModelForSafetyStock === 'Client Orders over fixed Horizon',
);

function isDemandModelUsingDemandPlanAndOrders(model?: string | null) {
  return model === 'Demand Plan + Client Orders';
}

const showDemandImpactCoefficients = computed(() =>
  isDemandModelUsingDemandPlanAndOrders(current.value?.customerOrdersAndForecastReconciliationModelForProjectedInventory)
  || isDemandModelUsingDemandPlanAndOrders(current.value?.customerOrdersAndForecastReconciliationModelForSafetyStock),
);

const showUnconstrainedSettings = computed(() => isOptimizer.value && Boolean(current.value?.generateUnconstrainedPlan));
const showUnconstrainedProductionRelaxation = computed(() =>
  showUnconstrainedSettings.value && Boolean(current.value?.considerProductionConstraints),
);
const showUnconstrainedStorageRelaxation = computed(() =>
  showUnconstrainedSettings.value && Boolean(current.value?.considerStorageConstraints),
);
const showUnconstrainedInboundRelaxation = computed(() =>
  showUnconstrainedSettings.value && Boolean(current.value?.considerInboundConstraints),
);
const showUnconstrainedOutboundRelaxation = computed(() =>
  showUnconstrainedSettings.value && Boolean(current.value?.considerOutboundConstraints),
);

watch(
  () => [current.value?.enableLineSequencing, current.value?.enableGreenfield] as const,
  ([enableLineSequencing, enableGreenfield]) => {
    if (current.value && (enableLineSequencing || enableGreenfield)) {
      current.value.optimizationModelType = 'Integer / Combinatorial';
    }
  },
);

watch(
  () => current.value?.executionModel,
  (executionModel) => {
    if (current.value && executionModel !== 'Optimizer') {
      current.value.enableLineSequencing = false;
      current.value.enableGreenfield = false;
      current.value.considerBudgetForGreenfieldLocationActivation = false;
    }
  },
);

function pillClasses(tone: PillTone = 'default') {
  if (tone === 'success') {
    return 'border-[color:rgb(31_135_93_/_0.28)] bg-[color:rgb(31_135_93_/_0.10)] text-[color:rgb(22_98_65)]';
  }
  if (tone === 'warning') {
    return 'border-[color:rgb(181_125_20_/_0.3)] bg-[color:rgb(211_155_42_/_0.11)] text-[color:rgb(130_84_7)]';
  }
  if (tone === 'info') {
    return 'border-[color:rgb(75_124_255_/_0.28)] bg-[color:rgb(75_124_255_/_0.10)] text-[color:rgb(33_71_160)]';
  }
  return 'border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-elevated)] text-[color:var(--ofx-text-muted)]';
}

function getBooleanValue(source: Record<string, unknown> | null | undefined, key: string) {
  return Boolean(source?.[key]);
}

function setBooleanValue(source: Record<string, unknown> | null | undefined, key: string, value: boolean) {
  if (!source) return;
  source[key] = value;
}

async function loadPage() {
  isLoading.value = true;
  try {
    const [profileData, locationData, productionResourceData, pf, dm, ssm, ip, tsc, lc, uoms, calendarList] = await Promise.all([
      fetchSupplyExecutionProfiles(),
      fetchLocations(),
      fetchProductionResources(),
      fetchProductFilters(),
      fetchDemandPrioritizationModels(),
      fetchSafetyStockPrioritizationModels(),
      fetchInventoryPolicies(),
      fetchTemporalSplitCurves(),
      fetchLogisticsCostCurves(),
      fetchUomIds(),
      fetchCalendarProfiles(),
    ]);
    calendars.value = calendarList;
    profiles.value = profileData;
    locations.value = locationData;
    productionResources.value = productionResourceData;
    productFilters.value = pf;
    demandModels.value = dm;
    safetyStockModels.value = ssm;
    inventoryPolicies.value = ip;
    temporalSplitCurves.value = tsc;
    logisticsCurves.value = lc;
    uomIds.value = uoms;
    loadError.value = null;
  } catch (error) {
    // Keep server diagnostics in the console; SQL and stack traces are not
    // actionable in the customer-facing notification.
    console.error('Unable to load supply execution profiles and related options.', error);
    loadError.value = error instanceof ApiError && error.status >= 500
      ? 'The server could not load the profiles. Please try again or contact support.'
      : error instanceof Error ? error.message : String(error);
    notifications.push({
      tone: 'error', title: t('loadProfilesCalendars'),
      description: loadError.value,
    });
  } finally {
    isLoading.value = false;
  }
}

async function selectProfile(profileId: string, shouldResetSection = true) {
  selectedProfileId.value = profileId;
  if (shouldResetSection) {
    selectedSection.value = 'general';
  }
  const profile = profiles.value.find((item) => item.id === profileId);
  draft.value = profile ? cloneProfile(profile) : null;

  if (!draft.value) {
    locationRows.value = [];
    processChainRows.value = [];
    selectedLocationOverride.value = null;
    selectedLocationOverrideIds.value = [];
    selectedProcessChainStep.value = null;
    return;
  }

  const [locationsData, steps] = await Promise.all([
    fetchSupplyExecutionProfileLocations(profileId).catch(() => []),
    fetchSupplyExecutionProfileProcessChainSteps(profileId).catch(() => []),
  ]);
  locationRows.value = locationsData;
  processChainRows.value = steps;
  selectedLocationOverride.value = null;
  selectedLocationOverrideIds.value = [];
  selectedProcessChainStep.value = null;
}

async function handleSave() {
  if (!current.value) return;

  const cpSatContinuousVariableScale = Number(current.value.cpSatContinuousVariableScale);
  if (!Number.isInteger(cpSatContinuousVariableScale)
      || cpSatContinuousVariableScale < MINIMUM_CP_SAT_CONTINUOUS_VARIABLE_SCALE
      || cpSatContinuousVariableScale > MAXIMUM_CP_SAT_CONTINUOUS_VARIABLE_SCALE) {
    notifications.push({
      tone: 'error',
      title: t('invalidPrecision'),
      description: t('precisionRange', { min: MINIMUM_CP_SAT_CONTINUOUS_VARIABLE_SCALE.toLocaleString(locale.value), max: MAXIMUM_CP_SAT_CONTINUOUS_VARIABLE_SCALE.toLocaleString(locale.value) }),
    });
    return;
  }

  isSaving.value = true;
  try {
    const payload = {
      ...current.value,
      productFilterId: nullableString(current.value.productFilterId),
      customerDemandPrioritizationModelId: nullableString(current.value.customerDemandPrioritizationModelId),
      safetyStockPrioritizationModelId: nullableString(current.value.safetyStockPrioritizationModelId),
      optimizationModelType: optimizerCapabilitiesEnabled.value
        ? 'Integer / Combinatorial'
        : nullableString(current.value.optimizationModelType),
      cpSatContinuousVariableScale,
      enableLineSequencing: isOptimizer.value ? current.value.enableLineSequencing ?? false : false,
      enableGreenfield: isOptimizer.value ? current.value.enableGreenfield ?? false : false,
      enableGreenfieldBrownfield: undefined,
      aiOptimizer: undefined,
      generateProductionScheduling: undefined,
      optimizationUom: nullableString(current.value.optimizationUom),
      unmetDemandPenalizationAsUnitImpactUomId: nullableString(current.value.unmetDemandPenalizationAsUnitImpactUomId),
      logisticsCostCurvesId: nullableString(current.value.logisticsCostCurvesId),
      consolidateClientDemandOnInternalLocations: current.value.consolidateClientDemand ?? false,
      heuristicUnconstrainedPlanCapacityLeveling:
        current.value.heuristicUnconstrainedPlanCapacityLeveling ?? false,
      productionResourceConfigurationSet: payloadProductionResourceConfigurations(current.value.productionResourceConfigurationSet),
      increaseMetDemandImpactInEarlierPeriods: undefined,
      maximumPercentageIncreaseMetDemandImpactAtFirstPeriod: undefined,
      metDemandTemporalImpactDecayModel: undefined,
      metDemandTemporalImpactExponentialDecayFactor: undefined,
      metDemandTemporalImpactMinimumMultiplier: undefined,
    } as ProfileDraft;
    await saveSupplyExecutionProfile(payload);
    const persistedProfiles = await fetchSupplyExecutionProfiles();
    const persistedProfile = persistedProfiles.find((item) => item.id === payload.id);
    if (!persistedProfile) {
      throw new Error(`Saved execution profile ${payload.id} was not returned by the backend.`);
    }
    profiles.value = persistedProfiles;
    await selectProfile(persistedProfile.id, false);
    notifications.push({
      tone: 'success',
      title: t('savedProfile'),
      description: t('savedSuccessfully', { id: persistedProfile.id }),
    });
  } catch {
    notifications.push({
      tone: 'error',
      title: t('saveFailed'),
      description: t('updateRejected'),
    });
  } finally {
    isSaving.value = false;
  }
}

/**
 * Opens a copy flow whose destination is always a new identifier, keeping the
 * currently edited execution profile available as the source of truth.
 */
function openCopyProfileDialog() {
  if (!current.value) return;

  copiedProfileId.value = `${current.value.id}_COPY`;
  copiedProfileDescription.value = `Copy of ${current.value.description || current.value.id}`;
  isCopyProfileDialogOpen.value = true;
}

/**
 * Clears only transient copy inputs; it never mutates the selected source.
 */
function closeCopyProfileDialog() {
  isCopyProfileDialogOpen.value = false;
  copiedProfileId.value = '';
  copiedProfileDescription.value = '';
}

/**
 * Copies the profile definition and its profile-owned location and process
 * chain configuration, so the new scenario starts with the same scope.
 */
async function handleCopyProfile() {
  if (!current.value) return;

  const id = copiedProfileId.value.trim();
  if (!id) {
    notifications.push({
      tone: 'error',
      title: t('idRequired'),
      description: t('idRequiredHelp'),
    });
    return;
  }
  if (profiles.value.some((profile) => profile.id === id)) {
    notifications.push({
      tone: 'error',
      title: t('idExists'),
      description: t('idExistsHelp'),
    });
    return;
  }

  const cpSatContinuousVariableScale = Number(current.value.cpSatContinuousVariableScale);
  if (!Number.isInteger(cpSatContinuousVariableScale)
      || cpSatContinuousVariableScale < MINIMUM_CP_SAT_CONTINUOUS_VARIABLE_SCALE
      || cpSatContinuousVariableScale > MAXIMUM_CP_SAT_CONTINUOUS_VARIABLE_SCALE) {
    notifications.push({
      tone: 'error',
      title: t('invalidPrecision'),
      description: t('precisionRange', { min: MINIMUM_CP_SAT_CONTINUOUS_VARIABLE_SCALE.toLocaleString(locale.value), max: MAXIMUM_CP_SAT_CONTINUOUS_VARIABLE_SCALE.toLocaleString(locale.value) }),
    });
    return;
  }

  isCopyingProfile.value = true;
  try {
    const copiedProfile = {
      ...current.value,
      id,
      description: copiedProfileDescription.value.trim() || id,
      productFilterId: nullableString(current.value.productFilterId),
      customerDemandPrioritizationModelId: nullableString(current.value.customerDemandPrioritizationModelId),
      safetyStockPrioritizationModelId: nullableString(current.value.safetyStockPrioritizationModelId),
      optimizationModelType: optimizerCapabilitiesEnabled.value
        ? 'Integer / Combinatorial'
        : nullableString(current.value.optimizationModelType),
      cpSatContinuousVariableScale,
      enableLineSequencing: isOptimizer.value ? current.value.enableLineSequencing ?? false : false,
      enableGreenfield: isOptimizer.value ? current.value.enableGreenfield ?? false : false,
      enableGreenfieldBrownfield: undefined,
      aiOptimizer: undefined,
      generateProductionScheduling: undefined,
      optimizationUom: nullableString(current.value.optimizationUom),
      unmetDemandPenalizationAsUnitImpactUomId: nullableString(current.value.unmetDemandPenalizationAsUnitImpactUomId),
      logisticsCostCurvesId: nullableString(current.value.logisticsCostCurvesId),
      consolidateClientDemandOnInternalLocations: current.value.consolidateClientDemand ?? false,
      heuristicUnconstrainedPlanCapacityLeveling:
        current.value.heuristicUnconstrainedPlanCapacityLeveling ?? false,
      productionResourceConfigurationSet: payloadProductionResourceConfigurations(current.value.productionResourceConfigurationSet),
      increaseMetDemandImpactInEarlierPeriods: undefined,
      maximumPercentageIncreaseMetDemandImpactAtFirstPeriod: undefined,
      metDemandTemporalImpactDecayModel: undefined,
      metDemandTemporalImpactExponentialDecayFactor: undefined,
      metDemandTemporalImpactMinimumMultiplier: undefined,
    } as ProfileDraft;

    await saveSupplyExecutionProfile(copiedProfile);
    if (locationRows.value.length) {
      await saveSupplyExecutionProfileLocations(locationRows.value.map((row) => ({
        ...cloneLocationOverride(row),
        executionProfileId: id,
      })));
    }
    await Promise.all(processChainRows.value.map((step) => saveSupplyExecutionProfileProcessChainStep({
      ...step,
      baseProcessChainExecutionProfileId: id,
    })));

    const persistedProfiles = await fetchSupplyExecutionProfiles();
    const persistedProfile = persistedProfiles.find((profile) => profile.id === id);
    if (!persistedProfile) {
      throw new Error(`Copied execution profile ${id} was not returned by the backend.`);
    }
    profiles.value = persistedProfiles;
    await selectProfile(id);
    closeCopyProfileDialog();
    notifications.push({
      tone: 'success',
      title: t('profileCopied'),
      description: t('copiedSuccessfully', { id }),
    });
  } catch {
    notifications.push({
      tone: 'error',
      title: t('copyFailed'),
      description: t('copyRejected'),
    });
  } finally {
    isCopyingProfile.value = false;
  }
}

async function handleCreateProfile() {
  const id = newProfileId.value.trim();
  const description = newProfileDescription.value.trim();
  if (!id || !description) {
    notifications.push({
      tone: 'info',
      title: t('detailsMissing'),
      description: t('detailsMissingHelp'),
    });
    return;
  }

  isSaving.value = true;
  try {
    await saveSupplyExecutionProfile({
      calendarProfileId: newCalendarProfileId.value,
      id,
      description,
      executionModel: 'Heuristic',
    });
    await loadPage();
    await selectProfile(id);
    newProfileId.value = '';
    newProfileDescription.value = '';
    isCreateProfilePanelOpen.value = false;
    notifications.push({
      tone: 'success',
      title: t('profileCreated'),
      description: t('createdSuccessfully', { id }),
    });
  } catch {
    notifications.push({
      tone: 'error',
      title: t('creationFailed'),
      description: t('creationRejected'),
    });
  } finally {
    isSaving.value = false;
  }
}

function editLocationOverride(row: SupplyExecutionProfileLocation) {
  selectedLocationOverride.value = {
    ...cloneLocationOverride(row),
    executionProfileId: current.value?.id,
  };
  selectedLocationOverrideIds.value = [];
}

function startNewLocationOverride() {
  selectedLocationOverrideIds.value = [];
  selectedLocationOverride.value = {
    locationId: '',
    executionProfileId: current.value?.id,
    alwaysUseDrp: current.value?.alwaysUseDrp ?? false,
    executeSupplyPlan: true,
    generatePlannedInboundOrders: false,
    generatePlannedProductionOrders: false,
    considerProductionConstraints: false,
    considerStorageConstraints: false,
    considerInboundConstraints: false,
    considerOutboundConstraints: false,
    planHorizonInDays: current.value?.planHorizonInDays ?? null,
    greenfieldLocation: false,
    greenfieldLocationActivationCost: null,
  };
}

async function handleSaveLocationOverride() {
  if (!selectedLocationOverride.value?.executionProfileId) return;
  if (isNewLocationOverride.value && selectedLocationOverrideIds.value.length === 0) {
    notifications.push({
      tone: 'error',
      title: t('noLocation'),
      description: t('noLocationHelp'),
    });
    return;
  }
  isSavingLocation.value = true;
  try {
    if (!isNewLocationOverride.value) {
      await saveSupplyExecutionProfileLocation(selectedLocationOverride.value as SupplyExecutionProfileLocation & { executionProfileId: string });

      notifications.push({
        tone: 'success',
        title: t('overrideSaved'),
        description: t('locationUpdated', { id: selectedLocationOverride.value.locationId }),
      });
      await selectProfile(selectedProfileId.value, false);
      return;
    }

    const payloads = selectedLocationOverrideIds.value.map((locationId) => ({
      ...selectedLocationOverride.value,
      locationId,
    })) as Array<SupplyExecutionProfileLocation & { executionProfileId: string }>;

    if (payloads.length === 1) {
      await saveSupplyExecutionProfileLocation(payloads[0]);
    } else {
      await saveSupplyExecutionProfileLocations(payloads);
    }

    notifications.push({
      tone: 'success',
      title: t('overrideSaved'),
      description: t(payloads.length === 1 ? 'locationsUpdatedOne' : 'locationsUpdatedMany', { count: payloads.length }),
    });
    await selectProfile(selectedProfileId.value, false);
  } catch {
    notifications.push({
      tone: 'error',
      title: t('overrideSaveFailed'),
      description: t('overrideSaveRejected'),
    });
  } finally {
    isSavingLocation.value = false;
  }
}

async function handleRemoveLocationOverride(row: SupplyExecutionProfileLocation) {
  if (!current.value?.id || !row.locationId) return;

  isSavingLocation.value = true;
  try {
    await deleteSupplyExecutionProfileLocation({
      executionProfileId: current.value.id,
      locationId: row.locationId,
    });
    notifications.push({
      tone: 'success',
      title: t('overrideRemoved'),
      description: t('locationRemoved', { id: row.locationId }),
    });
    await selectProfile(selectedProfileId.value, false);
  } catch {
    notifications.push({
      tone: 'error',
      title: t('overrideRemoveFailed'),
      description: t('overrideRemoveRejected'),
    });
  } finally {
    isSavingLocation.value = false;
  }
}

function editProcessChainStep(row: SupplyExecutionProfileProcessChainStep) {
  selectedProcessChainStep.value = {
    ...cloneProcessChainStep(row),
    baseProcessChainExecutionProfileId: current.value?.id,
  };
}

function startNewProcessChainStep() {
  const firstReferenced = profiles.value.find((item) => item.executionModel !== 'Process Chain');
  const lastStep = processChainRows.value.length ? processChainRows.value[processChainRows.value.length - 1] : null;
  selectedProcessChainStep.value = {
    step: ((lastStep?.step as number | null | undefined) ?? 0) + 1,
    referencedProcessChainExecutionProfileId: firstReferenced?.id ?? '',
    considerPreviousStepRequisitions: false,
    considerPreviousStepPlannedProductionOrders: false,
    baseProcessChainExecutionProfileId: current.value?.id,
  };
}

async function handleSaveProcessChainStep() {
  if (!selectedProcessChainStep.value?.baseProcessChainExecutionProfileId) return;
  isSavingProcessChain.value = true;
  try {
    await saveSupplyExecutionProfileProcessChainStep(
      selectedProcessChainStep.value as SupplyExecutionProfileProcessChainStep & { baseProcessChainExecutionProfileId: string },
    );
    notifications.push({
      tone: 'success',
      title: t('chainStepSaved'),
      description: t('stepUpdated', { step: selectedProcessChainStep.value.step ?? '-' }),
    });
    await selectProfile(selectedProfileId.value, false);
  } catch {
    notifications.push({
      tone: 'error',
      title: t('chainStepFailed'),
      description: t('chainStepRejected'),
    });
  } finally {
    isSavingProcessChain.value = false;
  }
}

onMounted(loadPage);
</script>

<template>
  <TaskPageLayout>
    <OfxPageHeader
      :eyebrow="t('eyebrow')"
      :title="t('pageTitle')"
    />

    <OfxSectionCard v-if="!loadError" :title="t('profileSelection')">
      <template #actions>
        <div class="flex flex-wrap items-center gap-2">
          <OfxButton :variant="isCreateProfilePanelOpen ? 'secondary' : 'create'" :icon="isCreateProfilePanelOpen ? 'close' : 'new'"
            type="button"
            @click="isCreateProfilePanelOpen = !isCreateProfilePanelOpen"
          >
            {{ isCreateProfilePanelOpen ? t('closeNewProfile') : t('newProfile') }}
          </OfxButton>
          <OfxButton variant="copy" icon="copy"
            type="button"
            :disabled="!current || isSaving || isCopyingProfile"
            @click="openCopyProfileDialog"
          >
            {{ t('copyAction') }}
          </OfxButton>
          <OfxButton variant="primary" icon="save"
            type="button"
            :disabled="!current || isSaving"
            @click="handleSave"
          >
            {{ isSaving ? t('saving') : t('saveProfile') }}
          </OfxButton>
        </div>
      </template>

      <div class="grid gap-4">
        <OfxSelectField
          :label="t('profile')"
          :model-value="selectedProfileId"
          :options="profileOptions"
          :loading="isLoading"
          :loading-label="t('loadingProfiles')"
          @update:model-value="selectProfile($event)"
        />
      </div>

      <div v-if="isCreateProfilePanelOpen" :class="createPanelClass">
        <div class="grid gap-4 md:grid-cols-2">
          <OfxTextField v-model="newProfileId" :label="t('profileId')" placeholder="SNP_EXECUTION_PROFILE_ID" />
          <OfxTextField v-model="newProfileDescription" :label="t('profileDescription')" :placeholder="t('profilePlaceholder')" />
          <OfxSelectField v-model="newCalendarProfileId" :label="t('calendarProfile')" :options="calendarOptions" />
          <div class="flex items-end justify-end">
            <OfxButton variant="create" icon="new"
              type="button"
              :disabled="isSaving"
              @click="handleCreateProfile"
            >
              {{ isSaving ? t('creating') : t('createProfile') }}
            </OfxButton>
          </div>
        </div>
      </div>
    </OfxSectionCard>

    <OfxEmptyState
      v-if="loadError"
      :title="t('loadError')"
      :description="loadError"
    >
      <OfxButton type="button" variant="secondary" :disabled="isLoading" @click="loadPage">
        {{ isLoading ? t('retrying') : t('retry') }}
      </OfxButton>
    </OfxEmptyState>

    <OfxEmptyState
      v-else-if="!current && !isCreateProfilePanelOpen"
      :title="t('selectProfile')"
      :description="t('selectProfileHelp')"
    />

    <div v-else-if="current" class="space-y-6">
      <section class="grid gap-4 xl:grid-cols-3">
        <article
          v-for="card in summaryCards"
          :key="card.title"
          class="rounded-[12px] border border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface)] px-5 py-5 shadow-[var(--ofx-shadow-md)]"
        >
          <div class="text-[11px] uppercase tracking-[0.16em] text-[color:var(--ofx-text-subtle)]">{{ card.title }}</div>
          <div v-if="card.headline" class="mt-4 text-base font-semibold text-[color:var(--ofx-text)]">
            {{ card.headline }}
          </div>
          <div v-if="card.subline" class="mt-1 text-sm text-[color:var(--ofx-text-muted)]">
            {{ card.subline }}
          </div>
          <div v-if="card.pills.length" class="mt-4 flex flex-wrap gap-2">
            <span
              v-for="pill in card.pills"
              :key="pill.label"
              class="rounded-full border px-3 py-1.5 text-xs font-medium tracking-[0.04em]"
              :class="pillClasses(pill.tone)"
            >
              {{ pill.label }}
            </span>
          </div>
        </article>
      </section>

      <section class="rounded-[14px] border border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface)] px-4 py-4 shadow-[var(--ofx-shadow-md)]">
        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <button
            v-for="section in sectionButtons"
            :key="section.id"
            type="button"
            class="rounded-[14px] border px-4 py-4 text-left transition duration-200"
            :class="selectedSection === section.id
              ? 'border-[color:var(--ofx-border-selected)] bg-[color:rgb(75_124_255_/_0.10)] text-[color:var(--ofx-text)] shadow-[0_12px_28px_rgb(33_71_160_/_0.10)]'
              : 'border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-elevated)] text-[color:var(--ofx-text-muted)] hover:border-[color:var(--ofx-border-strong)] hover:bg-[color:var(--ofx-surface)]'"
            @click="selectedSection = section.id"
          >
            <div
              class="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em]"
              :class="selectedSection === section.id ? 'text-[color:var(--ofx-accent)]' : 'text-[color:var(--ofx-text-subtle)]'"
            >
              <span>{{ section.title }}</span>
              <OfxEditionAvailabilityMark
                v-if="section.requiredEdition"
                :edition-label="section.requiredEdition"
                :size="12"
              />
            </div>
            <div
              class="mt-2 text-sm leading-7"
              :class="selectedSection === section.id ? 'text-[color:var(--ofx-text)]' : 'text-[color:var(--ofx-text-muted)]'"
            >
              {{ section.subtitle }}
            </div>
          </button>
        </div>
      </section>

      <section v-if="selectedSection === 'general'" class="grid gap-4 xl:grid-cols-2">
        <OfxSectionCard :title="t('identity')" :description="t('identityHelp')">
          <div class="grid gap-4 md:grid-cols-2">
            <OfxTextField :model-value="current.id" :label="t('profileId')" disabled />
            <OfxTextField v-model="current.description" :label="t('profileDescription')" />
            <OfxSelectField v-if="!isProcessChain" v-model="current.planTypeForWorkVersion" :label="t('workVersion')" :options="workVersionOptions" />
            <OfxSelectField
              v-model="current.productFilterId"
              :label="t('materialFilter')"
              :options="withPlaceholder(t('noFilters'), dtoOptions(productFilters))"
              locked
              locked-label="Pro / Enterprise"
              :help-text="t('proMaterialHelp')"
            />
          </div>
        </OfxSectionCard>

        <OfxSectionCard :title="t('calendar')" :description="t('calendarHelp')">
          <template #actions>
            <RouterLink to="/configuration/calendars" class="text-sm font-medium text-[color:var(--ofx-text)] underline underline-offset-4">{{ t('configureCalendars') }}</RouterLink>
          </template>
          <div class="space-y-4">
            <OfxSelectField v-model="current.calendarProfileId" :label="t('calendarProfile')" :options="calendarOptions" />
            <dl v-if="selectedCalendar" class="grid grid-cols-2 gap-4 rounded-[10px] border border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface)] p-4">
              <div>
                <dt class="text-xs text-[color:var(--ofx-text-muted)]">{{ t('timeBucket') }}</dt>
                <dd class="mt-1 text-sm font-semibold text-[color:var(--ofx-text)]">{{ calendarBucketLabel(selectedCalendar.baseBucketSize, t) }}</dd>
              </div>
              <div>
                <dt class="text-xs text-[color:var(--ofx-text-muted)]">{{ t('planningHorizon') }}</dt>
                <dd class="mt-1 text-sm font-semibold text-[color:var(--ofx-text)]">{{ selectedCalendar.numberOfBasePeriods == null ? t('notConfigured') : t(selectedCalendar.numberOfBasePeriods === 1 ? 'periodCountOne' : 'periodCountMany', { count: selectedCalendar.numberOfBasePeriods }) }}</dd>
              </div>
            </dl>
            <p v-if="!selectedCalendar" class="text-sm text-[color:var(--ofx-text-muted)]">{{ t('selectCalendarHelp') }}</p>
          </div>
        </OfxSectionCard>

        <OfxSectionCard :title="t('engine')" :description="t('engineHelp')">
          <div class="grid gap-4 md:grid-cols-2">
            <OfxSelectField
              v-model="current.executionModel"
              :label="t('engine')"
              :options="executionModelOptions"
              locked
              locked-label="Pro / Enterprise"
              :help-text="t('proEngineHelp')"
            />
            <OfxSelectField
              v-if="isOptimizer"
              v-model="current.optimizationModelType"
              :label="t('optimizationModel')"
              :options="optimizationModelOptions"
              :disabled="optimizerCapabilitiesEnabled"
              :help-text="optimizerCapabilitiesEnabled ? 'The selected capabilities require the Combinatorial Model.' : ''"
            />
            <OfxToggleField v-if="isOptimizer" v-model="current.enableLineSequencing" :label="t('lineSequencing')" />
            <OfxToggleField v-if="isOptimizer" v-model="current.enableGreenfield" :label="t('greenfield')" />
            <OfxTextField v-if="isOptimizer" v-model="current.maximumOptimizerExecutionTime" :label="t('maxTime')" type="number" />
            <div v-if="isCpSat" class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
              <OfxTextField
                v-model="current.cpSatContinuousVariableScale"
                :label="t('quantityScale')"
                type="number"
                :help-text="t('recommendedScale')"
              />
              <button
                type="button"
                class="mt-[29px] inline-flex h-10 w-10 items-center justify-center rounded-full border border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-elevated)] text-sm font-semibold text-[color:var(--ofx-text-muted)] transition hover:border-[color:var(--ofx-border-focus)] hover:text-[color:var(--ofx-text)]"
                :aria-label="t('precisionAria')"
                aria-haspopup="dialog"
                @click="isCpSatPrecisionInfoOpen = true"
              >
                i
              </button>
            </div>
          </div>
        </OfxSectionCard>

        <OfxSectionCard :title="t('outputs')" :description="t('outputsHelp')">
          <div class="grid gap-4">
            <OfxToggleField v-if="isOptimizer" v-model="current.saveOptimizerVariablesAndConstraints" :label="t('saveVariables')" />
            <OfxToggleField v-if="!isProcessChain" v-model="current.saveInventoryPlan" :label="t('saveInventoryPlan')" />
            <OfxToggleField
              v-if="!isProcessChain"
              v-model="current.executeSupplyPlanForAllLocations"
              :label="t('allLocations')"
              locked
              locked-label="Pro / Enterprise"
              :description="t('communityLocationsHelp')"
            />
            <OfxToggleField
              v-model="current.generatePL"
              :label="t('generatePnl')"
              locked
              locked-label="Pro / Enterprise"
            />
            <OfxToggleField
              v-if="isOptimizer && current.enableGreenfield"
              v-model="current.considerBudgetForGreenfieldLocationActivation"
              :label="t('limitBudget')"
            />
            <OfxTextField
              v-if="isOptimizer && current.enableGreenfield && current.considerBudgetForGreenfieldLocationActivation"
              v-model="current.greenfieldLocationActivationBudget"
              :label="t('activationBudget')"
              type="number"
            />
          </div>
        </OfxSectionCard>

      </section>

      <section v-if="selectedSection === 'unconstrained'" class="grid gap-4 xl:grid-cols-2">
        <OfxSectionCard
          v-if="isHeuristic"
          class="xl:col-span-2"
          :title="t('planCalculation')"
          :description="t('planCalculationSummary')"
        >
          <ul class="grid gap-4 lg:grid-cols-3">
            <li
              v-for="calculation in heuristicCalculations"
              :key="calculation.title"
              class="rounded-[14px] border border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-elevated)] p-4"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="text-sm font-semibold text-[color:var(--ofx-text)]">{{ t(calculation.title) }}</h3>
                <span class="rounded-full border px-2.5 py-1 text-xs font-medium" :class="pillClasses('success')">
                  {{ t('active') }}
                </span>
              </div>
              <p class="mt-2 text-sm leading-6 text-[color:var(--ofx-text-muted)]">{{ t(calculation.description) }}</p>
            </li>
          </ul>
          <div class="mt-4 flex items-center gap-2 text-sm text-[color:var(--ofx-text-muted)]">
            <span>{{ t('customizeLeveling') }}</span>
            <OfxEditionAvailabilityMark edition-label="Pro / Enterprise" :size="12" />
          </div>
        </OfxSectionCard>

        <OfxSectionCard
          v-if="isOptimizer"
          :title="t('unconstrained')"
          :description="t('unconstrainedHelp')"
        >
          <OfxToggleField v-model="current.generateUnconstrainedPlan" :label="t('runUnconstrained')" />
        </OfxSectionCard>

        <OfxSectionCard
          v-if="showUnconstrainedProductionRelaxation"
          :title="t('production')"
          :description="t('productionRelaxHelp')"
        >
          <OfxToggleField v-model="current.ignoreProductionConstraintsForUnconstrainedPlan" :label="t('ignoreProduction')" />
        </OfxSectionCard>

        <OfxSectionCard
          v-if="showUnconstrainedStorageRelaxation"
          :title="t('storage')"
          :description="t('storageRelaxHelp')"
        >
          <OfxToggleField v-model="current.ignoreStorageConstraintsForUnconstrainedPlan" :label="t('ignoreStorage')" />
        </OfxSectionCard>

        <OfxSectionCard
          v-if="showUnconstrainedInboundRelaxation"
          :title="t('inbound')"
          :description="t('inboundRelaxHelp')"
        >
          <OfxToggleField v-model="current.ignoreInboundConstraintsForUnconstrainedPlan" :label="t('ignoreInbound')" />
        </OfxSectionCard>

        <OfxSectionCard
          v-if="showUnconstrainedOutboundRelaxation"
          :title="t('outbound')"
          :description="t('outboundRelaxHelp')"
        >
          <OfxToggleField v-model="current.ignoreOutboundConstraintsForUnconstrainedPlan" :label="t('ignoreOutbound')" />
        </OfxSectionCard>

        <OfxSectionCard
          v-if="showUnconstrainedSettings"
          :title="t('leadTime')"
          :description="t('leadTimeHelp')"
        >
          <div class="grid gap-4">
            <OfxToggleField v-model="current.ignoreLeadTimeConstraintsForUnconstrainedPlan" :label="t('reducedLeadTimes')" />
            <div v-if="current.ignoreLeadTimeConstraintsForUnconstrainedPlan" class="grid gap-4 md:grid-cols-2">
              <OfxTextField
                v-model="current.maximumTransferCostImpactForLeadTimeReduction"
                :label="t('transferCostImpact')"
                type="number"
              />
              <OfxTextField
                v-model="current.maximumMaterialObjectiveValueImpactForLeadTimeReduction"
                :label="t('materialValueImpact')"
                type="number"
              />
            </div>
          </div>
        </OfxSectionCard>

        <OfxSectionCard
          v-if="showUnconstrainedSettings"
          :title="t('margin')"
          :description="t('marginHelp')"
        >
          <div class="grid gap-4">
            <OfxToggleField v-model="current.ignoreMarginConstraintsForUnconstrainedPlan" :label="t('increaseDemandValue')" />
            <div v-if="current.ignoreMarginConstraintsForUnconstrainedPlan" class="grid gap-4 md:grid-cols-2">
              <OfxTextField
                v-model="current.metDemandObjectiveValueIncreasePercentage"
                :label="t('objectiveIncrease')"
                type="number"
              />
              <OfxTextField
                v-model="current.minimumMetDemandObjectiveValue"
                :label="t('minimumObjective')"
                type="number"
              />
            </div>
          </div>
        </OfxSectionCard>
      </section>

      <section v-if="selectedSection === 'replenishment'" class="grid gap-4 xl:grid-cols-2">
        <OfxSectionCard :title="t('inventoryPolicy')" :description="t('inventoryPolicyHelp')">
          <div class="grid gap-4">
            <OfxEntityMultiSelect v-model="current.inventoryPolicyIdSet" :label="t('inventoryPolicies')" :options="dtoOptions(inventoryPolicies)" />
            <OfxSelectField v-if="isHeuristic" v-model="current.targetStockModel" :label="t('targetStockModel')" :options="targetStockOptions" />
            <OfxToggleField
              v-model="current.useDemandPlanAverageBeyondHorizon"
              :label="t('useDemandPlanAverageBeyondHorizon')"
              :description="t('safetyStockHorizonHelp')"
            />
          </div>
        </OfxSectionCard>

        <OfxSectionCard :title="t('supplyGeneration')" :description="t('supplyHelp')">
          <div class="grid gap-3">
            <OfxToggleField v-if="!isProcessChain" v-model="current.alwaysUseDrp" :label="t('useDrp')" />
            <OfxToggleField v-if="!isProcessChain" v-model="current.generatePlannedProductionOrders" :label="t('productionOrders')" />
            <OfxToggleField v-if="!isProcessChain" v-model="current.generatePlannedInboundOrders" :label="t('inboundRequisitions')" />
            <OfxToggleField
              v-if="isHeuristic && !current.generatePlannedProductionOrders && current.generatePlannedInboundOrders"
              v-model="current.generatePlannedInboundOrdersWhenProductionIsViable"
              :label="t('inboundWithProduction')"
            />
          </div>
        </OfxSectionCard>

        <OfxSectionCard v-if="isOptimizer && !isProcessChain" :title="t('firmOrders')" :description="t('firmHelp')">
          <OfxTextField
            v-model="current.firmOrderCogsIncentivePercentage"
            :label="t('firmIncentive')"
            format="fraction-percent"
            :help-text="t('cogsFractionHelp')"
          />
        </OfxSectionCard>

        <OfxSectionCard v-if="!isProcessChain" :title="t('transferRounding')" :description="t('transferRoundingHelp')">
          <div class="grid gap-3">
            <OfxToggleField v-model="current.roundRequisitionsByMoqAndLotSize" :label="t('roundTransfers')" />
            <div v-if="current.roundRequisitionsByMoqAndLotSize" class="ml-2 grid gap-3 border-l border-white/8 pl-4">
              <OfxToggleField
                v-model="current.roundRequisitionsByMoqAndLotSizeForAllExpeditionPeriods"
                :label="t('roundAllExpeditions')"
              />
              <OfxTextField
                v-if="!current.roundRequisitionsByMoqAndLotSizeForAllExpeditionPeriods"
                v-model="current.expeditionPeriodsToRoundRequisitionsByMoqAndLotSize"
                :label="t('roundExpeditionCount')"
                type="number"
              />
            </div>
            <OfxToggleField v-if="isOptimizer" v-model="current.roundPlannedPurchaseOrdersByMinimumLotSize" :label="t('roundPurchaseMinimum')" />
            <OfxToggleField
              v-if="isOptimizer"
              v-model="current.allocateTransfersInFleets"
              :label="t('vehicleMultiples')"
            />
          </div>
        </OfxSectionCard>

        <OfxSectionCard v-if="!isProcessChain" :title="t('productionRounding')" :description="t('productionRoundingHelp')">
          <div class="grid gap-3">
            <OfxToggleField v-model="current.roundProductionByMoqAndLotSize" :label="t('roundProduction')" />
            <div v-if="current.roundProductionByMoqAndLotSize" class="ml-2 grid gap-3 border-l border-white/8 pl-4">
              <OfxToggleField
                v-model="current.roundProductionByMoqAndLotSizeForAllPeriods"
                :label="t('allProductionPeriods')"
              />
              <OfxTextField
                v-if="!current.roundProductionByMoqAndLotSizeForAllPeriods"
                v-model="current.periodsToRoundProductionByMoqAndLotSize"
                :label="t('productionPeriods')"
                type="number"
              />
            </div>
          </div>
        </OfxSectionCard>
      </section>

      <section v-if="selectedSection === 'demand'" class="grid gap-4 xl:grid-cols-2">
        <OfxSectionCard :title="t('demandInputs')" :description="t('demandInputsHelp')">
          <div class="grid gap-4 md:grid-cols-2">
            <div class="md:col-span-2">
              <OfxEntityMultiSelect
                v-model="current.temporalSplitCurveIdSet"
                :label="t('splitCurves')"
                :options="dtoOptions(temporalSplitCurves)"
                disabled
                required-edition="Pro / Enterprise"
              />
            </div>
            <OfxSelectField
              v-if="!isProcessChain"
              v-model="current.customerOrdersAndForecastReconciliationModelForProjectedInventory"
              :label="t('inventoryDemandSource')"
              :options="reconciliationOptions"
              locked
              locked-label="Pro / Enterprise"
            />
            <OfxSelectField
              v-if="!isProcessChain"
              v-model="current.customerOrdersAndForecastReconciliationModelForSafetyStock"
              :label="t('safetyDemandSource')"
              :options="reconciliationOptions"
              locked
              locked-label="Pro / Enterprise"
            />
            <OfxTextField
              v-if="!isProcessChain && showCustomerOrderHorizon"
              v-model="current.customerOrderHorizonInDays"
              :label="t('clientOrderHorizon')"
              type="number"
            />
            <OfxTextField
              v-if="!isProcessChain && isOptimizer && showDemandImpactCoefficients"
              v-model="current.demandPlanMetDemandImpactCoefficient"
              :label="t('demandPlanCoefficient')"
              type="number"
            />
            <OfxTextField
              v-if="!isProcessChain && isOptimizer && showDemandImpactCoefficients"
              v-model="current.customerOrderMetDemandImpactCoefficient"
              :label="t('clientOrderCoefficient')"
              type="number"
            />
          </div>
        </OfxSectionCard>

        <OfxSectionCard
          v-if="isOptimizer"
          :title="t('prioritization')"
          :description="t('prioritizationHelp')"
        >
          <div class="grid gap-4 md:grid-cols-2">
            <OfxSelectField
              v-model="current.customerDemandPrioritizationModelId"
              :label="t('customerPriority')"
              :options="withPlaceholder(t('noCustomerModel'), dtoOptions(demandModels))"
              :help-text="t('customerPriorityHelp')"
            />
            <OfxSelectField
              v-model="current.safetyStockPrioritizationModelId"
              :label="t('safetyPriority')"
              :options="withPlaceholder(t('noSafetyModel'), dtoOptions(safetyStockModels))"
              :help-text="t('safetyPriorityHelp')"
            />
          </div>
        </OfxSectionCard>

        <OfxSectionCard v-if="!isProcessChain" :title="t('demandBehavior')" :description="t('demandBehaviorHelp')">
          <div class="grid gap-3">
            <OfxToggleField
              v-model="current.consolidateClientDemand"
              :label="t('consolidateDemand')"
              locked
              locked-label="Pro / Enterprise"
            />
            <OfxSelectField
              v-if="current.consolidateClientDemand"
              v-model="current.demandConsolidationMode"
              :label="t('consolidationMode')"
              :options="demandConsolidationOptions"
              locked
              locked-label="Pro / Enterprise"
            />
            <OfxToggleField
              v-model="current.considerForecastForMto"
              :label="t('forecastMto')"
              locked
              locked-label="Pro / Enterprise"
              :description="t('communityDemandHelp')"
            />
            <OfxToggleField
              v-model="current.allowBacklogCarryOver"
              :label="t('allowBacklog')"
              locked
              locked-label="Pro / Enterprise"
            />
            <OfxToggleField
              v-model="current.forceMakeToOrderModel"
              :label="t('mto')"
              locked
              locked-label="Pro / Enterprise"
            />
            <OfxToggleField
              v-model="current.enableDemandCatchUpFromPastSellout"
              :label="t('demandCatchup')"
              locked
              locked-label="Pro / Enterprise"
            />
          </div>
        </OfxSectionCard>
      </section>

      <section v-if="selectedSection === 'optimizer' && isOptimizer" class="grid gap-4 xl:grid-cols-3">
        <OfxSectionCard v-if="isOptimizer" :title="t('objectiveSales')" :description="t('objectiveSalesHelp')">
          <div class="grid gap-4">
            <OfxSelectField v-model="current.salesMeasure" :label="t('salesComponent')" :options="salesMeasureOptions" />
            <OfxSelectField v-model="current.taxApportionmentModel" :label="t('taxModel')" :options="taxApportionmentOptions" />
            <OfxSelectField
              v-if="current.salesMeasure === 'Quantity'"
              v-model="current.optimizationUom"
              :label="t('optimizationUom')"
              :options="withPlaceholder(t('selectOptimizationUom'), stringOptions(uomIds))"
            />
            <OfxTextField
              v-if="current.salesMeasure === 'Quantity'"
              v-model="current.unitValueByOptimizationUom"
              :label="t('fixedSoldValue')"
              type="number"
            />
          </div>
        </OfxSectionCard>

        <OfxSectionCard
          v-if="isOptimizer && !isProcessChain"
          :title="t('objectiveWeighting')"
          :description="t('objectiveWeightingHelp')"
        >
          <div class="grid gap-4">
            <OfxToggleField
              v-model="current.increaseObjectiveFunctionImpactInEarlierPeriods"
              :label="t('increaseEarlier')"
              :description="t('earlierHelp')"
            />
            <OfxTextField
              v-if="current.increaseObjectiveFunctionImpactInEarlierPeriods"
              v-model="current.maximumPercentageIncreaseObjectiveFunctionImpactAtFirstPeriod"
              :label="t('firstPeriodIncrease')"
              format="fraction-percent"
              :help-text="t('firstPeriodHelp')"
            />
            <OfxSelectField
              v-if="current.increaseObjectiveFunctionImpactInEarlierPeriods"
              v-model="current.objectiveFunctionTemporalImpactDecayModel"
              :label="t('temporalDecay')"
              :options="temporalImpactDecayOptions"
            />
            <OfxTextField
              v-if="current.increaseObjectiveFunctionImpactInEarlierPeriods && current.objectiveFunctionTemporalImpactDecayModel === 'Exponential'"
              v-model="current.objectiveFunctionTemporalImpactExponentialDecayFactor"
              :label="t('decayFactor')"
              type="number"
            />
            <OfxTextField
              v-if="current.increaseObjectiveFunctionImpactInEarlierPeriods && current.objectiveFunctionTemporalImpactDecayModel === 'Exponential'"
              v-model="current.objectiveFunctionTemporalImpactMinimumMultiplier"
              :label="t('minimumTemporal')"
              type="number"
            />
          </div>
        </OfxSectionCard>

      </section>

      <section v-if="selectedSection === 'constraints' && !isProcessChain" class="grid gap-4 xl:grid-cols-2">
        <OfxSectionCard :title="t('constraints')" :description="t('constraintsHelp')">
          <div class="grid gap-4">
            <OfxToggleField v-model="current.considerProductionConstraints" :label="t('considerProduction')" />
            <OfxSelectField
              v-model="current.productiveCapacityType"
              :label="t('capacityType')"
              :options="productiveCapacityOptions"
              locked
              locked-label="Pro / Enterprise"
              :help-text="t('communityCapacityHelp')"
            />
            <OfxSelectField
              v-model="current.logisticsCapacityLevel"
              :label="t('logisticsCapacity')"
              :options="logisticsCapacityOptions"
              locked
              locked-label="Pro / Enterprise"
            />
            <OfxToggleField
              v-model="current.considerStorageConstraints"
              :label="t('considerStorage')"
              locked
              locked-label="Pro / Enterprise"
            />
            <OfxToggleField v-if="isOptimizer" v-model="current.considerInboundConstraints" :label="t('considerInbound')" />
            <OfxToggleField v-if="isOptimizer" v-model="current.considerOutboundConstraints" :label="t('considerOutbound')" />
          </div>
        </OfxSectionCard>

        <OfxSectionCard v-if="isOptimizer" :title="t('stocking')" :description="t('stockingHelp')">
          <div class="grid gap-4">
            <OfxToggleField v-if="isOptimizer && !current.consolidateClientDemand" v-model="current.allowStockAtClients" :label="t('stockClients')" />
            <OfxToggleField v-if="isOptimizer" v-model="current.allowStockAtTransshipmentPoints" :label="t('stockTransshipment')" />
          </div>
        </OfxSectionCard>

        <OfxSectionCard
          v-if="isHeuristic"
          :title="t('diagnostics')"
          :description="t('diagnosticsHelp')"
        >
          <div class="grid gap-3">
            <OfxToggleField
              v-model="current.saveConstraintBacktracking"
              :label="t('generateBacktracking')"
              locked
              locked-label="Pro / Enterprise"
            />
          </div>
        </OfxSectionCard>
      </section>

      <section v-if="selectedSection === 'resources' && !isProcessChain" class="space-y-4">
        <OfxSectionCard
          :title="t('resourceExceptions')"
          :description="t('resourceExceptionsHelp')"
        >
          <template #actions>
            <OfxButton variant="secondary" icon="add"
              type="button"
              disabled
            >
              <span>{{ t('addResourcesAction') }}</span>
              <OfxEditionAvailabilityMark edition-label="Pro / Enterprise" theme-mode="dark" :size="12" />
            </OfxButton>
          </template>

          <div class="mb-4 flex items-center gap-2 text-sm text-[color:var(--ofx-text-muted)]">
            <OfxEditionAvailabilityMark edition-label="Pro / Enterprise" :size="12" />
            <span>{{ t('proResources') }}</span>
          </div>

          <OfxDataTable
            :rows="(current.productionResourceConfigurationSet ?? []) as unknown as Record<string, unknown>[]"
            :columns="productionResourceColumns"
            row-key="productionResourceId"
            :page-size="12"
          >
            <template #cell-activeConfig="{ row }">
              <div class="flex items-center gap-2">
                <input
                  type="checkbox"
                  class="h-4 w-4 rounded border-white/20 bg-transparent accent-[color:var(--ofx-primary)]"
                  :checked="(row as SupplyExecutionProfileProductionResourceConfiguration).active !== false"
                  :aria-label="t('activateResource', { id: (row as SupplyExecutionProfileProductionResourceConfiguration).productionResourceId })"
                  @change="setProductionResourceActive(row as SupplyExecutionProfileProductionResourceConfiguration, ($event.target as HTMLInputElement).checked)"
                />
                <span
                  v-if="(row as SupplyExecutionProfileProductionResourceConfiguration).active === null"
                  class="text-xs text-white/48"
                >
                  {{ t('defaultValue') }}
                </span>
              </div>
            </template>
            <template #cell-hardOccupationRate="{ row }">
              <div class="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  class="h-9 w-28 rounded-[8px] border border-white/10 bg-white/[0.04] px-3 text-sm text-white/86 outline-none transition focus:border-[color:var(--ofx-primary)]"
                  :value="hardOccupationPercent(row as SupplyExecutionProfileProductionResourceConfiguration)"
                  :disabled="(row as SupplyExecutionProfileProductionResourceConfiguration).active === false"
                  :aria-label="t('hardOccupationAria', { id: (row as SupplyExecutionProfileProductionResourceConfiguration).productionResourceId })"
                  @input="setProductionResourceHardOccupationPercent(row as SupplyExecutionProfileProductionResourceConfiguration, ($event.target as HTMLInputElement).value)"
                />
                <span class="text-xs text-white/48">%</span>
              </div>
            </template>
            <template #cell-removeAction="{ row }">
              <OfxButton variant="danger" icon="delete" size="table"
                type="button"
                :aria-label="t('removeException', { id: (row as SupplyExecutionProfileProductionResourceConfiguration).productionResourceId })"
                @click="removeProductionResourceConfiguration(row as SupplyExecutionProfileProductionResourceConfiguration)"
              >
                {{ t('remove') }}
              </OfxButton>
            </template>
          </OfxDataTable>

          <div v-if="isAddingProductionResources" class="mt-4 rounded-[10px] border border-white/10 bg-white/[0.03] p-4">
            <OfxEntityMultiSelect
              v-model="selectedProductionResourceIds"
              :label="t('addResources')"
              :options="availableProductionResourceSelectOptions"
              :placeholder="t('resourcePlaceholder')"
            />
            <div class="mt-4 flex justify-end gap-2 flex-wrap items-center">
              <OfxButton variant="secondary" icon="close"
                type="button"
                @click="isAddingProductionResources = false"
              >
                {{ t('cancel') }}
              </OfxButton>
              <OfxButton variant="create" icon="add"
                type="button"
                :disabled="selectedProductionResourceIds.length === 0"
                @click="addSelectedProductionResources"
              >
                {{ t('addSelectedResources') }}
              </OfxButton>
            </div>
          </div>
        </OfxSectionCard>
      </section>

      <section v-if="selectedSection === 'costs' && isOptimizer && !isProcessChain" class="grid gap-4 xl:grid-cols-3">
        <OfxSectionCard :title="t('workingCapital')" :description="t('workingCapitalHelp')">
          <div class="grid gap-4">
            <OfxToggleField
              v-model="current.estimateUnitCogsForWorkingCapitalAndInventoryPolicy"
              :label="t('estimateCogs')"
            />
            <OfxTextField
              v-model="current.workingCapitalPercentualCost"
              :label="t('annualWorkingCapital')"
              format="fraction-percent"
            />
            <OfxTextField
              v-if="current.safetyStockFairShare === false"
              v-model="current.safetyStockGapPercentualCost"
              :label="t('safetyGapCost')"
              format="fraction-percent"
            />
          </div>
        </OfxSectionCard>

        <OfxSectionCard :title="t('variableFixedCosts')" :description="t('variableFixedHelp')">
          <div class="grid gap-3">
            <OfxToggleField v-model="current.considerSupplierPrices" :label="t('supplierPrices')" />
            <OfxToggleField v-model="current.considerProductionResourceFixedCost" :label="t('fixedProduction')" />
            <OfxToggleField v-model="current.considerProductionCost" :label="t('variableProduction')" />
            <OfxToggleField v-model="current.considerLocationFixedCost" :label="t('fixedLocation')" />
            <OfxToggleField v-model="current.considerStorageCost" :label="t('storageCosts')" />
            <OfxToggleField v-model="current.considerTransferCost" :label="t('transferCosts')" />
          </div>
        </OfxSectionCard>

        <OfxSectionCard :title="t('logisticsTaxes')" :description="t('logisticsTaxesHelp')">
          <div class="grid gap-4">
            <OfxToggleField v-model="current.considerTaxesInTransportationLines" :label="t('transportTaxes')" />
            <OfxToggleField v-model="current.considerInboundOutboundCosts" :label="t('inboundOutboundCosts')" />
            <OfxSelectField
              v-model="current.logisticsCostCurvesId"
              :label="t('logisticsCurves')"
              :options="withPlaceholder(t('noLogisticsCurves'), dtoOptions(logisticsCurves))"
            />
            <OfxToggleField v-if="current.logisticsCostCurvesId" v-model="current.applyFreightCostCurves" :label="t('replaceFreight')" />
            <OfxToggleField v-if="current.logisticsCostCurvesId" v-model="current.applyLocationCostCurves" :label="t('replaceLocation')" />
          </div>
        </OfxSectionCard>
      </section>

      <section v-if="selectedSection === 'penalties' && isOptimizer && !isProcessChain" class="grid gap-4 xl:grid-cols-3">
        <OfxSectionCard :title="t('unmetPenalties')" :description="t('unmetPenaltiesHelp')">
          <div class="grid gap-4">
            <OfxToggleField v-model="current.penalizeUnmetDemand" :label="t('penalizeUnmet')" />
            <OfxTextField
              v-if="current.penalizeUnmetDemand"
              v-model="current.unmetDemandPenalizationAsFractionOfGrossSales"
              :label="t('grossDemandPenalty')"
              format="fraction-percent"
            />
            <OfxTextField
              v-if="current.penalizeUnmetDemand"
              v-model="current.unmetDemandPenalizationAsUnitImpact"
              :label="t('unitDemandPenalty')"
              type="number"
            />
            <OfxSelectField
              v-if="current.penalizeUnmetDemand"
              v-model="current.unmetDemandPenalizationAsUnitImpactUomId"
              :label="t('demandPenaltyUom')"
              :options="withPlaceholder(t('selectImpactUom'), stringOptions(uomIds))"
            />
          </div>
        </OfxSectionCard>

        <OfxSectionCard :title="t('fairShare')" :description="t('fairShareHelp')">
          <div class="grid gap-4">
            <OfxToggleField v-model="current.directDemandFairShare" :label="t('fairShareDemand')" />
            <OfxTextField
              v-if="current.directDemandFairShare"
              v-model="current.numberSegmentsDirectDemandGapLinearization"
              :label="t('demandGapSegments')"
              type="number"
            />
            <OfxTextField
              v-if="current.directDemandFairShare"
              v-model="current.fairShareMaximumPercentagePenaltyUnmetDemand"
              :label="t('maxGapPenalty')"
              format="fraction-percent"
            />
            <OfxToggleField v-model="current.safetyStockFairShare" :label="t('smoothing')" />
            <OfxTextField
              v-if="current.safetyStockFairShare"
              v-model="current.numberSegmentsSafetyStockGapLinearization"
              :label="t('safetyDeviationSegments')"
              type="number"
            />
            <OfxTextField
              v-if="current.safetyStockFairShare"
              v-model="current.fairShareMaximumPercentagePenaltySafetyStockGap"
              :label="t('safetyDeviationPenalty')"
              format="fraction-percent"
            />
          </div>
        </OfxSectionCard>

        <OfxSectionCard :title="t('softTargets')" :description="t('softTargetsHelp')">
          <div class="grid gap-4">
            <OfxTextField
              v-model="current.softTargetMaximumPercentPenalty"
              :label="t('softMaxPenalty')"
              format="fraction-percent"
            />
            <OfxTextField
              v-model="current.softTargetDeviationAmplitudeAsTargetPercent"
              :label="t('softRange')"
              format="fraction-percent"
            />
            <OfxTextField
              v-model="current.softTargetDeviationLinearizationNumberSegments"
              :label="t('softSegments')"
              type="number"
            />
          </div>
        </OfxSectionCard>
      </section>

      <section v-if="selectedSection === 'operations' && !isProcessChain" class="grid gap-4 xl:grid-cols-2">
        <OfxSectionCard
          v-for="group in transactionGroups"
          :key="group.id"
          :title="group.title"
          :description="t('ordersHelp')"
        >
          <div class="grid gap-3">
            <OfxToggleField
              :model-value="getBooleanValue(current, group.backlogKey)"
              :label="t('backlogOrders')"
              locked
              locked-label="Pro / Enterprise"
            />
          <OfxToggleField
            :model-value="getBooleanValue(current, group.futureKey)"
            :label="t('futureOrders')"
            locked
            locked-label="Pro / Enterprise"
          />
          </div>
        </OfxSectionCard>

        <OfxSectionCard :title="t('startingInventory')" :description="t('inventoryStartHelp')">
          <div class="grid gap-3">
            <OfxToggleField v-model="current.considerInitialStock" :label="t('useInitialStock')" />
            <OfxSelectField
              model-value="AGREGADO"
              :label="t('initialStockType')"
              :options="[{ value: 'AGREGADO', label: t('initialStockAggregated') }]"
              disabled
            />
          </div>
        </OfxSectionCard>
      </section>

      <section v-if="selectedSection === 'operations' && isProcessChain" class="space-y-4">
        <OfxSectionCard :title="t('processChain')" :description="t('chainHelp')">
          <template #actions>
            <OfxButton variant="create" icon="new"
              type="button"
              @click="startNewProcessChainStep"
            >
              {{ t('newStep') }}
            </OfxButton>
          </template>

          <OfxDataTable
            :rows="processChainRows as unknown as Record<string, unknown>[]"
            :columns="processChainColumns"
            row-key="step"
            :page-size="8"
          >
            <template #cell-editAction="{ row }">
              <OfxButton variant="secondary" icon="edit" size="table"
                type="button"
                @click="editProcessChainStep(row as SupplyExecutionProfileProcessChainStep)"
              >
                {{ t('edit') }}
              </OfxButton>
            </template>
          </OfxDataTable>
        </OfxSectionCard>

        <OfxSectionCard
          v-if="selectedProcessChainStep"
          :title="selectedProcessChainStep.step ? `Step ${selectedProcessChainStep.step}` : 'New process-chain step'"
          :description="t('chainStepHelp')"
        >
          <div class="grid gap-4 md:grid-cols-2">
            <OfxTextField v-model="selectedProcessChainStep.step" :label="t('step')" type="number" />
            <OfxSelectField
              v-model="selectedProcessChainStep.referencedProcessChainExecutionProfileId"
              :label="t('referencedProfile')"
              :options="withPlaceholder(t('selectReferencedProfile'), processChainReferenceOptions)"
            />
            <OfxToggleField v-model="selectedProcessChainStep.considerPreviousStepRequisitions" :label="t('previousRequisitions')" />
            <OfxToggleField
              v-model="selectedProcessChainStep.considerPreviousStepPlannedProductionOrders"
              :label="t('previousProduction')"
            />
            <div class="md:col-span-2 flex justify-end gap-2 flex-wrap items-center">
              <OfxButton variant="secondary" icon="close"
                type="button"
                @click="selectedProcessChainStep = null"
              >
                {{ t('cancel') }}
              </OfxButton>
              <OfxButton variant="primary" icon="save"
                type="button"
                :disabled="isSavingProcessChain"
                @click="handleSaveProcessChainStep"
              >
                {{ isSavingProcessChain ? t('savingStep') : t('saveStep') }}
              </OfxButton>
            </div>
          </div>
        </OfxSectionCard>
      </section>

      <section v-if="selectedSection === 'location' && !isProcessChain" class="space-y-4">
        <OfxSectionCard :title="t('locationConfig')" :description="t('locationsHelp')">
          <template #actions>
            <OfxButton variant="secondary" icon="new"
              type="button"
              disabled
            >
              <span>{{ t('newLocation') }}</span>
              <OfxEditionAvailabilityMark edition-label="Pro / Enterprise" theme-mode="dark" :size="12" />
            </OfxButton>
          </template>

          <div class="mb-4 flex items-center gap-2 text-sm text-[color:var(--ofx-text-muted)]">
            <OfxEditionAvailabilityMark edition-label="Pro / Enterprise" :size="12" />
            <span>{{ t('proLocations') }}</span>
          </div>

          <OfxDataTable
            :rows="locationRows as unknown as Record<string, unknown>[]"
            :columns="locationColumns"
            row-key="locationId"
            :page-size="10"
          >
            <template #cell-editAction="{ row }">
              <OfxButton variant="secondary" icon="edit" size="table"
                type="button"
                @click="editLocationOverride(row as SupplyExecutionProfileLocation)"
              >
                {{ t('edit') }}
              </OfxButton>
            </template>
            <template #cell-removeAction="{ row }">
              <OfxButton variant="danger" icon="delete" size="table"
                type="button"
                :disabled="isSavingLocation"
                @click="handleRemoveLocationOverride(row as SupplyExecutionProfileLocation)"
              >
                {{ t('remove') }}
              </OfxButton>
            </template>
          </OfxDataTable>
        </OfxSectionCard>

        <OfxSectionCard
          v-if="selectedLocationOverride"
          :title="isNewLocationOverride ? 'Add new locations' : `Location ${selectedLocationOverride.locationId}`"
          :description="t('locationEditHelp')"
        >
          <div class="grid gap-4 md:grid-cols-2">
            <div v-if="isNewLocationOverride" class="md:col-span-2">
              <OfxEntityMultiSelect
                v-model="selectedLocationOverrideIds"
                :label="t('addLocations')"
                :options="availableLocationSelectOptions"
                :placeholder="t('locationPlaceholder')"
              />
            </div>
            <OfxTextField
              v-else
              :model-value="selectedLocationOverride.locationId"
              :label="t('location')"
              locked
              locked-label="Configured"
            />
            <OfxTextField v-model="selectedLocationOverride.planHorizonInDays" :label="t('snpHorizon')" type="number" />
            <OfxTextField v-model="selectedLocationOverride.maximumReplenishmentLeadTimeInDays" :label="t('maxReplenishment')" type="number" />
            <OfxSelectField
              v-model="selectedLocationOverride.productiveCapacityType"
              :label="t('capacityType')"
              :options="productiveCapacityOptions"
            />
            <OfxSelectField
              v-model="selectedLocationOverride.customerOrdersAndForecastReconciliationModelForProjectedInventory"
              :label="t('inventoryDemandSource')"
              :options="reconciliationOptions"
            />
            <OfxSelectField
              v-model="selectedLocationOverride.customerOrdersAndForecastReconciliationModelForSafetyStock"
              :label="t('safetyDemandSource')"
              :options="reconciliationOptions"
            />
            <OfxTextField v-model="selectedLocationOverride.customerOrderHorizonInDays" :label="t('clientOrderHorizon')" type="number" />
            <OfxToggleField v-model="selectedLocationOverride.alwaysUseDrp" :label="t('useDrp')" />
            <OfxToggleField v-model="selectedLocationOverride.executeSupplyPlan" :label="t('executePlan')" />
            <OfxToggleField v-model="selectedLocationOverride.generatePlannedInboundOrders" :label="t('inboundOrders')" />
            <OfxToggleField v-model="selectedLocationOverride.generatePlannedProductionOrders" :label="t('productionOrders')" />
            <OfxToggleField v-model="selectedLocationOverride.considerProductionConstraints" :label="t('considerProduction')" />
            <OfxToggleField v-model="selectedLocationOverride.considerStorageConstraints" :label="t('considerStorage')" />
            <OfxToggleField v-model="selectedLocationOverride.considerInboundConstraints" :label="t('considerInbound')" />
            <OfxToggleField v-model="selectedLocationOverride.considerOutboundConstraints" :label="t('considerOutbound')" />
            <OfxToggleField v-model="selectedLocationOverride.greenfieldLocation" :label="t('isGreenfield')" />
            <OfxTextField
              v-if="selectedLocationOverride.greenfieldLocation"
              v-model="selectedLocationOverride.greenfieldLocationActivationCost"
              :label="t('activationCost')"
              type="number"
            />
            <div class="md:col-span-2 flex justify-end gap-2 flex-wrap items-center">
              <OfxButton variant="secondary" icon="close"
                type="button"
                @click="selectedLocationOverride = null"
              >
                {{ t('cancel') }}
              </OfxButton>
              <OfxButton variant="primary" icon="save"
                type="button"
                :disabled="isSavingLocation"
                @click="handleSaveLocationOverride"
              >
                {{ isSavingLocation ? t('savingLocation') : t('saveLocation') }}
              </OfxButton>
            </div>
          </div>
        </OfxSectionCard>
      </section>
    </div>
  </TaskPageLayout>

  <OfxModalDialog
    :open="isCopyProfileDialogOpen"
    :title="t('copyProfile')"
    :description="current ? `Create a new profile from ${current.id} without changing the source profile.` : ''"
    size="md"
    @close="closeCopyProfileDialog"
  >
    <div class="grid gap-4">
      <OfxTextField
        v-model="copiedProfileId"
        :label="t('newId')"
        placeholder="SNP_NORTHEAST"
        :help-text="t('uniqueId')"
      />
      <OfxTextField
        v-model="copiedProfileDescription"
        :label="t('newDescription')"
        :placeholder="t('copyDescriptionPlaceholder')"
      />
      <p class="text-sm text-[color:var(--ofx-text-muted)]">
        {{ t('copyHelp') }}
      </p>
      <div v-if="isCopyingProfile" class="text-sm text-[color:var(--ofx-text-muted)]">{{ t('copyingProfile') }}</div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-2 flex-wrap items-center">
        <OfxButton variant="secondary" icon="close"
          type="button"
          :disabled="isCopyingProfile"
          @click="closeCopyProfileDialog"
        >
          {{ t('cancel') }}
        </OfxButton>
        <OfxButton variant="copy" icon="copy"
          type="button"
          :disabled="isCopyingProfile"
          @click="handleCopyProfile"
        >
          {{ isCopyingProfile ? t('copying') : t('copyAction') }}
        </OfxButton>
      </div>
    </template>
  </OfxModalDialog>
  <OfxModalDialog
    :open="isCpSatPrecisionInfoOpen"
    :title="t('quantityPrecision')"
    :description="t('precisionHelp')"
    size="md"
    @close="isCpSatPrecisionInfoOpen = false"
  >
    <div class="space-y-4 text-sm leading-6 text-[color:var(--ofx-text-muted)]">
      <p>
        {{ t('precisionIntro') }}
      </p>
      <div class="rounded-[12px] border border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface)] p-4">
        <div class="text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--ofx-text-subtle)]">
          {{ t('currentProfile') }}
        </div>
        <div class="mt-2 text-base font-semibold text-[color:var(--ofx-text)]">
          {{ t('scale') }} {{ currentCpSatContinuousVariableScale.toLocaleString(locale) }}
          → {{ t('resolution') }} {{ currentCpSatResolution.toLocaleString(locale, { maximumFractionDigits: 12 }) }}
        </div>
        <p class="mt-2">
          {{ t('precisionExample') }}
        </p>
      </div>
      <p>
        {{ t('precisionTradeoff') }}
      </p>
      <p>
        {{ t('precisionRecommendation') }}
      </p>
    </div>

    <template #footer>
      <div class="flex justify-end">
        <OfxButton variant="secondary" icon="close"
          type="button"
          @click="isCpSatPrecisionInfoOpen = false"
        >
          {{ t('close') }}
        </OfxButton>
      </div>
    </template>
  </OfxModalDialog>
</template>
