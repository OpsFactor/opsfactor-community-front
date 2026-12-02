<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { operationalParameterMessages } from './operational-parameter-messages';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref } from "vue";
import {
  OfxSelectField,
  OfxPageHeader,
  OfxSectionCard,
  TaskPageLayout,
} from "@opsfactor/front-shell";
import { httpClient } from "../../services/community-authentication.service";
import { loadCommunityUnitOfMeasureIds } from "../../services/community-option-catalog.service";
import { OperationalPlanningParametersService } from "./operational-planning-parameters.service";
import {
  buildCommunityClusterOperationalParameterDraft,
  buildCommunityClusterOperationalParameterSaveRequest,
  buildCommunityMaterialLocationOperationalParameterDraft,
  buildCommunityMaterialLocationOperationalParameterSaveRequest,
  buildCommunityMaterialOperationalParameterDraft,
  buildCommunityMaterialOperationalParameterSaveRequest,
  type CommunityClusterOperationalParameter,
  type CommunityClusterOperationalParameterDraft,
  type CommunityClusterOperationalParameterSaveRequest,
  type CommunityMaterialLocationOperationalParameter,
  type CommunityMaterialLocationOperationalParameterDraft,
  type CommunityMaterialLocationOperationalParameterSaveRequest,
  type CommunityMaterialOperationalParameter,
  type CommunityMaterialOperationalParameterDraft,
  type CommunityMaterialOperationalParameterSaveRequest,
  type CommunityOperationalParameterLocation,
} from "./operational-planning-parameters.types";

const { t } = useI18n({ useScope: 'local', messages: operationalParameterMessages });

const operationalPlanningParametersService =
  new OperationalPlanningParametersService(httpClient);
const clusterParameters = ref<CommunityClusterOperationalParameter[] | null>(
  null
);
const materialParameters = ref<CommunityMaterialOperationalParameter[] | null>(
  null
);
const locations = ref<CommunityOperationalParameterLocation[] | null>(null);
const selectedLocationId = ref("");
const materialLocationParameters = ref<
  CommunityMaterialLocationOperationalParameter[] | null
>(null);
const unitOfMeasureIds = ref<string[]>([]);
const loadingUnitOfMeasureIds = ref(true);
const editingClusterId = ref<number | null>(null);
const editingMaterialId = ref<string | null>(null);
const editingMaterialLocationKey = ref<string | null>(null);
const clusterDraft = ref<CommunityClusterOperationalParameterDraft | null>(
  null
);
const materialDraft = ref<CommunityMaterialOperationalParameterDraft | null>(
  null
);
const materialLocationDraft =
  ref<CommunityMaterialLocationOperationalParameterDraft | null>(null);
const loadingClusters = ref(false);
const loadingMaterials = ref(false);
const loadingLocations = ref(false);
const loadingMaterialLocations = ref(false);
const saving = ref(false);
const errorMessage = ref<string | null>(null);
const resultMessage = ref<string | null>(null);

type PendingSave =
  | {
      kind: "cluster";
      request: CommunityClusterOperationalParameterSaveRequest;
    }
  | {
      kind: "material";
      request: CommunityMaterialOperationalParameterSaveRequest;
    }
  | {
      kind: "material-location";
      request: CommunityMaterialLocationOperationalParameterSaveRequest;
    };

const pendingSave = ref<PendingSave | null>(null);
const isBusy = computed(
  () =>
    saving.value ||
    loadingClusters.value ||
    loadingMaterials.value ||
    loadingLocations.value ||
    loadingMaterialLocations.value
);
const triStateOptions = computed(() => [
  { label: t('notInformed'), value: null },
  { label: t('enabled'), value: true },
  { label: t('disabled'), value: false },
]);
const activeStateOptions = computed(() => [
  { label: t('notInformed'), value: null },
  { label: t('active'), value: true },
  { label: t('inactive'), value: false },
]);
const inactiveStateOptions = computed(() => [
  { label: t('notInformed'), value: null },
  { label: t('inactive'), value: true },
  { label: t('active'), value: false },
]);
const lifecycleStageOptions = computed(() => [
  { label: t('notInformed'), value: "" },
  { label: t('notLaunched'), value: "Not Launched" },
  { label: t('new'), value: "New" },
  { label: t('regular'), value: "Regular" },
  { label: t('discontinued'), value: "Discontinued" },
]);
const locationOptions = computed(() => [
  { label: t('chooseLocation'), value: "" },
  ...(locations.value ?? []).map((location) => ({
    label: `${location.id ?? ""} — ${location.description ?? t('notInformed')}`,
    value: location.id ?? "",
  })),
]);
const unitOfMeasureOptions = computed(() => [
  { label: t('noOverride'), value: "" },
  ...unitOfMeasureIds.value.map((unitOfMeasureId) => ({ label: unitOfMeasureId, value: unitOfMeasureId })),
]);

function materialLocationKey(
  parameter: Pick<
    CommunityMaterialLocationOperationalParameter,
    "locationID" | "materialID"
  >
): string {
  return `${parameter.locationID ?? ""}\u0000${parameter.materialID ?? ""}`;
}

function formatRawValue(
  value: string | number | boolean | null | undefined
): string {
  if (typeof value === 'boolean') return t(value ? 'yes' : 'no');
  return value === null || value === undefined || value === ""
    ? t('notInformed')
    : String(value);
}

function toErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function clearEditing(): void {
  editingClusterId.value = null;
  editingMaterialId.value = null;
  editingMaterialLocationKey.value = null;
  clusterDraft.value = null;
  materialDraft.value = null;
  materialLocationDraft.value = null;
  pendingSave.value = null;
}

/** Loads the UOM catalog used by both editable material-location foreign keys. */
onMounted(async () => {
  try {
    unitOfMeasureIds.value = await loadCommunityUnitOfMeasureIds();
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('loadUomsError')
    );
  } finally {
    loadingUnitOfMeasureIds.value = false;
  }
});

/** Discards a prior Location snapshot instead of presenting it as belonging to a new selector value. */
function handleLocationSelectionChanged(): void {
  materialLocationParameters.value = null;
  errorMessage.value = null;
  resultMessage.value = null;
}

/** Loads the integral cluster snapshot only after an explicit request. */
async function loadClusterParameters(forceReload = false): Promise<void> {
  if (
    loadingClusters.value ||
    (!forceReload && (saving.value || clusterParameters.value !== null))
  )
    return;

  loadingClusters.value = true;
  errorMessage.value = null;
  try {
    clusterParameters.value =
      await operationalPlanningParametersService.getClusterParameters();
    if (editingClusterId.value !== null) clearEditing();
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('loadClustersError')
    );
  } finally {
    loadingClusters.value = false;
  }
}

/** Loads the integral material snapshot only after an explicit request. */
async function loadMaterialParameters(forceReload = false): Promise<void> {
  if (
    loadingMaterials.value ||
    (!forceReload && (saving.value || materialParameters.value !== null))
  )
    return;

  loadingMaterials.value = true;
  errorMessage.value = null;
  try {
    materialParameters.value =
      await operationalPlanningParametersService.getMaterialParameters();
    if (editingMaterialId.value !== null) clearEditing();
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('loadMaterialsError')
    );
  } finally {
    loadingMaterials.value = false;
  }
}

/** Loads Location choices separately; it never triggers a material-location query itself. */
async function loadLocations(forceReload = false): Promise<void> {
  if (
    loadingLocations.value ||
    (!forceReload && (saving.value || locations.value !== null))
  )
    return;

  loadingLocations.value = true;
  errorMessage.value = null;
  try {
    locations.value = await operationalPlanningParametersService.getLocations();
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('loadLocationsError')
    );
  } finally {
    loadingLocations.value = false;
  }
}

/** Reads one explicit Location snapshot and deliberately never calls the broad material-location endpoint. */
async function loadMaterialLocationParameters(
  forceReload = false
): Promise<void> {
  const locationId = selectedLocationId.value.trim();
  if (locationId.length === 0) {
    errorMessage.value =
      t('selectLocationError');
    return;
  }
  if (
    loadingMaterialLocations.value ||
    (!forceReload &&
      (saving.value || materialLocationParameters.value !== null))
  )
    return;

  loadingMaterialLocations.value = true;
  errorMessage.value = null;
  try {
    materialLocationParameters.value =
      await operationalPlanningParametersService.getMaterialLocationParameters(
        locationId
      );
    if (editingMaterialLocationKey.value !== null) clearEditing();
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('loadMaterialLocationsError')
    );
  } finally {
    loadingMaterialLocations.value = false;
  }
}

function startClusterEditing(
  parameter: CommunityClusterOperationalParameter
): void {
  if (
    isBusy.value ||
    editingClusterId.value !== null ||
    editingMaterialId.value !== null ||
    editingMaterialLocationKey.value !== null
  )
    return;
  try {
    clusterDraft.value =
      buildCommunityClusterOperationalParameterDraft(parameter);
    editingClusterId.value = parameter.id;
    errorMessage.value = null;
    resultMessage.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('incompleteCluster')
    );
  }
}

function startMaterialEditing(
  parameter: CommunityMaterialOperationalParameter
): void {
  if (
    isBusy.value ||
    editingClusterId.value !== null ||
    editingMaterialId.value !== null ||
    editingMaterialLocationKey.value !== null
  )
    return;
  try {
    materialDraft.value =
      buildCommunityMaterialOperationalParameterDraft(parameter);
    editingMaterialId.value = materialDraft.value.id;
    errorMessage.value = null;
    resultMessage.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('incompleteMaterial')
    );
  }
}

function startMaterialLocationEditing(
  parameter: CommunityMaterialLocationOperationalParameter
): void {
  if (
    isBusy.value ||
    editingClusterId.value !== null ||
    editingMaterialId.value !== null ||
    editingMaterialLocationKey.value !== null
  )
    return;
  try {
    materialLocationDraft.value =
      buildCommunityMaterialLocationOperationalParameterDraft(parameter);
    editingMaterialLocationKey.value = materialLocationKey(parameter);
    errorMessage.value = null;
    resultMessage.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('incompleteMaterialLocation')
    );
  }
}

function requestClusterSaveConfirmation(): void {
  if (clusterDraft.value === null || saving.value) return;
  try {
    pendingSave.value = {
      kind: "cluster",
      request: buildCommunityClusterOperationalParameterSaveRequest(
        clusterDraft.value
      ),
    };
    errorMessage.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('reviewCluster')
    );
  }
}

function requestMaterialSaveConfirmation(): void {
  if (materialDraft.value === null || saving.value) return;
  try {
    pendingSave.value = {
      kind: "material",
      request: buildCommunityMaterialOperationalParameterSaveRequest(
        materialDraft.value
      ),
    };
    errorMessage.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('reviewMaterial')
    );
  }
}

function requestMaterialLocationSaveConfirmation(): void {
  if (materialLocationDraft.value === null || saving.value) return;
  try {
    pendingSave.value = {
      kind: "material-location",
      request: buildCommunityMaterialLocationOperationalParameterSaveRequest(
        materialLocationDraft.value
      ),
    };
    errorMessage.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('reviewMaterialLocation')
    );
  }
}

/** Sends exactly one confirmed save; a false response is rejected by the service before any local success state. */
async function confirmSave(): Promise<void> {
  const currentPendingSave = pendingSave.value;
  if (currentPendingSave === null || saving.value) return;

  saving.value = true;
  errorMessage.value = null;
  resultMessage.value = null;
  try {
    if (currentPendingSave.kind === "cluster") {
      await operationalPlanningParametersService.saveClusterParameter(
        currentPendingSave.request
      );
      clearEditing();
      await loadClusterParameters(true);
    } else if (currentPendingSave.kind === "material") {
      await operationalPlanningParametersService.saveMaterialParameter(
        currentPendingSave.request
      );
      clearEditing();
      await loadMaterialParameters(true);
    } else {
      if (
        currentPendingSave.request.locationID !==
        selectedLocationId.value.trim()
      ) {
        throw new Error(
          t('locationChanged')
        );
      }
      await operationalPlanningParametersService.saveMaterialLocationParameter(
        currentPendingSave.request
      );
      clearEditing();
      await loadMaterialLocationParameters(true);
    }
    resultMessage.value = t('saved');
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('saveError')
    );
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <TaskPageLayout class="operational-planning-parameters-page">
    <OfxPageHeader
      :eyebrow="t('administration')"
      :title="t('title')"
      :description="t('description')"
    />

    <OfxSectionCard class="boundary-card" :title="t('available')">
      <p>
        {{ t('scopeHelp') }}
      </p>
      <p>
        {{ t('limitsHelp') }}
      </p>
    </OfxSectionCard>

    <p v-if="resultMessage" class="success-message" role="status">
      {{ resultMessage }}
    </p>
    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard class="section-card">
      <header class="section-heading">
        <div>
          <p class="eyebrow">{{ t('locationClusters') }}</p>
          <h2>{{ t('demandInclusion') }}</h2>
          <p>
            {{ t('clusterHelp') }}
          </p>
        </div>
        <OfxButton variant="secondary" icon="refresh"
          type="button"
          :disabled="isBusy || editingClusterId !== null"
          @click="loadClusterParameters(clusterParameters !== null)"
        >
          {{
            loadingClusters
              ? t('loading')
              : clusterParameters
              ? t('refreshClusters')
              : t('loadClusters')
          }}
        </OfxButton>
      </header>
      <div v-if="clusterParameters" class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{{ t('cluster') }}</th>
              <th>{{ t('clusterId') }}</th>
              <th>{{ t('planDemand') }}</th>
              <th>{{ t('action') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="parameter in clusterParameters" :key="parameter.id">
              <td>{{ formatRawValue(parameter.clusterLocations) }}</td>
              <td>{{ formatRawValue(parameter.clusterLocationsID) }}</td>
              <td>{{ formatRawValue(parameter.planejaDP) }}</td>
              <td>
                <OfxButton variant="secondary" icon="edit" size="table"
                  type="button"
                  :disabled="
                    isBusy ||
                    editingClusterId !== null ||
                    editingMaterialId !== null ||
                    editingMaterialLocationKey !== null
                  "
                  @click="startClusterEditing(parameter)"
                >
                  {{ t('edit') }}
                </OfxButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else-if="!loadingClusters" class="muted">
        {{ t('loadClustersHelp') }}
      </p>
      <section v-if="clusterDraft" class="editor-card">
        <div class="editor-heading">
          <h3>{{ t('editCluster') }}</h3>
          <OfxButton variant="secondary" icon="close"
            type="button"
            :disabled="saving"
            @click="clearEditing"
          >
            {{ t('cancel') }}
          </OfxButton>
        </div>
        <div class="editor-grid">
          <label
            >{{ t('cluster') }}<input
              :value="clusterDraft.clusterLocations ?? ''"
              disabled
              type="text" /></label
          ><label
            >{{ t('clusterId') }}<input
              :value="clusterDraft.clusterLocationsID"
              disabled
              type="text" /></label
          ><OfxSelectField v-model="clusterDraft.planejaDP" :label="t('planDemand')" :options="triStateOptions" :disabled="saving" />
        </div>
        <div class="editor-footer">
          <p>
            {{ t('pricingFixed') }}
          </p>
          <OfxButton variant="primary" icon="save"
            type="button"
            :disabled="saving"
            @click="requestClusterSaveConfirmation"
          >
            {{ t('reviewSave') }}
          </OfxButton>
        </div>
      </section>
    </OfxSectionCard>

    <OfxSectionCard class="section-card">
      <header class="section-heading">
        <div>
          <p class="eyebrow">{{ t('materials') }}</p>
          <h2>{{ t('basicParameters') }}</h2>
          <p>{{ t('editableFieldsHelp') }}</p>
        </div>
        <OfxButton variant="secondary" icon="refresh"
          type="button"
          :disabled="isBusy || editingMaterialId !== null"
          @click="loadMaterialParameters(materialParameters !== null)"
        >
          {{
            loadingMaterials
              ? t('loading')
              : materialParameters
              ? t('refreshMaterials')
              : t('loadMaterials')
          }}
        </OfxButton>
      </header>
      <div v-if="materialParameters" class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{{ t('materialId') }}</th>
              <th>{{ t('descriptionField') }}</th>
              <th>{{ t('active') }}</th>
              <th>{{ t('action') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="parameter in materialParameters"
              :key="parameter.id ?? ''"
            >
              <td>{{ formatRawValue(parameter.id) }}</td>
              <td>{{ formatRawValue(parameter.descricao) }}</td>
              <td>{{ formatRawValue(parameter.ativo) }}</td>
              <td>
                <OfxButton variant="secondary" icon="edit" size="table"
                  type="button"
                  :disabled="
                    isBusy ||
                    editingClusterId !== null ||
                    editingMaterialId !== null ||
                    editingMaterialLocationKey !== null
                  "
                  @click="startMaterialEditing(parameter)"
                >
                  {{ t('edit') }}
                </OfxButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else-if="!loadingMaterials" class="muted">
        {{ t('loadMaterialsHelp') }}
      </p>
      <section v-if="materialDraft" class="editor-card">
        <div class="editor-heading">
          <h3>{{ t('editMaterial') }}</h3>
          <OfxButton variant="secondary" icon="close"
            type="button"
            :disabled="saving"
            @click="clearEditing"
          >
            {{ t('cancel') }}
          </OfxButton>
        </div>
        <div class="editor-grid">
          <label
            >{{ t('materialId') }}<input
              :value="materialDraft.id"
              disabled
              type="text" /></label
          ><label
            >{{ t('descriptionField') }}<input
              v-model="materialDraft.descricao"
              :disabled="saving"
              maxlength="255"
              type="text" /></label
          ><OfxSelectField v-model="materialDraft.ativo" :label="t('active')" :options="activeStateOptions" :disabled="saving" />
        </div>
        <div class="editor-footer">
          <p>
            {{ t('lifecycleNotPersisted') }}
          </p>
          <OfxButton variant="primary" icon="save"
            type="button"
            :disabled="saving"
            @click="requestMaterialSaveConfirmation"
          >
            {{ t('reviewSave') }}
          </OfxButton>
        </div>
      </section>
    </OfxSectionCard>

    <OfxSectionCard class="section-card">
      <header class="section-heading">
        <div>
          <p class="eyebrow">{{ t('materialLocation') }}</p>
          <h2>{{ t('locationOverrides') }}</h2>
          <p>
            {{ t('locationHelp') }}
          </p>
        </div>
        <OfxButton variant="secondary" icon="refresh"
          type="button"
          :disabled="isBusy || editingMaterialLocationKey !== null"
          @click="loadLocations(locations !== null)"
        >
          {{
            loadingLocations
              ? t('loadingLocations')
              : locations
              ? t('refreshLocations')
              : t('loadLocations')
          }}
        </OfxButton>
      </header>
      <div v-if="locations" class="location-selection">
        <OfxSelectField
          v-model="selectedLocationId"
          :label="t('location')"
          :options="locationOptions"
          :disabled="isBusy || editingMaterialLocationKey !== null"
          @update:model-value="handleLocationSelectionChanged"
        />
        <OfxButton variant="secondary" icon="open"
          type="button"
          :disabled="
            isBusy ||
            editingMaterialLocationKey !== null ||
            selectedLocationId.trim().length === 0
          "
          @click="
            loadMaterialLocationParameters(materialLocationParameters !== null)
          "
        >
          {{
            loadingMaterialLocations
              ? t('loadingParameters')
              : t('loadSelectedLocation')
          }}
        </OfxButton>
      </div>
      <div v-if="materialLocationParameters" class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{{ t('material') }}</th>
              <th>{{ t('minimumProduction') }}</th>
              <th>{{ t('productionMultiple') }}</th>
              <th>{{ t('inactive') }}</th>
              <th>{{ t('frozenHorizon') }}</th>
              <th>{{ t('defaultUom') }}</th>
              <th>{{ t('action') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="parameter in materialLocationParameters"
              :key="materialLocationKey(parameter)"
            >
              <td>
                {{ formatRawValue(parameter.materialID) }} —
                {{ formatRawValue(parameter.material) }}
              </td>
              <td>{{ formatRawValue(parameter.productionMinimumQuantity) }}</td>
              <td>
                {{ formatRawValue(parameter.productionMultipleQuantity) }}
              </td>
              <td>{{ formatRawValue(parameter.inativo) }}</td>
              <td>{{ formatRawValue(parameter.frozenHorizonDpInDays) }}</td>
              <td>{{ formatRawValue(parameter.defaultUomId) }}</td>
              <td>
                <OfxButton variant="secondary" icon="edit" size="table"
                  type="button"
                  :disabled="
                    isBusy ||
                    editingClusterId !== null ||
                    editingMaterialId !== null ||
                    editingMaterialLocationKey !== null
                  "
                  @click="startMaterialLocationEditing(parameter)"
                >
                  {{ t('edit') }}
                </OfxButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else-if="locations && !loadingMaterialLocations" class="muted">
        {{ t('loadMaterialLocation') }}
      </p>
      <section v-if="materialLocationDraft" class="editor-card">
        <div class="editor-heading">
          <h3>{{ t('editMaterialLocation') }}</h3>
          <OfxButton variant="secondary" icon="close"
            type="button"
            :disabled="saving"
            @click="clearEditing"
          >
            {{ t('cancel') }}
          </OfxButton>
        </div>
        <div class="editor-grid">
          <label
            >{{ t('location') }}<input
              :value="`${materialLocationDraft.locationID} — ${materialLocationDraft.location}`"
              disabled
              type="text" /></label
          ><label
            >{{ t('material') }}<input
              :value="`${materialLocationDraft.materialID} — ${materialLocationDraft.material}`"
              disabled
              type="text" /></label
          ><label
            >{{ t('minimumQuantity') }}<input
              v-model="materialLocationDraft.productionMinimumQuantity"
              :disabled="saving"
              step="any"
              type="number" /></label
          ><label
            >{{ t('multipleQuantity') }}<input
              v-model="materialLocationDraft.productionMultipleQuantity"
              :disabled="saving"
              step="any"
              type="number" /></label
          ><OfxSelectField v-model="materialLocationDraft.inativo" :label="t('inactive')" :options="inactiveStateOptions" :disabled="saving" />
          <OfxSelectField v-model="materialLocationDraft.lifecycleStage" :label="t('lifecycleStage')" :options="lifecycleStageOptions" :disabled="saving" />
          <label
            >{{ t('introductionDate') }}<input
              v-model="materialLocationDraft.introductionDate"
              :disabled="saving"
              type="datetime-local" /></label
          ><label
            >{{ t('discontinuationDate') }}<input
              v-model="materialLocationDraft.discontinuationDate"
              :disabled="saving"
              type="datetime-local" /></label
          ><label
            >{{ t('frozenDemand') }}<input
              v-model="materialLocationDraft.frozenHorizonDpInDays"
              :disabled="saving"
              min="0"
              step="1"
              type="number" /></label
          ><OfxSelectField v-model="materialLocationDraft.defaultUomId" :label="t('defaultUom')" :options="unitOfMeasureOptions" :disabled="saving || loadingUnitOfMeasureIds" />
          <OfxSelectField v-model="materialLocationDraft.productionMinimumMultipleUomId" :label="t('productionUom')" :options="unitOfMeasureOptions" :disabled="saving || loadingUnitOfMeasureIds" />
        </div>
        <div class="editor-footer">
          <p>{{ t('blankHelp') }}</p>
          <OfxButton variant="primary" icon="save"
            type="button"
            :disabled="saving || loadingUnitOfMeasureIds"
            @click="requestMaterialLocationSaveConfirmation"
          >
            {{ t('reviewSave') }}
          </OfxButton>
        </div>
      </section>
    </OfxSectionCard>

    <OfxSectionCard
      v-if="pendingSave"
      class="confirmation"
      role="dialog"
      aria-modal="true"
      aria-labelledby="operational-parameter-save-title"
      ><h2 id="operational-parameter-save-title">
        {{ t('confirmSave') }}
      </h2>
      <p>
        {{ t('saveConfirmation') }}
      </p>
      <p class="muted" v-if="pendingSave.kind === 'cluster'">
        {{ t('clusterConfirmation', { id: pendingSave.request.clusterLocationsID }) }}
      </p>
      <p class="muted" v-else-if="pendingSave.kind === 'material'">
        {{ t('materialConfirmation', { id: pendingSave.request.id }) }}
      </p>
      <p class="muted" v-else>
        {{ t('materialLocationConfirmation', { location: pendingSave.request.locationID, material: pendingSave.request.materialID }) }}
      </p>
      <div class="actions">
        <OfxButton variant="secondary" icon="close"
          type="button"
          :disabled="saving"
          @click="pendingSave = null"
        >
          {{ t('keepEditing') }}</OfxButton><OfxButton variant="primary" icon="save"
                                    type="button"
                                    :disabled="saving"
                                    @click="confirmSave"
                                  >
          {{ saving ? t('saving') : t('saveParameter') }}
        </OfxButton>
      </div></OfxSectionCard
    >
  </TaskPageLayout>
</template>

<style scoped>
.boundary-card,
.section-card,
.editor-card {
  display: grid;
  gap: 1rem;
  margin-bottom: 1rem;
}
.boundary-card h2,
.section-card h2,
.editor-card h3,
.boundary-card p,
.section-card p,
.editor-card p {
  margin: 0;
}
.section-heading,
.editor-heading,
.editor-footer,
.actions,
.location-selection {
  align-items: start;
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  justify-content: space-between;
}
.location-selection {
  align-items: end;
  justify-content: flex-start;
}
.location-selection label,
.editor-grid label {
  display: grid;
  gap: 0.4rem;
  font-size: 0.875rem;
  font-weight: 700;
}
.location-selection select {
  min-width: min(30rem, 90vw);
}
.boundary-card p,
.section-card p,
.muted {
  color: var(--ofx-muted);
}
.success-message {
  border: 1px solid #70b694;
  border-radius: 0.5rem;
  background: #ebf8ef;
  color: #146c43;
  margin-bottom: 1rem;
  padding: 0.8rem 1rem;
}
.error {
  color: #b42318;
}
.table-wrap {
  overflow-x: auto;
}
table {
  border-collapse: collapse;
  min-width: 58rem;
  width: 100%;
}
th,
td {
  border-bottom: 1px solid #e2e7f0;
  padding: 0.65rem;
  text-align: left;
  vertical-align: top;
}
th {
  background: #f7f9fc;
  color: var(--ofx-muted);
  font-size: 0.78rem;
}
td {
  overflow-wrap: anywhere;
}
.editor-card {
  border-top: 1px solid #e2e7f0;
  padding-top: 1rem;
}
.editor-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
}
.editor-grid input,
.editor-grid select,
.location-selection select {
  border: 1px solid #c8d0de;
  border-radius: 0.5rem;
  background: white;
  min-height: 2.5rem;
  padding: 0.55rem;
}
.editor-footer p {
  max-width: 58rem;
}
.confirmation {
  border: 1px solid #f0b7b2;
  border-radius: 1rem;
  background: #fff8f7;
  margin-top: 1rem;
  max-width: 48rem;
  padding: 1.5rem;
}
.confirmation h2 {
  margin-top: 0;
}
.compact-hero {
  margin-bottom: 1rem;
}

/* Commands stay together; section headings retain their own spacing. */
.actions { align-items: center; justify-content: flex-end; gap: .5rem; flex-wrap: wrap; }
</style>
