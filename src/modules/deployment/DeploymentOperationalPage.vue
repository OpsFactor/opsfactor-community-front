<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { deploymentMessages } from './deployment-messages';
import { i18n } from '@/app/i18n';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref } from 'vue';
import { OfxPageHeader, OfxSectionCard, TaskPageLayout } from '@opsfactor/front-shell';
import OfxSelectField from '../../components/ofx/forms/OfxSelectField.vue';
import {
  getDeploymentOperationalLine,
  getDeploymentOperationalSelectors,
  updateDeploymentOperationalInbound,
} from './deployment-operational.service';
import { buildDeploymentOperationalUpdate, type DeploymentOperationalLine } from './deployment-operational.types';

const { t } = useI18n({ useScope: 'local', messages: deploymentMessages });

const supplyPlans = ref<Array<{ supplyPlanId: number; description: string | null }>>([]);
const locations = ref<Array<{ id: string; description: string | null; active: boolean | null }>>([]);
const materials = ref<Array<{ id: string; description: string | null; active: boolean | null }>>([]);
const supplyPlanId = ref<number | null>(null);
const originLocationId = ref('');
const destinationLocationId = ref('');
const materialId = ref('');
const deployment = ref<DeploymentOperationalLine | null>(null);
const plannedInboundQuantity = ref<number | null>(null);
const isLoadingSelectors = ref(true);
const isLoadingLine = ref(false);
const isUpdating = ref(false);
const confirmationOpen = ref(false);
const errorMessage = ref<string | null>(null);
const resultMessage = ref<string | null>(null);

/** All four physical selectors are deliberately mandatory before the scoped GET can run. */
const canLoadLine = computed(() => (
  supplyPlanId.value !== null
  && supplyPlanId.value > 0
  && originLocationId.value.length > 0
  && destinationLocationId.value.length > 0
  && materialId.value.length > 0
));

/** Only finite, non-negative quantities may open the command confirmation. */
const canUpdate = computed(() => (
  deployment.value !== null
  && plannedInboundQuantity.value !== null
  && Number.isFinite(plannedInboundQuantity.value)
  && plannedInboundQuantity.value >= 0
));

const activeLocations = computed(() => locations.value.filter((location) => location.active !== false));
const activeMaterials = computed(() => materials.value.filter((material) => material.active !== false));
const supplyPlanOptions = computed(() => [
  { label: t('selectPlan'), value: '' },
  ...supplyPlans.value.map((supplyPlan) => ({ label: supplyPlanLabel(supplyPlan), value: supplyPlan.supplyPlanId })),
]);
const originLocationOptions = computed(() => [
  { label: t('selectOrigin'), value: '' },
  ...activeLocations.value.map((location) => ({ label: optionLabel(location), value: location.id })),
]);
const destinationLocationOptions = computed(() => [
  { label: t('selectDestination'), value: '' },
  ...activeLocations.value.map((location) => ({ label: optionLabel(location), value: location.id })),
]);
const materialOptions = computed(() => [
  { label: t('selectMaterial'), value: '' },
  ...activeMaterials.value.map((material) => ({ label: optionLabel(material), value: material.id })),
]);

function optionLabel(option: { id: string; description: string | null }): string {

  return option.description?.trim() ? `${option.id} — ${option.description}` : option.id;

}

function supplyPlanLabel(supplyPlan: { supplyPlanId: number; description: string | null }): string {

  return supplyPlan.description?.trim()
    ? `#${supplyPlan.supplyPlanId} — ${supplyPlan.description}`
    : t('planNumber', { id: supplyPlan.supplyPlanId });

}

function formatDate(value: string): string {

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(i18n.global.locale.value, { dateStyle: 'medium' }).format(date);

}

function formatDateTime(value: string): string {

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(i18n.global.locale.value, { dateStyle: 'medium', timeStyle: 'short' }).format(date);

}

function formatQuantity(value: number): string {

  return new Intl.NumberFormat(i18n.global.locale.value, { maximumFractionDigits: 4 }).format(value);

}

/** Catalogs only identify the fixed physical route; backend still validates the chosen network route. */
async function loadSelectors(): Promise<void> {

  isLoadingSelectors.value = true;
  errorMessage.value = null;

  try {
    const selectors = await getDeploymentOperationalSelectors();
    supplyPlans.value = selectors.supplyPlans;
    locations.value = selectors.locations;
    materials.value = selectors.materials;
    supplyPlanId.value ??= selectors.supplyPlans[0]?.supplyPlanId ?? null;
    originLocationId.value ||= selectors.locations.find((location) => location.active !== false)?.id ?? '';
    destinationLocationId.value ||= selectors.locations.find((location) => location.active !== false && location.id !== originLocationId.value)?.id ?? '';
    materialId.value ||= selectors.materials.find((material) => material.active !== false)?.id ?? '';
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('selectorsError');
  } finally {
    isLoadingSelectors.value = false;
  }

}

/** Reads the authoritative route snapshot without client-side defaulting or reconciliation. */
async function loadDeployment(): Promise<void> {

  if (!canLoadLine.value || supplyPlanId.value === null) return;

  isLoadingLine.value = true;
  errorMessage.value = null;
  resultMessage.value = null;
  confirmationOpen.value = false;

  try {
    deployment.value = await getDeploymentOperationalLine({
      supplyPlanId: supplyPlanId.value,
      originLocationId: originLocationId.value,
      destinationLocationId: destinationLocationId.value,
      materialId: materialId.value,
    });
    plannedInboundQuantity.value = deployment.value.plannedInboundQuantity;
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('loadError');
  } finally {
    isLoadingLine.value = false;
  }

}

/** Replaces the full route snapshot only after the backend accepts the atomically typed command. */
async function confirmUpdate(): Promise<void> {

  if (!canUpdate.value || supplyPlanId.value === null || plannedInboundQuantity.value === null) return;

  isUpdating.value = true;
  errorMessage.value = null;
  resultMessage.value = null;

  try {
    deployment.value = await updateDeploymentOperationalInbound(buildDeploymentOperationalUpdate({
      supplyPlanId: supplyPlanId.value,
      originLocationId: originLocationId.value,
      destinationLocationId: destinationLocationId.value,
      materialId: materialId.value,
    }, plannedInboundQuantity.value));
    plannedInboundQuantity.value = deployment.value.plannedInboundQuantity;
    confirmationOpen.value = false;
    resultMessage.value = t('updated');
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('updateError');
  } finally {
    isUpdating.value = false;
  }

}

onMounted(loadSelectors);
</script>

<template>
  <TaskPageLayout class="deployment-operational-page">
    <OfxPageHeader :eyebrow="t('eyebrow')" :title="t('title')" :description="t('description')">
      <template #actions><OfxButton variant="secondary" icon="refresh" :disabled="isLoadingSelectors || isLoadingLine || isUpdating" @click="loadSelectors">{{ t('refresh') }}</OfxButton></template>
    </OfxPageHeader>

    <p v-if="resultMessage" class="success-message" role="status">{{ resultMessage }}</p>
    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard class="filters" aria-labelledby="deployment-selection-title">
      <div class="section-header">
        <div>
          <h2 id="deployment-selection-title">{{ t('physicalRoute') }}</h2>
          <p>{{ t('physicalHelp') }}</p>
        </div>
      </div>
      <OfxSelectField v-model.number="supplyPlanId" :label="t('supplyPlan')" :help-text="t('required')" :options="supplyPlanOptions" :disabled="isLoadingSelectors" />
      <OfxSelectField v-model="originLocationId" :label="t('origin')" :help-text="t('required')" :options="originLocationOptions" :disabled="isLoadingSelectors" />
      <OfxSelectField v-model="destinationLocationId" :label="t('destination')" :help-text="t('required')" :options="destinationLocationOptions" :disabled="isLoadingSelectors" />
      <OfxSelectField v-model="materialId" :label="t('material')" :help-text="t('required')" :options="materialOptions" :disabled="isLoadingSelectors" />
      <div class="actions"><OfxButton variant="secondary" icon="open" :disabled="!canLoadLine || isLoadingLine || isUpdating" @click="loadDeployment">{{ isLoadingLine ? t('loading') : t('loadRoute') }}</OfxButton></div>
    </OfxSectionCard>

    <OfxSectionCard v-if="deployment" aria-labelledby="deployment-result-title">
      <div class="section-header"><div><h2 id="deployment-result-title">{{ t('currentRoute') }}</h2><p>{{ t('currentHelp') }}</p></div></div>
      <dl class="details">
        <div><dt>{{ t('material') }}</dt><dd>{{ deployment.materialId }}<span v-if="deployment.materialDescription"> — {{ deployment.materialDescription }}</span></dd></div>
        <div><dt>{{ t('origin') }}</dt><dd>{{ deployment.originLocationId }}</dd></div>
        <div><dt>{{ t('destination') }}</dt><dd>{{ deployment.destinationLocationId }}</dd></div>
        <div><dt>{{ t('periodEnd') }}</dt><dd>{{ formatDateTime(deployment.currentPeriodEndDate) }}</dd></div>
        <div><dt>{{ t('leadTime') }}</dt><dd>{{ t(deployment.leadTimeDays === 1 ? 'oneDay' : 'manyDays', { count: deployment.leadTimeDays }) }}</dd></div>
        <div><dt>{{ t('receipt') }}</dt><dd>{{ formatDate(deployment.expectedReceiptDate) }}</dd></div>
        <div><dt>{{ t('unit') }}</dt><dd>{{ deployment.unitOfMeasureId }}</dd></div>
        <div><dt>{{ t('currentInbound') }}</dt><dd>{{ formatQuantity(deployment.plannedInboundQuantity) }}</dd></div>
      </dl>
      <label class="quantity-input">{{ t('inboundQuantity') }} <small>must be zero or greater; {{ deployment.unitOfMeasureId }}</small><input v-model.number="plannedInboundQuantity" type="number" min="0" step="any" :disabled="isUpdating" /></label>
      <p v-if="plannedInboundQuantity !== null && !canUpdate" class="validation-message">{{ t('invalidQuantity') }}</p>
      <div class="actions"><OfxButton variant="primary" icon="save" :disabled="!canUpdate || isUpdating" @click="confirmationOpen = true">{{ t('updateInbound') }}</OfxButton></div>
    </OfxSectionCard>

    <OfxSectionCard v-if="confirmationOpen && deployment" class="confirmation" role="dialog" aria-modal="true" aria-labelledby="deployment-confirmation-title">
      <h2 id="deployment-confirmation-title">{{ t('confirmTitle') }}</h2>
      <p>{{ t('confirmDescription', { origin: originLocationId, destination: destinationLocationId, material: materialId }) }}</p>
      <p class="muted">{{ t('newQuantity') }}: {{ plannedInboundQuantity === null ? '—' : formatQuantity(plannedInboundQuantity) }} {{ deployment.unitOfMeasureId }}</p>
      <div class="actions">
        <OfxButton variant="secondary" icon="close" :disabled="isUpdating" @click="confirmationOpen = false">{{ t('cancel') }}</OfxButton>
        <OfxButton variant="primary" icon="save" :disabled="!canUpdate || isUpdating" @click="confirmUpdate">{{ isUpdating ? t('updating') : t('confirm') }}</OfxButton>
      </div>
    </OfxSectionCard>
  </TaskPageLayout>
</template>

<style scoped>
.section-header, .actions { display: flex; align-items: end; gap: 1rem; justify-content: space-between; }.section-header h2 { margin: .25rem 0; }.actions { flex-wrap: wrap; }.filters { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); }.filters .section-header, .filters .actions { grid-column: 1 / -1; }.filters label, .quantity-input { display: grid; gap: .35rem; font-size: .85rem; font-weight: 700; }.filters select, .quantity-input input { min-height: 2.5rem; border: 1px solid var(--ofx-border); border-radius: .5rem; background: var(--ofx-surface); color: var(--ofx-text); padding: .55rem; }.details { display: grid; gap: .75rem; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); margin: 1rem 0 1.5rem; }.details div { border: 1px solid var(--ofx-border); border-radius: .5rem; padding: .7rem; }.details dt, .muted, .section-header p, .filters small, .quantity-input small { color: var(--ofx-text-muted); }.details dt { font-size: .75rem; text-transform: uppercase; }.details dd { margin: .25rem 0 0; font-weight: 700; }.quantity-input { max-width: 22rem; margin-bottom: 1rem; }.error, .validation-message { color: var(--ofx-text-danger); }.success-message { border: 1px solid #70b694; border-radius: .5rem; background: #ebf8ef; color: #146c43; padding: .8rem 1rem; }.confirmation { max-width: 42rem; border: 1px solid #f0b7b2; border-radius: 1rem; background: #fff8f7; padding: 1.5rem; }.confirmation h2 { margin-top: 0; }

/* Commands stay together; section headings retain their own spacing. */
.actions { align-items: center; justify-content: flex-end; gap: .5rem; flex-wrap: wrap; }
</style>
