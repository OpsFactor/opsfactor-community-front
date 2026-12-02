<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { transportationLanesMessages } from './transportation-lanes-messages';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref } from "vue";
import {
  OfxPageHeader,
  OfxSelectField,
  OfxSectionCard,
  TaskPageLayout,
} from "@opsfactor/front-shell";
import { httpClient } from "../../services/community-authentication.service";
import {
  communityNamedOptionLabel,
  loadCommunityLocations,
  loadCommunityMaterials,
  loadCommunityUnitOfMeasureIds,
  type CommunityNamedOption,
} from "../../services/community-option-catalog.service";
import { TransportationLanesInspectorService } from "./transportation-lanes.service";
import {
  buildSupplyNetworkVersionDraft,
  buildSupplyNetworkVersionSaveRequest,
  buildTransportationLaneDraft,
  buildTransportationLaneMaterialDraft,
  buildTransportationLaneMaterialSaveRequest,
  buildTransportationLaneSaveRequest,
  newTransportationLaneDraft,
  newTransportationLaneMaterialDraft,
  type CommunitySupplyNetworkVersion,
  type CommunitySupplyNetworkVersionDraft,
  type CommunityTransportationLane,
  type CommunityTransportationLaneDraft,
  type CommunityTransportationLaneMaterial,
  type CommunityTransportationLaneMaterialDraft,
  type CommunityTransportationLaneMaterialPrimaryKey,
  type CommunityTransportationLaneMaterialSaveRequest,
  type CommunityTransportationLanePrimaryKey,
  type CommunityTransportationLaneSaveRequest,
} from "./transportation-lanes.types";

const { t } = useI18n({ useScope: 'local', messages: transportationLanesMessages });

type ConfigurationTab = "base" | "material";
type PendingDeletion = {
  kind: ConfigurationTab;
  key:
    | CommunityTransportationLanePrimaryKey
    | CommunityTransportationLaneMaterialPrimaryKey;
};

const transportationLanesInspectorService =
  new TransportationLanesInspectorService(httpClient);
const supplyNetworkVersions = ref<CommunitySupplyNetworkVersion[] | null>(null);
const selectedSupplyNetworkVersionId = ref<string | null>(null);
const activeTab = ref<ConfigurationTab>("base");
const versionDraft = ref<CommunitySupplyNetworkVersionDraft | null>(null);
const baseLanes = ref<CommunityTransportationLane[] | null>(null);
const materialOverrides = ref<CommunityTransportationLaneMaterial[] | null>(
  null
);
const locations = ref<CommunityNamedOption[]>([]);
const materials = ref<CommunityNamedOption[]>([]);
const unitOfMeasureIds = ref<string[]>([]);
const baseLaneDraft = ref<CommunityTransportationLaneDraft | null>(null);
const materialOverrideDraft =
  ref<CommunityTransportationLaneMaterialDraft | null>(null);
const pendingVersionSave = ref<CommunitySupplyNetworkVersion | null>(null);
const pendingBaseSave = ref<CommunityTransportationLaneSaveRequest | null>(
  null
);
const pendingMaterialSave =
  ref<CommunityTransportationLaneMaterialSaveRequest | null>(null);
const pendingDeletion = ref<PendingDeletion | null>(null);
const loadingVersions = ref(false);
const loadingBaseLanes = ref(false);
const loadingMaterialOverrides = ref(false);
const loadingEditorCatalogs = ref(true);
const saving = ref(false);
const deleting = ref(false);
const errorMessage = ref<string | null>(null);
const resultMessage = ref<string | null>(null);

const selectedVersion = computed(
  () =>
    supplyNetworkVersions.value?.find(
      (version) => version.id === selectedSupplyNetworkVersionId.value
    ) ?? null
);
const isBusy = computed(
  () =>
    loadingVersions.value ||
    loadingBaseLanes.value ||
    loadingMaterialOverrides.value ||
    loadingEditorCatalogs.value ||
    saving.value ||
    deleting.value
);
const supplyNetworkVersionOptions = computed(() => [
  { label: t('selectVersion'), value: null },
  ...(supplyNetworkVersions.value ?? []).map((version) => ({ label: versionLabel(version), value: version.id })),
]);
const locationOptions = computed(() => [
  { label: t('notInformed'), value: '' },
  ...locations.value.map((location) => ({ label: communityNamedOptionLabel(location), value: location.id })),
]);
const materialOptions = computed(() => [
  { label: t('selectMaterial'), value: '' },
  ...materials.value.map((material) => ({ label: communityNamedOptionLabel(material), value: material.id })),
]);
const unitOfMeasureOptions = computed(() => [
  { label: t('notInformed'), value: '' },
  ...unitOfMeasureIds.value.map((unitOfMeasureId) => ({ label: unitOfMeasureId, value: unitOfMeasureId })),
]);
const enabledStateOptions = computed(() => [
  { label: t('notInformed'), value: null },
  { label: t('enabled'), value: true },
  { label: t('disabled'), value: false },
]);
const lifecycleStateOptions = computed(() => [
  { label: t('notInformed'), value: null },
  { label: t('active'), value: true },
  { label: t('inactive'), value: false },
]);

function toErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function formatValue(
  value: string | number | boolean | null | undefined
): string {
  return value === null || value === undefined || value === ""
    ? "—"
    : String(value);
}

function versionLabel(version: CommunitySupplyNetworkVersion): string {
  return version.description?.trim()
    ? `${version.id} — ${version.description}`
    : version.id;
}

function clearLaneSnapshots(): void {
  baseLanes.value = null;
  materialOverrides.value = null;
  baseLaneDraft.value = null;
  materialOverrideDraft.value = null;
  pendingBaseSave.value = null;
  pendingMaterialSave.value = null;
  pendingDeletion.value = null;
}

/** Loads the persisted Supply Network Version selector. */
async function loadSupplyNetworkVersions(forceReload = false): Promise<void> {
  if (
    loadingVersions.value ||
    (!forceReload && supplyNetworkVersions.value !== null)
  ) {
    return;
  }

  loadingVersions.value = true;
  errorMessage.value = null;
  try {
    supplyNetworkVersions.value =
      await transportationLanesInspectorService.getSupplyNetworkVersions();
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('loadVersionsError')
    );
  } finally {
    loadingVersions.value = false;
  }
}

function selectVersion(): void {
  const version = selectedVersion.value;
  clearLaneSnapshots();
  versionDraft.value =
    version === null ? null : buildSupplyNetworkVersionDraft(version);
  errorMessage.value = null;
  resultMessage.value = null;
}

function startNewVersion(): void {
  if (isBusy.value) return;
  selectedSupplyNetworkVersionId.value = null;
  clearLaneSnapshots();
  versionDraft.value = {
    isNew: true,
    id: "",
    description: "",
    defaultRawMaterialOriginLocationId: "",
    defaultRawMaterialOriginLeadTimeDays: "",
  };
  errorMessage.value = null;
  resultMessage.value = null;
}

function cancelVersionEditing(): void {
  if (saving.value) return;
  versionDraft.value =
    selectedVersion.value === null
      ? null
      : buildSupplyNetworkVersionDraft(selectedVersion.value);
  pendingVersionSave.value = null;
}

function requestVersionSave(): void {
  if (versionDraft.value === null || saving.value) return;
  try {
    pendingVersionSave.value = buildSupplyNetworkVersionSaveRequest(
      versionDraft.value
    );
    errorMessage.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('reviewVersionError')
    );
  }
}

async function confirmVersionSave(): Promise<void> {
  const snapshot = pendingVersionSave.value;
  if (snapshot === null || saving.value) return;

  saving.value = true;
  errorMessage.value = null;
  resultMessage.value = null;
  try {
    const response =
      await transportationLanesInspectorService.saveSupplyNetworkVersion(
        snapshot
      );
    pendingVersionSave.value = null;
    await loadSupplyNetworkVersionsAfterMutation();
    selectedSupplyNetworkVersionId.value = snapshot.id;
    versionDraft.value = buildSupplyNetworkVersionDraft(snapshot);
    resultMessage.value =
      response.trim() ||
      t('versionSaved');
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('saveVersionError')
    );
  } finally {
    saving.value = false;
  }
}

async function loadSupplyNetworkVersionsAfterMutation(): Promise<void> {
  supplyNetworkVersions.value =
    await transportationLanesInspectorService.getSupplyNetworkVersions();
}

/** Base lanes stay unloaded until the operator explicitly asks for the selected version snapshot. */
async function loadBaseLanes(forceReload = false): Promise<void> {
  const versionId = selectedSupplyNetworkVersionId.value;
  if (
    versionId === null ||
    loadingBaseLanes.value ||
    (!forceReload && baseLanes.value !== null)
  )
    return;

  loadingBaseLanes.value = true;
  errorMessage.value = null;
  try {
    baseLanes.value = await transportationLanesInspectorService.getBaseLanes(
      versionId
    );
    baseLaneDraft.value = null;
    pendingBaseSave.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('loadLanesError')
    );
  } finally {
    loadingBaseLanes.value = false;
  }
}

/** Material overrides are an independent unpaginated snapshot, intentionally not loaded with the base lanes. */
async function loadMaterialOverrides(forceReload = false): Promise<void> {
  const versionId = selectedSupplyNetworkVersionId.value;
  if (
    versionId === null ||
    loadingMaterialOverrides.value ||
    (!forceReload && materialOverrides.value !== null)
  )
    return;

  loadingMaterialOverrides.value = true;
  errorMessage.value = null;
  try {
    materialOverrides.value =
      await transportationLanesInspectorService.getMaterialOverrides(versionId);
    materialOverrideDraft.value = null;
    pendingMaterialSave.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('loadOverridesError')
    );
  } finally {
    loadingMaterialOverrides.value = false;
  }
}

function startBaseLaneCreation(): void {
  if (selectedSupplyNetworkVersionId.value === null || isBusy.value) return;
  baseLaneDraft.value = newTransportationLaneDraft(
    selectedSupplyNetworkVersionId.value
  );
  materialOverrideDraft.value = null;
  errorMessage.value = null;
}

function startBaseLaneEditing(lane: CommunityTransportationLane): void {
  if (isBusy.value) return;
  try {
    baseLaneDraft.value = buildTransportationLaneDraft(lane);
    materialOverrideDraft.value = null;
    errorMessage.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('incompleteLane')
    );
  }
}

function requestBaseLaneSave(): void {
  if (baseLaneDraft.value === null || saving.value) return;
  try {
    pendingBaseSave.value = buildTransportationLaneSaveRequest(
      baseLaneDraft.value
    );
    errorMessage.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('reviewLaneError')
    );
  }
}

async function confirmBaseLaneSave(): Promise<void> {
  const snapshot = pendingBaseSave.value;
  if (snapshot === null || saving.value) return;

  saving.value = true;
  errorMessage.value = null;
  resultMessage.value = null;
  try {
    const response = await transportationLanesInspectorService.saveBaseLane(
      snapshot
    );
    pendingBaseSave.value = null;
    baseLaneDraft.value = null;
    await loadBaseLanes(true);
    resultMessage.value =
      response.trim() ||
      t('laneSaved');
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('saveLaneError')
    );
  } finally {
    saving.value = false;
  }
}

function startMaterialOverrideCreation(): void {
  if (selectedSupplyNetworkVersionId.value === null || isBusy.value) return;
  materialOverrideDraft.value = newTransportationLaneMaterialDraft(
    selectedSupplyNetworkVersionId.value
  );
  baseLaneDraft.value = null;
  errorMessage.value = null;
}

function startMaterialOverrideEditing(
  override: CommunityTransportationLaneMaterial
): void {
  if (isBusy.value) return;
  try {
    materialOverrideDraft.value =
      buildTransportationLaneMaterialDraft(override);
    baseLaneDraft.value = null;
    errorMessage.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('incompleteOverride')
    );
  }
}

function requestMaterialOverrideSave(): void {
  if (materialOverrideDraft.value === null || saving.value) return;
  try {
    pendingMaterialSave.value = buildTransportationLaneMaterialSaveRequest(
      materialOverrideDraft.value
    );
    errorMessage.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('reviewOverrideError')
    );
  }
}

async function confirmMaterialOverrideSave(): Promise<void> {
  const snapshot = pendingMaterialSave.value;
  if (snapshot === null || saving.value) return;

  saving.value = true;
  errorMessage.value = null;
  resultMessage.value = null;
  try {
    const response =
      await transportationLanesInspectorService.saveMaterialOverride(snapshot);
    pendingMaterialSave.value = null;
    materialOverrideDraft.value = null;
    await loadMaterialOverrides(true);
    resultMessage.value =
      response.trim() ||
      t('overrideSaved');
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('saveOverrideError')
    );
  } finally {
    saving.value = false;
  }
}

function requestBaseLaneDeletion(lane: CommunityTransportationLane): void {
  try {
    pendingDeletion.value = {
      kind: "base",
      key: buildTransportationLaneDraft(lane).primaryKey,
    };
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('incompleteLane')
    );
  }
}

function requestMaterialOverrideDeletion(
  override: CommunityTransportationLaneMaterial
): void {
  try {
    pendingDeletion.value = {
      kind: "material",
      key: buildTransportationLaneMaterialDraft(override).primaryKey,
    };
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('incompleteOverride')
    );
  }
}

/** Sends one key inside the controller’s historical array envelope and refreshes only the affected list. */
async function confirmDeletion(): Promise<void> {
  const deletion = pendingDeletion.value;
  if (deletion === null || deleting.value) return;

  deleting.value = true;
  errorMessage.value = null;
  resultMessage.value = null;
  try {
    if (deletion.kind === "base") {
      const response = await transportationLanesInspectorService.deleteBaseLane(
        deletion.key as CommunityTransportationLanePrimaryKey
      );
      await loadBaseLanes(true);
      resultMessage.value =
        response.trim() ||
        t('laneDeleted');
    } else {
      const response =
        await transportationLanesInspectorService.deleteMaterialOverride(
          deletion.key as CommunityTransportationLaneMaterialPrimaryKey
        );
      await loadMaterialOverrides(true);
      resultMessage.value =
        response.trim() ||
        t('overrideDeleted');
    }
    pendingDeletion.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('deleteError')
    );
  } finally {
    deleting.value = false;
  }
}

onMounted(async () => {
  void loadSupplyNetworkVersions();
  try {
    [locations.value, materials.value, unitOfMeasureIds.value] =
      await Promise.all([
        loadCommunityLocations(),
        loadCommunityMaterials(),
        loadCommunityUnitOfMeasureIds(),
      ]);
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('selectorsError')
    );
  } finally {
    loadingEditorCatalogs.value = false;
  }
});
</script>

<template>
  <TaskPageLayout class="transportation-lanes-page">
    <OfxPageHeader
      :eyebrow="t('eyebrow')"
      :title="t('title')"
      :description="t('description')"
    />
    <OfxSectionCard class="boundary-card" :title="t('boundary')"
      ><p>
        {{ t('networkScope') }}
      </p>
      <p class="muted">
        {{ t('networkLimit') }}
      </p></OfxSectionCard
    >
    <p v-if="resultMessage" class="success-message" role="status">
      {{ resultMessage }}
    </p>
    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard class="version-card"
      ><div class="section-heading">
        <div>
          <h2>{{ t('versions') }}</h2>
          <p>{{ t('noVersionDelete') }}</p>
        </div>
        <div class="actions">
          <OfxButton variant="secondary" icon="refresh"
            type="button"
            :disabled="isBusy"
            @click="void loadSupplyNetworkVersions(true)"
          >
            {{ loadingVersions ? t('loading') : t('refreshVersions') }}</OfxButton><OfxButton variant="create" icon="new"
                                                                                 type="button"
                                                                                 :disabled="isBusy"
                                                                                 @click="startNewVersion"
                                                                               >
            {{ t('newVersion') }}
          </OfxButton>
        </div>
      </div>
      <OfxSelectField
        v-model="selectedSupplyNetworkVersionId"
        :label="t('existingVersion')"
        :options="supplyNetworkVersionOptions"
        :disabled="isBusy"
        @update:model-value="selectVersion"
      />
      <section v-if="versionDraft" class="editor-panel">
        <div class="editor-heading">
          <div>
            <p class="eyebrow">
              {{ versionDraft.isNew ? t('newVersion') : t('selectedVersion') }}
            </p>
            <h3>
              {{
                versionDraft.isNew
                  ? t('createVersion')
                  : versionDraft.id
              }}
            </h3>
          </div>
          <OfxButton variant="secondary" icon="close"
            type="button"
            :disabled="saving"
            @click="cancelVersionEditing"
          >
            {{ t('cancel') }}
          </OfxButton>
        </div>
        <div class="field-grid">
          <label
            >ID<input
              v-model="versionDraft.id"
              :disabled="saving || !versionDraft.isNew"
              maxlength="255"
              type="text" /></label
          ><label
            >{{ t('descriptionField') }}<input
              v-model="versionDraft.description"
              :disabled="saving"
              maxlength="255"
              type="text" /></label
          ><OfxSelectField
            v-model="versionDraft.defaultRawMaterialOriginLocationId"
            :label="t('defaultOrigin')"
            :options="locationOptions"
            :disabled="saving || loadingEditorCatalogs"
          /><label
            >{{ t('defaultOriginLead') }}<input
              v-model="versionDraft.defaultRawMaterialOriginLeadTimeDays"
              :disabled="saving"
              step="any"
              type="number"
          /></label>
        </div>
        <div class="editor-footer">
          <p>
            {{ t('versionReloadDetail') }}
          </p>
          <OfxButton variant="primary" icon="save"
            type="button"
            :disabled="saving || loadingEditorCatalogs"
            @click="requestVersionSave"
          >
            {{ t('reviewVersion') }}
          </OfxButton>
        </div>
      </section>
    </OfxSectionCard>

    <OfxSectionCard v-if="selectedVersion" class="network-card"
      ><div class="tab-list" role="tablist">
        <button
          class="tab-button"
          :aria-selected="activeTab === 'base'"
          role="tab"
          type="button"
          @click="activeTab = 'base'"
        >
          {{ t('baseLanes') }}</button
        ><button
          class="tab-button"
          :aria-selected="activeTab === 'material'"
          role="tab"
          type="button"
          @click="activeTab = 'material'"
        >
          {{ t('materialOverrides') }}
        </button>
      </div>
      <section v-if="activeTab === 'base'" class="tab-panel">
        <div class="section-heading">
          <div>
            <h2>{{ t('baseTransportationLanes') }}</h2>
            <p>
              {{ t('snapshotFor') }} <strong>{{ selectedVersion.id }}</strong
              >{{ t('notLoadedUntilRequested') }}
            </p>
          </div>
          <div class="actions">
            <OfxButton variant="secondary" icon="refresh"
              type="button"
              :disabled="isBusy"
              @click="void loadBaseLanes(true)"
            >
              {{
                loadingBaseLanes
                  ? t('loading')
                  : baseLanes === null
                  ? t('loadLanes')
                  : t('refreshLanes')
              }}</OfxButton><OfxButton variant="create" icon="new"
                              type="button"
                              :disabled="isBusy || baseLanes === null"
                              @click="startBaseLaneCreation"
                            >
              {{ t('newBaseLane') }}
            </OfxButton>
          </div>
        </div>
        <div v-if="baseLanes" class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{{ t('origin') }}</th>
                <th>{{ t('destination') }}</th>
                <th>{{ t('priority') }}</th>
                <th>{{ t('leadTime') }}</th>
                <th>{{ t('lotUom') }}</th>
                <th>{{ t('minLot') }}</th>
                <th>{{ t('multiple') }}</th>
                <th>{{ t('active') }}</th>
                <th>{{ t('actions') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="lane in baseLanes"
                :key="`${lane.originLocationId}\u0000${lane.destinationLocationId}`"
              >
                <td>{{ formatValue(lane.originLocationId) }}</td>
                <td>{{ formatValue(lane.destinationLocationId) }}</td>
                <td>{{ formatValue(lane.priority) }}</td>
                <td>{{ formatValue(lane.leadTimeDays) }}</td>
                <td>
                  {{ formatValue(lane.multipleMinimumTransferLotSizeUomId) }}
                </td>
                <td>{{ formatValue(lane.minimumTransferLotSize) }}</td>
                <td>{{ formatValue(lane.multipleTransfer) }}</td>
                <td>{{ lane.active === false ? t('inactive') : t('active') }}</td>
                <td>
                  <div class="row-actions">
                    <OfxButton variant="secondary" icon="edit" size="table"
                      type="button"
                      :disabled="isBusy"
                      @click="startBaseLaneEditing(lane)"
                    >
                      {{ t('edit') }}</OfxButton><OfxButton variant="danger" icon="delete" size="table"
                                        type="button"
                                        :disabled="isBusy"
                                        @click="requestBaseLaneDeletion(lane)"
                                      >
                      {{ t('delete') }}
                    </OfxButton>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-if="baseLanes.length === 0" class="empty-state">
            {{ t('noBaseLanes') }}
          </p>
        </div>
        <section v-if="baseLaneDraft" class="editor-panel">
          <div class="editor-heading">
            <div>
              <p class="eyebrow">{{ t('oneBaseLane') }}</p>
              <h3>
                {{
                  baseLaneDraft.primaryKey.originLocationId || t('newOrigin')
                }}
                →
                {{
                  baseLaneDraft.primaryKey.destinationLocationId ||
                  t('newDestination')
                }}
              </h3>
            </div>
            <OfxButton variant="secondary" icon="close"
              type="button"
              :disabled="saving"
              @click="baseLaneDraft = null"
            >
              {{ t('cancel') }}
            </OfxButton>
          </div>
          <div class="field-grid">
            <label
              >{{ t('networkVersionId') }}<input
                :value="baseLaneDraft.primaryKey.supplyNetworkVersionId"
                disabled
                type="text" /></label
            ><OfxSelectField
              v-model="baseLaneDraft.primaryKey.originLocationId"
              :label="t('originLocation')"
              :options="locationOptions"
              :disabled="saving || loadingEditorCatalogs"
            /><OfxSelectField
              v-model="baseLaneDraft.primaryKey.destinationLocationId"
              :label="t('destinationLocation')"
              :options="locationOptions"
              :disabled="saving || loadingEditorCatalogs"
            /><label
              >{{ t('priority') }}<input
                v-model="baseLaneDraft.priority"
                :disabled="saving"
                type="number" /></label
            ><label
              >{{ t('leadTimeDays') }}<input
                v-model="baseLaneDraft.leadTimeDays"
                :disabled="saving"
                step="any"
                type="number" /></label
            ><OfxSelectField
              v-model="baseLaneDraft.multipleMinimumTransferLotSizeUomId"
              :label="t('lotMultipleUom')"
              :options="unitOfMeasureOptions"
              :disabled="saving || loadingEditorCatalogs"
            /><label
              >{{ t('minimumTransferLot') }}<input
                v-model="baseLaneDraft.minimumTransferLotSize"
                :disabled="saving"
                step="any"
                type="number" /></label
            ><label
              >{{ t('transferMultiple') }}<input
                v-model="baseLaneDraft.multipleTransfer"
                :disabled="saving"
                step="any"
                type="number" /></label
            ><OfxSelectField v-model="baseLaneDraft.enableDiscontinuedMaterials" :label="t('discontinued')" :options="enabledStateOptions" :disabled="saving" />
            <OfxSelectField v-model="baseLaneDraft.enablePresalesMaterials" :label="t('presales')" :options="enabledStateOptions" :disabled="saving" />
            <OfxSelectField v-model="baseLaneDraft.enableAllMaterials" :label="t('allMaterials')" :options="enabledStateOptions" :disabled="saving" />
            <OfxSelectField v-model="baseLaneDraft.active" :label="t('lifecycle')" :options="lifecycleStateOptions" :disabled="saving" />
          </div>
          <div class="editor-footer">
            <p>
              {{ t('baseLaneSaveHelp') }}
            </p>
            <OfxButton variant="primary" icon="save"
              type="button"
              :disabled="saving || loadingEditorCatalogs"
              @click="requestBaseLaneSave"
            >
              {{ t('reviewBase') }}
            </OfxButton>
          </div>
        </section>
      </section>

      <section v-else class="tab-panel">
        <div class="section-heading">
          <div>
            <h2>{{ t('materialOverrideTitle') }}</h2>
            <p>
              {{ t('overridesFor') }} <strong>{{ selectedVersion.id }}</strong
              >{{ t('notLoadedWithLanes') }}
            </p>
          </div>
          <div class="actions">
            <OfxButton variant="secondary" icon="refresh"
              type="button"
              :disabled="isBusy"
              @click="void loadMaterialOverrides(true)"
            >
              {{
                loadingMaterialOverrides
                  ? t('loading')
                  : materialOverrides === null
                  ? t('loadOverrides')
                  : t('refreshOverrides')
              }}</OfxButton><OfxButton variant="create" icon="new"
                              type="button"
                              :disabled="isBusy || materialOverrides === null"
                              @click="startMaterialOverrideCreation"
                            >
              {{ t('newOverride') }}
            </OfxButton>
          </div>
        </div>
        <div v-if="materialOverrides" class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{{ t('origin') }}</th>
                <th>{{ t('destination') }}</th>
                <th>{{ t('material') }}</th>
                <th>{{ t('priority') }}</th>
                <th>{{ t('leadTime') }}</th>
                <th>{{ t('lotUom') }}</th>
                <th>{{ t('minLot') }}</th>
                <th>{{ t('multiple') }}</th>
                <th>{{ t('active') }}</th>
                <th>{{ t('actions') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="override in materialOverrides"
                :key="`${override.originLocationId}\u0000${override.destinationLocationId}\u0000${override.materialId}`"
              >
                <td>{{ formatValue(override.originLocationId) }}</td>
                <td>{{ formatValue(override.destinationLocationId) }}</td>
                <td>{{ formatValue(override.materialId) }}</td>
                <td>{{ formatValue(override.priority) }}</td>
                <td>{{ formatValue(override.leadTimeDays) }}</td>
                <td>
                  {{
                    formatValue(override.multipleMinimumTransferLotSizeUomId)
                  }}
                </td>
                <td>{{ formatValue(override.minimumTransferLotSize) }}</td>
                <td>{{ formatValue(override.multipleTransfer) }}</td>
                <td>{{ override.active === false ? t('inactive') : t('active') }}</td>
                <td>
                  <div class="row-actions">
                    <OfxButton variant="secondary" icon="edit" size="table"
                      type="button"
                      :disabled="isBusy"
                      @click="startMaterialOverrideEditing(override)"
                    >
                      {{ t('edit') }}</OfxButton><OfxButton variant="danger" icon="delete" size="table"
                                        type="button"
                                        :disabled="isBusy"
                                        @click="requestMaterialOverrideDeletion(override)"
                                      >
                      {{ t('delete') }}
                    </OfxButton>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-if="materialOverrides.length === 0" class="empty-state">
            {{ t('noOverrides') }}
          </p>
        </div>
        <section v-if="materialOverrideDraft" class="editor-panel">
          <div class="editor-heading">
            <div>
              <p class="eyebrow">{{ t('oneOverride') }}</p>
              <h3>
                {{
                  materialOverrideDraft.primaryKey.materialId || t('newMaterial')
                }}
              </h3>
            </div>
            <OfxButton variant="secondary" icon="close"
              type="button"
              :disabled="saving"
              @click="materialOverrideDraft = null"
            >
              {{ t('cancel') }}
            </OfxButton>
          </div>
          <div class="field-grid">
            <label
              >{{ t('networkVersionId') }}<input
                :value="materialOverrideDraft.primaryKey.supplyNetworkVersionId"
                disabled
                type="text" /></label
            ><OfxSelectField
              v-model="materialOverrideDraft.primaryKey.originLocationId"
              :label="t('originLocation')"
              :options="locationOptions"
              :disabled="saving || loadingEditorCatalogs"
            /><OfxSelectField
              v-model="materialOverrideDraft.primaryKey.destinationLocationId"
              :label="t('destinationLocation')"
              :options="locationOptions"
              :disabled="saving || loadingEditorCatalogs"
            /><OfxSelectField
              v-model="materialOverrideDraft.primaryKey.materialId"
              :label="t('material')"
              :options="materialOptions"
              :disabled="saving || loadingEditorCatalogs"
            /><label
              >{{ t('priority') }}<input
                v-model="materialOverrideDraft.priority"
                :disabled="saving"
                type="number" /></label
            ><label
              >{{ t('leadTimeDays') }}<input
                v-model="materialOverrideDraft.leadTimeDays"
                :disabled="saving"
                type="number" /></label
            ><OfxSelectField
              v-model="materialOverrideDraft.multipleMinimumTransferLotSizeUomId"
              :label="t('lotMultipleUom')"
              :options="unitOfMeasureOptions"
              :disabled="saving || loadingEditorCatalogs"
            /><label
              >{{ t('minimumTransferLot') }}<input
                v-model="materialOverrideDraft.minimumTransferLotSize"
                :disabled="saving"
                step="any"
                type="number" /></label
            ><label
              >{{ t('transferMultiple') }}<input
                v-model="materialOverrideDraft.multipleTransfer"
                :disabled="saving"
                step="any"
                type="number" /></label
            ><OfxSelectField v-model="materialOverrideDraft.active" :label="t('lifecycle')" :options="lifecycleStateOptions" :disabled="saving" />
          </div>
          <div class="editor-footer">
            <p>
              {{ t('materialOverrideSaveHelp') }}
            </p>
            <OfxButton variant="primary" icon="save"
              type="button"
              :disabled="saving || loadingEditorCatalogs"
              @click="requestMaterialOverrideSave"
            >
              {{ t('reviewOverride') }}
            </OfxButton>
          </div>
        </section>
      </section>
    </OfxSectionCard>

    <section
      v-if="pendingVersionSave"
      class="confirmation"
      role="dialog"
      aria-modal="true"
    >
      <h2>{{ t('confirmVersion') }}</h2>
      <p>
        <strong>{{ pendingVersionSave.id }}</strong> {{ t('willBeSaved') }}
        Version deletion is not available in this screen.
      </p>
      <div class="actions">
        <OfxButton variant="secondary" icon="close"
          type="button"
          :disabled="saving"
          @click="pendingVersionSave = null"
        >
          {{ t('keepEditing') }}</OfxButton><OfxButton variant="primary" icon="save"
                                    type="button"
                                    :disabled="saving"
                                    @click="void confirmVersionSave()"
                                  >
          {{ saving ? t('saving') : t('saveVersion') }}
        </OfxButton>
      </div>
    </section>
    <section
      v-if="pendingBaseSave"
      class="confirmation"
      role="dialog"
      aria-modal="true"
    >
      <h2>{{ t('confirmBase') }}</h2>
      <p>
        <strong>{{ pendingBaseSave.primaryKeyDto.originLocationId }}</strong> →
        <strong>{{
          pendingBaseSave.primaryKeyDto.destinationLocationId
        }}</strong>
        {{ t('singleBase') }}
      </p>
      <div class="actions">
        <OfxButton variant="secondary" icon="close"
          type="button"
          :disabled="saving"
          @click="pendingBaseSave = null"
        >
          {{ t('keepEditing') }}</OfxButton><OfxButton variant="primary" icon="save"
                                    type="button"
                                    :disabled="saving"
                                    @click="void confirmBaseLaneSave()"
                                  >
          {{ saving ? t('saving') : t('saveBase') }}
        </OfxButton>
      </div>
    </section>
    <section
      v-if="pendingMaterialSave"
      class="confirmation"
      role="dialog"
      aria-modal="true"
    >
      <h2>{{ t('confirmOverride') }}</h2>
      <p>
        <strong>{{ pendingMaterialSave.primaryKeyDto.materialId }}</strong> {{ t('singleOverride') }}
      </p>
      <div class="actions">
        <OfxButton variant="secondary" icon="close"
          type="button"
          :disabled="saving"
          @click="pendingMaterialSave = null"
        >
          {{ t('keepEditing') }}</OfxButton><OfxButton variant="primary" icon="save"
                                    type="button"
                                    :disabled="saving"
                                    @click="void confirmMaterialOverrideSave()"
                                  >
          {{ saving ? t('saving') : t('saveOverride') }}
        </OfxButton>
      </div>
    </section>
    <section
      v-if="pendingDeletion"
      class="confirmation destructive"
      role="dialog"
      aria-modal="true"
    >
      <h2>
        {{ pendingDeletion.kind === 'base' ? t('deleteBaseTitle') : t('deleteOverrideTitle') }}
      </h2>
      <p>
        {{ t('deleteHelp') }}
      </p>
      <div class="actions">
        <OfxButton variant="secondary" icon="close"
          type="button"
          :disabled="deleting"
          @click="pendingDeletion = null"
        >
          {{ t('keepRow') }}</OfxButton><OfxButton variant="danger" icon="delete"
                                type="button"
                                :disabled="deleting"
                                @click="void confirmDeletion()"
                              >
          {{ deleting ? t('deleting') : t('deleteSelected') }}
        </OfxButton>
      </div>
    </section>
  </TaskPageLayout>
</template>

<style scoped>
.boundary-card,
.version-card,
.network-card,
.editor-panel {
  display: grid;
  gap: 1rem;
  margin-bottom: 1rem;
}
.boundary-card h2,
.version-card h2,
.network-card h2,
.editor-panel h3,
.boundary-card p,
.version-card p,
.network-card p,
.editor-panel p {
  margin: 0;
}
.boundary-card p,
.version-card p,
.network-card p,
.editor-panel p,
.muted,
.empty-state {
  color: var(--ofx-muted);
}
.section-heading,
.editor-heading,
.editor-footer,
.actions {
  align-items: start;
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  justify-content: space-between;
}
.actions {
  align-items: center;
  justify-content: flex-end;
}
.tab-button {
  border: 1px solid #c8d0de;
  border-radius: 0.5rem;
  background: white;
  cursor: pointer;
  padding: 0.65rem 0.9rem;
  width: fit-content;
}
.tab-button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
.field-label,
.field-grid label {
  display: grid;
  gap: 0.4rem;
  font-size: 0.875rem;
  font-weight: 700;
}
.field-label select,
.field-grid input,
.field-grid select {
  border: 1px solid #c8d0de;
  border-radius: 0.5rem;
  background: white;
  min-height: 2.5rem;
  padding: 0.55rem;
}
.editor-panel {
  border-top: 1px solid #e2e7f0;
  padding-top: 1rem;
}
.field-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
}
.field-grid small {
  color: var(--ofx-muted);
  font-weight: 400;
}
.editor-footer p {
  max-width: 58rem;
}
.tab-list {
  border-bottom: 1px solid #dce2ec;
  display: flex;
  gap: 0.5rem;
}
.tab-button {
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
}
.tab-button[aria-selected="true"] {
  border-color: var(--ofx-accent);
  background: #eeeaff;
  color: #332285;
  font-weight: 700;
}
.tab-panel {
  display: grid;
  gap: 1rem;
}
.table-wrap {
  overflow-x: auto;
}
table {
  border-collapse: collapse;
  min-width: 72rem;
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
.row-actions {
  display: flex;
  gap: 0.5rem;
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
.confirmation {
  border: 1px solid #d8d0ff;
  border-radius: 1rem;
  background: #fbfaff;
  margin-top: 1rem;
  max-width: 48rem;
  padding: 1.5rem;
}
.confirmation.destructive {
  border-color: #f0b7b2;
  background: #fff8f7;
}
.confirmation h2 {
  margin-top: 0;
}
.compact-hero {
  margin-bottom: 1rem;
}
@media (max-width: 50rem) {
  .actions,
  .section-heading,
  .editor-footer {
    align-items: stretch;
    flex-direction: column;
  }
  .actions button {
    width: 100%;
  }
  .row-actions {
    flex-direction: column;
  }
}
</style>
