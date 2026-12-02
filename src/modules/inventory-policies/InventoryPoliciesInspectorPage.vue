<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { inventoryPolicyMessages } from './inventory-policy-messages';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref } from 'vue';
import { OfxPageHeader, OfxSectionCard, OfxSelectField, TaskPageLayout } from '@opsfactor/front-shell';
import { httpClient } from '../../services/community-authentication.service';
import {
  communityNamedOptionLabel,
  loadCommunityInventoryPolicies,
  loadCommunityLocations,
  loadCommunityMaterials,
  type CommunityNamedOption,
} from '../../services/community-option-catalog.service';
import { InventoryPoliciesInspectorService } from './inventory-policies.service';
import {
  buildCommunityInventoryPolicyDraft,
  buildCommunityInventoryPolicySaveRequest,
  createCommunityInventoryPolicyRuleDraft,
  type CommunityInventoryPolicy,
  type CommunityInventoryPolicyDraft,
  type CommunityInventoryPolicySaveRequest,
} from './inventory-policies.types';

const { t } = useI18n({ useScope: 'local', messages: inventoryPolicyMessages });

const inventoryPoliciesInspectorService = new InventoryPoliciesInspectorService(httpClient);
const inventoryPolicyId = ref('');
const capturedInventoryPolicyId = ref<string | null>(null);
const inventoryPolicy = ref<CommunityInventoryPolicy | null>(null);
const inventoryPolicyIds = ref<string[]>([]);
const materials = ref<CommunityNamedOption[]>([]);
const locations = ref<CommunityNamedOption[]>([]);
const draft = ref<CommunityInventoryPolicyDraft | null>(null);
const pendingSaveSnapshot = ref<CommunityInventoryPolicySaveRequest | null>(null);
const loading = ref(false);
const loadingOptions = ref(true);
const saving = ref(false);
const editing = ref(false);
const saveConfirmationOpen = ref(false);
const errorMessage = ref<string | null>(null);
const resultMessage = ref<string | null>(null);

const hasSnapshot = computed(() => inventoryPolicy.value !== null);
const isBusy = computed(() => loading.value || saving.value);
const inventoryPolicyOptions = computed(() => inventoryPolicyIds.value.map((policyId) => ({ label: policyId, value: policyId })));
const materialOptions = computed(() => [
  { label: t('selectMaterial'), value: '' },
  ...materials.value.map((material) => ({ label: communityNamedOptionLabel(material), value: material.id })),
]);
const locationOptions = computed(() => [
  { label: t('selectLocation'), value: '' },
  ...locations.value.map((location) => ({ label: communityNamedOptionLabel(location), value: location.id })),
]);
const replenishmentModelOptions = [
  { label: 'DRP', value: 'DRP' },
  { label: 'KANBAN', value: 'KANBAN' },
];
const operationalModelOptions = [
  { label: 'MTS', value: 'MTS' },
  { label: 'MTO', value: 'MTO' },
];
const safetyStockCalculationOptions = computed(() => [
  { label: t('days'), value: 'DAYS' },
  { label: t('quantity'), value: 'QUANTITY' },
]);

function formatValue(value: string | number | null | undefined): string {

  return value === null || value === undefined || value === '' ? 'Not informed' : String(value);

}

/** Captures a policy only after the user supplies its functional identifier. */
async function loadInventoryPolicy(): Promise<void> {

  const requestedInventoryPolicyId = inventoryPolicyId.value.trim();
  if (requestedInventoryPolicyId.length === 0) {
    errorMessage.value = t('idRequired');
    return;
  }
  if (isBusy.value || editing.value || capturedInventoryPolicyId.value === requestedInventoryPolicyId) {
    return;
  }

  loading.value = true;
  errorMessage.value = null;
  resultMessage.value = null;
  inventoryPolicy.value = null;
  try {
    const loadedInventoryPolicy = await inventoryPoliciesInspectorService.getPolicy(requestedInventoryPolicyId);
    inventoryPolicy.value = loadedInventoryPolicy;
    capturedInventoryPolicyId.value = loadedInventoryPolicy.id;
    inventoryPolicyId.value = loadedInventoryPolicy.id;
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('loadError');
  } finally {
    loading.value = false;
  }

}

/** Begins an independent draft; the read snapshot stays unchanged until POST plus GET succeed. */
function startEditing(): void {

  if (inventoryPolicy.value === null || isBusy.value) {
    return;
  }

  draft.value = buildCommunityInventoryPolicyDraft(inventoryPolicy.value);
  editing.value = true;
  errorMessage.value = null;
  resultMessage.value = null;

}

/** Discards only browser draft state and never sends a partial policy update. */
function cancelEditing(): void {

  if (isBusy.value) {
    return;
  }

  draft.value = null;
  pendingSaveSnapshot.value = null;
  saveConfirmationOpen.value = false;
  editing.value = false;
  errorMessage.value = null;

}

/** Adds a completely blank rule rather than looking up or inferring a material/location pair. */
function addRule(): void {

  if (draft.value === null || isBusy.value || saveConfirmationOpen.value) {
    return;
  }

  draft.value.materialLocationList.push(createCommunityInventoryPolicyRuleDraft());

}

/** Removes one rule from the replacement snapshot only after an explicit editing action. */
function removeRule(index: number): void {

  if (draft.value === null || isBusy.value || saveConfirmationOpen.value) {
    return;
  }

  draft.value.materialLocationList.splice(index, 1);

}

/** Validates the complete local snapshot before displaying the destructive replacement confirmation. */
function requestSaveConfirmation(): void {

  if (draft.value === null || isBusy.value) {
    return;
  }

  try {
    pendingSaveSnapshot.value = buildCommunityInventoryPolicySaveRequest(draft.value);
    errorMessage.value = null;
    saveConfirmationOpen.value = true;
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('prepareError');
  }

}

/** Closes the confirmation without changing the draft or its persisted policy. */
function cancelSaveConfirmation(): void {

  if (saving.value) {
    return;
  }

  pendingSaveSnapshot.value = null;
  saveConfirmationOpen.value = false;

}

/**
 * Posts exactly the confirmed replacement snapshot once and then reloads the
 * same policy by GET. No global catalog, optimistic merge, retry or polling
 * is used after the backend's transactional replacement.
 */
async function confirmSave(): Promise<void> {

  const snapshot = pendingSaveSnapshot.value;
  if (snapshot === null || isBusy.value) {
    return;
  }

  saving.value = true;
  errorMessage.value = null;
  resultMessage.value = null;
  try {
    const response = await inventoryPoliciesInspectorService.savePolicy(snapshot);
    resultMessage.value = response.trim() || t('saved');
    editing.value = false;
    draft.value = null;
    pendingSaveSnapshot.value = null;
    saveConfirmationOpen.value = false;
    await reloadCapturedInventoryPolicy(snapshot.id);
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('saveError');
  } finally {
    saving.value = false;
  }

}

/** Reloads only the same policy after a successful save to replace the browser snapshot authoritatively. */
async function reloadCapturedInventoryPolicy(policyId: string): Promise<void> {

  loading.value = true;
  try {
    const loadedInventoryPolicy = await inventoryPoliciesInspectorService.getPolicy(policyId);
    inventoryPolicy.value = loadedInventoryPolicy;
    capturedInventoryPolicyId.value = loadedInventoryPolicy.id;
    inventoryPolicyId.value = loadedInventoryPolicy.id;
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('reloadError');
  } finally {
    loading.value = false;
  }

}

/** Loads every persisted selector used by the policy and its material/location rules. */
onMounted(async () => {

  try {
    const [loadedInventoryPolicies, loadedMaterials, loadedLocations] = await Promise.all([
      loadCommunityInventoryPolicies(),
      loadCommunityMaterials(),
      loadCommunityLocations(),
    ]);
    inventoryPolicyIds.value = loadedInventoryPolicies.map((policy) => policy.id);
    materials.value = loadedMaterials;
    locations.value = loadedLocations;
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('selectorsError');
  } finally {
    loadingOptions.value = false;
  }

});
</script>

<template>
  <TaskPageLayout class="inventory-policies-page">
    <OfxPageHeader :eyebrow="t('eyebrow')" :title="t('title')" :description="t('description')" />

    <OfxSectionCard class="boundary-card" :title="t('lookup')">
      <p>{{ t('lookupHelp') }}</p>
      <form class="lookup-form" @submit.prevent="loadInventoryPolicy">
          <div class="lookup-controls">
            <OfxSelectField
              v-model="inventoryPolicyId"
              :label="t('inventoryPolicy')"
              :options="inventoryPolicyOptions"
              :placeholder-label="t('selectPolicy')"
              :disabled="isBusy || editing || loadingOptions"
            />
          <OfxButton variant="secondary" icon="open" type="submit" :disabled="isBusy || editing || loadingOptions">
            {{ loading ? t('loading') : t('load') }}
          </OfxButton>
        </div>
      </form>
      <p class="boundary-note">{{ t('limits') }}</p>
    </OfxSectionCard>

    <p v-if="resultMessage" class="success-message" role="status">{{ resultMessage }}</p>
    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <template v-if="hasSnapshot && inventoryPolicy">
      <div class="snapshot-heading">
        <p class="captured-message" role="status">{{ t('snapshot', { id: capturedInventoryPolicyId }) }}</p>
        <OfxButton variant="secondary" icon="edit" v-if="!editing" type="button" :disabled="isBusy" @click="startEditing">{{ t('editPolicy') }}</OfxButton>
      </div>

      <OfxSectionCard v-if="!editing" class="policy-header">
        <h2>{{ t('header') }}</h2>
        <dl>
          <div><dt>ID</dt><dd>{{ formatValue(inventoryPolicy.id) }}</dd></div>
          <div><dt>{{ t('priority') }}</dt><dd>{{ formatValue(inventoryPolicy.prioridade) }}</dd></div>
          <div><dt>{{ t('effectiveFrom') }}</dt><dd>{{ formatValue(inventoryPolicy.dataHorarioInicio) }}</dd></div>
          <div><dt>{{ t('effectiveUntil') }}</dt><dd>{{ formatValue(inventoryPolicy.dataHorarioFim) }}</dd></div>
        </dl>
      </OfxSectionCard>

      <OfxSectionCard v-if="!editing" class="rules-card">
        <h2>{{ t('rules') }}</h2>
        <p>{{ t('rulesHelp') }}</p>
        <div v-if="inventoryPolicy.materialLocationList.length === 0" class="empty-state">{{ t('noRules') }}</div>
        <div v-else class="table-wrap">
          <table>
            <thead><tr><th>{{ t('material') }}</th><th>{{ t('location') }}</th><th>{{ t('replenishment') }}</th><th>{{ t('operational') }}</th><th>{{ t('calculation') }}</th><th>{{ t('stockTarget') }}</th><th>{{ t('maxStock') }}</th></tr></thead>
            <tbody>
              <tr v-for="rule in inventoryPolicy.materialLocationList" :key="`${rule.materialId ?? ''}-${rule.locationId ?? ''}`">
                <td>{{ formatValue(rule.materialId) }}</td><td>{{ formatValue(rule.locationId) }}</td><td>{{ formatValue(rule.modeloReabastecimento) }}</td><td>{{ formatValue(rule.modeloOperacional) }}</td><td>{{ safetyStockCalculationOptions.find((option) => option.value === rule.calculoSafetyStock)?.label ?? formatValue(rule.calculoSafetyStock) }}</td><td>{{ formatValue(rule.estoqueSegurancaDrpOuTargetKanban) }}</td><td>{{ formatValue(rule.estoqueMaximoDrp) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </OfxSectionCard>

      <OfxSectionCard v-if="editing && draft" class="editor-card" aria-labelledby="inventory-policy-editor-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">{{ t('replacement') }}</p>
            <h2 id="inventory-policy-editor-title">{{ t('editPolicyId', { id: draft.id }) }}</h2>
          </div>
          <p class="replacement-warning">{{ t('replacementWarning') }}</p>
        </div>
        <div class="header-form">
          <label>{{ t('policyId') }} <input :value="draft.id" disabled></label>
          <label>{{ t('priority') }} <input v-model="draft.prioridade" :disabled="isBusy || saveConfirmationOpen" type="number"></label>
          <label>{{ t('effectiveFrom') }} <input v-model="draft.dataHorarioInicio" :disabled="isBusy || saveConfirmationOpen" type="datetime-local"></label>
          <label>{{ t('effectiveUntil') }} <input v-model="draft.dataHorarioFim" :disabled="isBusy || saveConfirmationOpen" type="datetime-local"></label>
        </div>

        <div class="rules-editor-heading">
          <div><h3>{{ t('rules') }}</h3><p>{{ t('chooseRules') }}</p></div>
          <OfxButton variant="create" icon="add" type="button" :disabled="isBusy || saveConfirmationOpen" @click="addRule">{{ t('addRule') }}</OfxButton>
        </div>
        <div v-if="draft.materialLocationList.length === 0" class="empty-state">{{ t('noRemainingRules') }}</div>
        <div v-else class="table-wrap">
          <table class="editor-table">
            <thead><tr><th>{{ t('materialId') }}</th><th>{{ t('locationId') }}</th><th>{{ t('replenishment') }}</th><th>{{ t('operational') }}</th><th>{{ t('calculation') }}</th><th>{{ t('stockTarget') }}</th><th>{{ t('maxStock') }}</th><th><span class="sr-only">{{ t('remove') }}</span></th></tr></thead>
            <tbody>
              <tr v-for="(rule, index) in draft.materialLocationList" :key="index">
                <td><OfxSelectField v-model="rule.materialId" :label="t('material')" :options="materialOptions" :disabled="isBusy || saveConfirmationOpen || loadingOptions" compact /></td>
                <td><OfxSelectField v-model="rule.locationId" :label="t('location')" :options="locationOptions" :disabled="isBusy || saveConfirmationOpen || loadingOptions" compact /></td>
                <td><OfxSelectField v-model="rule.modeloReabastecimento" :label="t('replenishment')" :options="replenishmentModelOptions" :disabled="isBusy || saveConfirmationOpen" :show-placeholder-option="false" compact /></td>
                <td><OfxSelectField v-model="rule.modeloOperacional" :label="t('operational')" :options="operationalModelOptions" :disabled="isBusy || saveConfirmationOpen" :show-placeholder-option="false" compact /></td>
                <td><OfxSelectField v-model="rule.calculoSafetyStock" :label="t('calculation')" :options="safetyStockCalculationOptions" :disabled="isBusy || saveConfirmationOpen" :show-placeholder-option="false" compact /></td>
                <td><input v-model="rule.estoqueSegurancaDrpOuTargetKanban" :disabled="isBusy || saveConfirmationOpen" step="any" type="number"></td>
                <td><input v-model="rule.estoqueMaximoDrp" :disabled="isBusy || saveConfirmationOpen" step="any" type="number"></td>
                <td><OfxButton variant="danger" icon="delete" size="table" type="button" :disabled="isBusy || saveConfirmationOpen" @click="removeRule(index)">{{ t('remove') }}</OfxButton></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="editor-actions">
          <OfxButton variant="secondary" icon="close" type="button" :disabled="isBusy || saveConfirmationOpen" @click="cancelEditing">{{ t('discardDraft') }}</OfxButton>
          <OfxButton variant="primary" icon="save" type="button" :disabled="isBusy || saveConfirmationOpen" @click="requestSaveConfirmation">{{ t('review') }}</OfxButton>
        </div>
      </OfxSectionCard>
    </template>

    <OfxSectionCard v-else-if="!loading" class="empty-state">
      {{ t('selectToInspect') }}
    </OfxSectionCard>

    <OfxSectionCard v-if="saveConfirmationOpen && pendingSaveSnapshot" class="confirmation" role="dialog" aria-modal="true" aria-labelledby="replace-inventory-policy-title">
      <h2 id="replace-inventory-policy-title">{{ t('replaceAll') }}</h2>
      <p>{{ t('confirmReplacement', { id: pendingSaveSnapshot.id, count: pendingSaveSnapshot.materialLocationList.length }) }}</p>
      <p class="replacement-warning">{{ t('confirmWarning') }}</p>
      <div class="editor-actions">
        <OfxButton variant="secondary" icon="close" type="button" :disabled="saving" @click="cancelSaveConfirmation">{{ t('keepEditing') }}</OfxButton>
        <OfxButton variant="danger" icon="save" type="button" :disabled="saving" @click="confirmSave">{{ saving ? t('saving') : t('replaceSnapshot') }}</OfxButton>
      </div>
    </OfxSectionCard>
  </TaskPageLayout>
</template>

<style scoped>
.boundary-card, .policy-header, .rules-card, .editor-card, .confirmation { display: grid; gap: 1rem; margin-bottom: 1rem; }.boundary-card h2, .policy-header h2, .rules-card h2, .editor-card h2, .editor-card h3, .confirmation h2, .boundary-card p, .rules-card p, .editor-card p, .confirmation p { margin: 0; }.lookup-form { display: grid; gap: .45rem; max-width: 38rem; }.lookup-form label, .header-form label { font-weight: 700; }.lookup-controls, .snapshot-heading, .rules-editor-heading, .editor-actions, .section-heading { display: flex; flex-wrap: wrap; gap: .75rem; justify-content: space-between; }.lookup-controls select { border: 1px solid #b8c2d9; border-radius: .5rem; flex: 1 1 16rem; min-width: 0; padding: .65rem .75rem; }.boundary-note, .rules-card p, .empty-state, .rules-editor-heading p { color: var(--ofx-muted); }.captured-message { border-left: 3px solid #70b694; margin: 0; padding-left: .75rem; }.success-message { border: 1px solid #70b694; border-radius: .5rem; background: #ebf8ef; color: #146c43; margin-bottom: 1rem; padding: .8rem 1rem; }.error { color: #b42318; }.policy-header dl, .header-form { display: grid; gap: .75rem; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); margin: 0; }.policy-header dl div { border-left: 3px solid #e7e2ff; padding-left: .75rem; }.policy-header dt { color: var(--ofx-muted); font-size: .78rem; }.policy-header dd { font-weight: 700; margin: .2rem 0 0; overflow-wrap: anywhere; }.header-form label { display: grid; gap: .35rem; font-size: .85rem; }.header-form input, .editor-table input, .editor-table select { border: 1px solid #b8c2d9; border-radius: .4rem; min-width: 8rem; padding: .55rem; width: 100%; }.table-wrap { overflow-x: auto; }table { border-collapse: collapse; min-width: 75rem; width: 100%; }th, td { border-bottom: 1px solid #e2e7f0; padding: .65rem; text-align: left; vertical-align: top; }th { background: #f7f9fc; color: var(--ofx-muted); font-size: .78rem; }td { overflow-wrap: anywhere; }.editor-table { min-width: 105rem; }.editor-table td { min-width: 10rem; }.section-heading, .rules-editor-heading { align-items: start; }.replacement-warning { border-left: 3px solid #f79009; color: #7a4200; max-width: 46rem; padding-left: .75rem; }.confirmation { border: 1px solid #f0b7b2; border-radius: 1rem; background: #fff8f7; max-width: 48rem; padding: 1.5rem; }.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); }.compact-hero { margin-bottom: 1rem; }

.editor-actions { justify-content: flex-end; align-items: center; gap: .5rem; }
</style>
