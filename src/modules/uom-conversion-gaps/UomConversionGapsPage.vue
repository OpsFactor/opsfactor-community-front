<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { uomConversionMessages } from './uom-conversion-messages';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref } from 'vue';
import { OfxPageHeader, OfxSectionCard, TaskPageLayout } from '@opsfactor/front-shell';
import OfxSelectField from '../../components/ofx/forms/OfxSelectField.vue';
import {
  getDemandPlanningUomConversionGaps,
  getDeploymentUomConversionGaps,
  getMaterialUomConversionDetail,
  getSupplyPlanningUomConversionGaps,
  getUomConversionGapSelectors,
} from './uom-conversion-gaps.service';
import {
  getReferencePeriodFormat,
  isValidReferencePeriod,
  type DemandPlanOption,
  type ExecutionProfileOption,
  type SupplyNetworkVersionOption,
  type SupplyPlanOption,
  type UomConversionDetail,
  type UomConversionGap,
  type UomConversionGapMode,
} from './uom-conversion-gaps.types';

const { t } = useI18n({ useScope: 'local', messages: uomConversionMessages });

const mode = ref<UomConversionGapMode>('demand-planning');
const demandPlanningProfiles = ref<ExecutionProfileOption[]>([]);
const supplyPlanningProfiles = ref<ExecutionProfileOption[]>([]);
const supplyNetworkVersions = ref<SupplyNetworkVersionOption[]>([]);
const demandPlans = ref<DemandPlanOption[]>([]);
const supplyPlans = ref<SupplyPlanOption[]>([]);
const demandPlanningExecutionProfileId = ref('');
const demandPlanningReferencePeriod = ref('');
const supplyPlanningExecutionProfileId = ref('');
const supplyPlanningReferencePeriod = ref('');
const supplyPlanningBucketSize = ref('');
const supplyNetworkVersionId = ref('');
const demandPlanId = ref('');
const supplyPlanId = ref('');
const uomConversionGaps = ref<UomConversionGap[] | null>(null);
const selectedGap = ref<UomConversionGap | null>(null);
const conversionDetail = ref<UomConversionDetail | null>(null);
const isLoadingSelectors = ref(true);
const isLoadingDiagnostics = ref(false);
const isLoadingDetail = ref(false);
const errorMessage = ref<string | null>(null);
const detailErrorMessage = ref<string | null>(null);

const selectedDemandPlanningProfile = computed(() => demandPlanningProfiles.value.find(
  (profile) => profile.id === demandPlanningExecutionProfileId.value,
) ?? null);
const demandPlanningReferenceFormat = computed(() => getReferencePeriodFormat(
  selectedDemandPlanningProfile.value?.bucketSize,
));
const demandPlanningReferenceIsValid = computed(() => isValidReferencePeriod(
  demandPlanningReferencePeriod.value,
  selectedDemandPlanningProfile.value?.bucketSize,
));
const supplyPlanningReferenceFormat = computed(() => getReferencePeriodFormat(supplyPlanningBucketSize.value));
const supplyPlanningReferenceIsValid = computed(() => isValidReferencePeriod(
  supplyPlanningReferencePeriod.value,
  supplyPlanningBucketSize.value,
));
const parsedDemandPlanId = computed(() => Number(demandPlanId.value));
const parsedSupplyPlanId = computed(() => Number(supplyPlanId.value));
const canDiagnoseDemandPlanning = computed(() => !isLoadingSelectors.value
  && demandPlanningExecutionProfileId.value.trim().length > 0
  && demandPlanningReferenceIsValid.value);
const canDiagnoseSupplyPlanning = computed(() => !isLoadingSelectors.value
  && supplyPlanningReferenceIsValid.value
  && supplyNetworkVersionId.value.trim().length > 0
  && supplyPlanningExecutionProfileId.value.trim().length > 0
  && Number.isInteger(parsedDemandPlanId.value)
  && parsedDemandPlanId.value > 0);
const canDiagnoseDeployment = computed(() => !isLoadingSelectors.value
  && Number.isInteger(parsedSupplyPlanId.value)
  && parsedSupplyPlanId.value > 0);
const canDiagnose = computed(() => {
  switch (mode.value) {
    case 'demand-planning': return canDiagnoseDemandPlanning.value;
    case 'supply-planning': return canDiagnoseSupplyPlanning.value;
    case 'deployment': return canDiagnoseDeployment.value;
  }
});
const demandPlanningProfileOptions = computed(() => [
  { label: t('selectProfile'), value: '' },
  ...demandPlanningProfiles.value.map((profile) => ({ label: optionLabel(profile, profile.id), value: profile.id })),
]);
const bucketSizeOptions = computed(() => [
  { label: t('selectBucket'), value: '' },
  { label: t('yearly'), value: 'Yearly' },
  { label: t('monthly'), value: 'Monthly' },
  { label: t('weekly'), value: 'Weekly' },
  { label: t('daily'), value: 'Daily' },
]);
const supplyNetworkVersionOptions = computed(() => [
  { label: t('selectNetwork'), value: '' },
  ...supplyNetworkVersions.value.map((version) => ({ label: optionLabel(version, version.id), value: version.id })),
]);
const supplyPlanningProfileOptions = computed(() => [
  { label: t('selectProfile'), value: '' },
  ...supplyPlanningProfiles.value.map((profile) => ({ label: optionLabel(profile, profile.id), value: profile.id })),
]);
const demandPlanOptions = computed(() => [
  { label: t('selectDemandPlan'), value: '' },
  ...demandPlans.value.map((demandPlan) => ({ label: demandPlanLabel(demandPlan), value: String(demandPlan.demandPlanId) })),
]);
const supplyPlanOptions = computed(() => [
  { label: t('selectSupplyPlan'), value: '' },
  ...supplyPlans.value.map((supplyPlan) => ({ label: supplyPlanLabel(supplyPlan), value: String(supplyPlan.supplyPlanId) })),
]);

/** Displays raw backend DTO fields without turning absent values into calculated values. */
function formatRawValue(value: string | number | null | undefined): string {

  return value === null || value === undefined || value === '' ? '—' : String(value);

}

function optionLabel(option: { id?: string; description?: string | null }, id: string): string {

  return option.description?.trim() ? `${option.description} (${id})` : id;

}

function demandPlanLabel(demandPlan: DemandPlanOption): string {

  return demandPlan.description?.trim()
    ? `${demandPlan.description} (${demandPlan.demandPlanId})`
    : String(demandPlan.demandPlanId);

}

function supplyPlanLabel(supplyPlan: SupplyPlanOption): string {

  return supplyPlan.description?.trim()
    ? `${supplyPlan.description} (${supplyPlan.supplyPlanId})`
    : String(supplyPlan.supplyPlanId);

}

/** Drops an old result whenever the diagnostic flow changes; no result is repurposed across modes. */
function selectMode(nextMode: UomConversionGapMode): void {

  mode.value = nextMode;
  uomConversionGaps.value = null;
  selectedGap.value = null;
  conversionDetail.value = null;
  errorMessage.value = null;
  detailErrorMessage.value = null;

}

/** Loads selector catalogs only; diagnostics remain a separate explicit action. */
async function loadSelectors(): Promise<void> {

  isLoadingSelectors.value = true;
  errorMessage.value = null;

  try {
    const selectors = await getUomConversionGapSelectors();
    demandPlanningProfiles.value = selectors.demandPlanningProfiles;
    supplyPlanningProfiles.value = selectors.supplyPlanningProfiles;
    supplyNetworkVersions.value = selectors.supplyNetworkVersions;
    demandPlans.value = selectors.demandPlans;
    supplyPlans.value = selectors.supplyPlans;
    demandPlanningExecutionProfileId.value = selectors.demandPlanningProfiles[0]?.id ?? '';
    supplyPlanningExecutionProfileId.value = selectors.supplyPlanningProfiles[0]?.id ?? '';
    supplyNetworkVersionId.value = selectors.supplyNetworkVersions[0]?.id ?? '';
    demandPlanId.value = selectors.demandPlans[0] ? String(selectors.demandPlans[0].demandPlanId) : '';
    supplyPlanId.value = selectors.supplyPlans[0] ? String(selectors.supplyPlans[0].supplyPlanId) : '';
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('gapSelectorsError');
  } finally {
    isLoadingSelectors.value = false;
  }

}

/** Starts exactly one selected diagnostic. It never derives SNP selectors from a profile or plan. */
async function diagnose(): Promise<void> {

  if (!canDiagnose.value) return;

  isLoadingDiagnostics.value = true;
  errorMessage.value = null;
  detailErrorMessage.value = null;
  selectedGap.value = null;
  conversionDetail.value = null;

  try {
    switch (mode.value) {
      case 'demand-planning':
        uomConversionGaps.value = await getDemandPlanningUomConversionGaps(
          demandPlanningExecutionProfileId.value,
          demandPlanningReferencePeriod.value,
        );
        break;
      case 'supply-planning':
        uomConversionGaps.value = await getSupplyPlanningUomConversionGaps({
          referencePeriod: supplyPlanningReferencePeriod.value,
          bucketSize: supplyPlanningBucketSize.value,
          supplyNetworkVersionId: supplyNetworkVersionId.value,
          supplyPlanningExecutionProfileId: supplyPlanningExecutionProfileId.value,
          demandPlanId: parsedDemandPlanId.value,
        });
        break;
      case 'deployment':
        uomConversionGaps.value = await getDeploymentUomConversionGaps(parsedSupplyPlanId.value);
        break;
    }
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('diagnoseError');
  } finally {
    isLoadingDiagnostics.value = false;
  }

}

/** Opens only the selected material-specific conversion route; global conversion overloads are not used. */
async function openConversionDetail(gap: UomConversionGap): Promise<void> {

  selectedGap.value = gap;
  conversionDetail.value = null;
  detailErrorMessage.value = null;
  isLoadingDetail.value = true;

  try {
    conversionDetail.value = await getMaterialUomConversionDetail(gap);
  } catch (error) {
    detailErrorMessage.value = error instanceof Error ? error.message : t('gapDetailError');
  } finally {
    isLoadingDetail.value = false;
  }

}

function canOpenConversionDetail(gap: UomConversionGap): boolean {

  return Boolean(gap.materialId?.trim() && gap.originUnitOfMeasure?.trim() && gap.targetUnitOfMeasure?.trim());

}

onMounted(loadSelectors);
</script>

<template>
  <TaskPageLayout class="uom-conversion-gaps-page">
    <OfxPageHeader :eyebrow="t('diagnostics')" :title="t('gapsTitle')" :description="t('gapsHelp')" />

    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard aria-labelledby="uom-gap-mode-title">
      <div class="section-header">
        <div>
          <h2 id="uom-gap-mode-title">{{ t('diagnosticFlow') }}</h2>
      <p>{{ t('chooseDiagnostic') }}</p>
        </div>
      </div>
      <div class="mode-buttons" role="group" :aria-label="t('diagnosticFlow')">
        <button :class="{ active: mode === 'demand-planning' }" @click="selectMode('demand-planning')">{{ t('demandPlanning') }}</button>
        <button :class="{ active: mode === 'supply-planning' }" @click="selectMode('supply-planning')">{{ t('supplyPlanning') }}</button>
        <button :class="{ active: mode === 'deployment' }" @click="selectMode('deployment')">{{ t('deployment') }}</button>
      </div>

      <div v-if="mode === 'demand-planning'" class="selector-grid">
        <OfxSelectField v-model="demandPlanningExecutionProfileId" :label="t('demandProfile')" :options="demandPlanningProfileOptions" :disabled="isLoadingSelectors" />
        <label>
          {{ t('referencePeriod') }} <span v-if="demandPlanningReferenceFormat">({{ demandPlanningReferenceFormat }})</span>
          <input v-model="demandPlanningReferencePeriod" :disabled="!demandPlanningReferenceFormat" :placeholder="demandPlanningReferenceFormat ?? t('unsupportedBucket')">
        </label>
      </div>

      <div v-else-if="mode === 'supply-planning'" class="selector-grid">
        <OfxSelectField v-model="supplyPlanningBucketSize" :label="t('bucket')" :options="bucketSizeOptions" />
        <label>
          {{ t('referencePeriod') }} <span v-if="supplyPlanningReferenceFormat">({{ supplyPlanningReferenceFormat }})</span>
          <input v-model="supplyPlanningReferencePeriod" :disabled="!supplyPlanningReferenceFormat" :placeholder="supplyPlanningReferenceFormat ?? t('selectBucket')">
        </label>
        <OfxSelectField v-model="supplyNetworkVersionId" :label="t('networkVersion')" :options="supplyNetworkVersionOptions" :disabled="isLoadingSelectors" />
        <OfxSelectField v-model="supplyPlanningExecutionProfileId" :label="t('supplyProfile')" :options="supplyPlanningProfileOptions" :disabled="isLoadingSelectors" />
        <OfxSelectField v-model="demandPlanId" :label="t('demandPlan')" :options="demandPlanOptions" :disabled="isLoadingSelectors" />
      </div>

      <div v-else class="selector-grid">
        <OfxSelectField v-model="supplyPlanId" :label="t('supplyPlan')" :options="supplyPlanOptions" :disabled="isLoadingSelectors" />
      </div>

      <p v-if="mode === 'supply-planning'" class="muted">{{ t('snpHelp') }}</p>
      <div class="actions">
        <OfxButton variant="primary" icon="run" :disabled="!canDiagnose || isLoadingDiagnostics" @click="diagnose">
          {{ isLoadingDiagnostics ? t('diagnosing') : t('diagnose') }}
        </OfxButton>
      </div>
    </OfxSectionCard>

    <OfxSectionCard v-if="uomConversionGaps !== null" aria-labelledby="uom-gap-result-title">
      <div class="section-header">
        <div>
          <h2 id="uom-gap-result-title">{{ t('missingConversions') }}</h2>
          <p>{{ t('resultsHelp') }}</p>
        </div>
      </div>
      <p v-if="uomConversionGaps.length === 0" class="muted">{{ t('noGaps') }}</p>
      <div v-else class="table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">{{ t('material') }}</th><th scope="col">{{ t('originUom') }}</th><th scope="col">{{ t('targetUom') }}</th>
              <th scope="col">{{ t('reason') }}</th><th scope="col">{{ t('additionalInformation') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(gap, index) in uomConversionGaps" :key="`${gap.materialId ?? 'none'}-${gap.originUnitOfMeasure ?? 'none'}-${gap.targetUnitOfMeasure ?? 'none'}-${index}`">
              <td>{{ formatRawValue(gap.materialId) }}</td><td>{{ formatRawValue(gap.originUnitOfMeasure) }}</td><td>{{ formatRawValue(gap.targetUnitOfMeasure) }}</td>
              <td class="conversion-context">{{ formatRawValue(gap.reason) }}</td>
              <td class="conversion-context">
                <p>{{ formatRawValue(gap.additionalInformation) }}</p>
                <OfxButton variant="secondary" icon="open" size="table" :disabled="!canOpenConversionDetail(gap) || isLoadingDetail" @click="openConversionDetail(gap)">{{ t('viewDetail') }}</OfxButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </OfxSectionCard>

    <OfxSectionCard v-if="selectedGap" class="detail" aria-labelledby="uom-gap-detail-title">
      <div class="section-header">
        <div>
          <p class="eyebrow">{{ t('materialConversion') }}</p>
          <h2 id="uom-gap-detail-title">{{ formatRawValue(selectedGap.materialId) }}: {{ formatRawValue(selectedGap.originUnitOfMeasure) }} → {{ formatRawValue(selectedGap.targetUnitOfMeasure) }}</h2>
        </div>
        <OfxButton variant="secondary" icon="close" @click="selectedGap = null; conversionDetail = null; detailErrorMessage = null">{{ t('close') }}</OfxButton>
      </div>
      <p v-if="isLoadingDetail" class="muted">{{ t('loadingDetail') }}</p>
      <p v-else-if="detailErrorMessage" class="error" role="alert">{{ detailErrorMessage }}</p>
      <dl v-else-if="conversionDetail" class="detail-grid">
        <div><dt>{{ t('material') }}</dt><dd>{{ formatRawValue(conversionDetail.materialId) }}</dd></div>
        <div><dt>{{ t('originUom') }}</dt><dd>{{ formatRawValue(conversionDetail.originUomId) }}</dd></div>
        <div><dt>{{ t('targetUom') }}</dt><dd>{{ formatRawValue(conversionDetail.targetUomId) }}</dd></div>
        <div><dt>{{ t('coefficient') }}</dt><dd>{{ formatRawValue(conversionDetail.conversionCoefficient) }}</dd></div>
        <div class="full"><dt>{{ t('stepByStep') }}</dt><dd>{{ formatRawValue(conversionDetail.stepByStep) }}</dd></div>
      </dl>
    </OfxSectionCard>
  </TaskPageLayout>
</template>

<style scoped>
.section-header, .actions { display: flex; align-items: end; gap: 1rem; justify-content: space-between; }.section-header h2 { margin: .25rem 0; }
.mode-buttons, .actions { display: flex; gap: .6rem; flex-wrap: wrap; }.mode-buttons button { border: 1px solid var(--ofx-border); border-radius: .5rem; background: var(--ofx-surface); color: var(--ofx-text); cursor: pointer; padding: .55rem .8rem; }.mode-buttons button.active { border-color: var(--ofx-accent); background: var(--ofx-accent); color: white; }
.selector-grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); margin-top: 1rem; }.selector-grid label { display: grid; gap: .35rem; font-size: .85rem; font-weight: 700; }.selector-grid select, .selector-grid input { min-height: 2.5rem; border: 1px solid var(--ofx-border); border-radius: .5rem; background: var(--ofx-surface); color: var(--ofx-text); padding: .55rem; }.mode-buttons button:disabled { cursor: not-allowed; opacity: .5; }.actions { margin-top: 1rem; }
.table-scroll { overflow-x: auto; } table { width: 100%; border-collapse: collapse; text-align: left; } th, td { border-top: 1px solid #e2e7f0; padding: .8rem .65rem; vertical-align: top; white-space: nowrap; } thead th { color: var(--ofx-muted); font-size: .75rem; text-transform: uppercase; }
.conversion-context { min-width: 14rem; white-space: normal; overflow-wrap: anywhere; } .conversion-context p { margin: 0 0 .5rem; }
.detail { margin-top: 1rem; }.detail-grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); }.detail-grid .full { grid-column: 1 / -1; }.detail-grid dt { color: var(--ofx-muted); font-size: .75rem; font-weight: 700; text-transform: uppercase; }.detail-grid dd { margin: .35rem 0 0; white-space: pre-wrap; }.muted, .section-header p { color: var(--ofx-muted); }.error { color: #b42318; }

/* Commands stay together; section headings retain their own spacing. */
.actions { align-items: center; justify-content: flex-end; gap: .5rem; flex-wrap: wrap; }
</style>
