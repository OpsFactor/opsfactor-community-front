<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { productionMasterDataMessages } from './production-master-data-messages';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref } from "vue";
import {
  OfxPageHeader,
  OfxSectionCard,
  TaskPageLayout,
} from "@opsfactor/front-shell";
import OfxSelectField from "../../components/ofx/forms/OfxSelectField.vue";
import { httpClient } from "../../services/community-authentication.service";
import {
  communityNamedOptionLabel,
  loadCommunityLocations,
  type CommunityNamedOption,
} from "../../services/community-option-catalog.service";
import { ProductionMasterDataService } from "./production-master-data.service";
import {
  buildProductionResourceDraft,
  buildProductionResourceSaveRequest,
  newProductionResourceDraft,
  type CommunityProductionResource,
  type CommunityProductionResourceDraft,
  type CommunityProductionResourceSaveRequest,
  type ProductionMasterDataRow,
  type ProductionMasterDataTab,
} from "./production-master-data.types";

interface TabDefinition {
  id: ProductionMasterDataTab;
  label: string;
  loadLabel: string;
  emptyLabel: string;
  columns: Array<{ key: string; label: string }>;
}

const { t } = useI18n({ useScope: 'local', messages: productionMasterDataMessages });

const productionMasterDataService = new ProductionMasterDataService(httpClient);
const tabDefinitions = computed<TabDefinition[]>(() => [
  {
    id: "routings",
    label: t('routings'),
    loadLabel: t('loadRoutings'),
    emptyLabel: t('noRoutings'),
    columns: [
      { key: "id", label: t('routing') },
      { key: "description", label: t('description') },
      { key: "priority", label: t('priority') },
      { key: "locationId", label: t('location') },
      { key: "outputMaterialId", label: t('outputMaterial') },
      {
        key: "canBeUsedWithoutProductionVersion",
        label: t('withoutVersion'),
      },
      { key: "active", label: t('active') },
    ],
  },
  {
    id: "routingOperations",
    label: t('operations'),
    loadLabel: t('loadOperations'),
    emptyLabel: t('noOperations'),
    columns: [
      { key: "routingId", label: t('routing') },
      { key: "operationPosition", label: t('position') },
      { key: "productionResourceId", label: t('resource') },
      { key: "unitOfMeasureId", label: t('uom') },
      { key: "baseQuantity", label: t('baseQuantity') },
      { key: "hoursByBaseQuantity", label: t('hoursBase') },
    ],
  },
  {
    id: "billsOfMaterials",
    label: t('boms'),
    loadLabel: t('loadBoms'),
    emptyLabel: t('noBoms'),
    columns: [
      { key: "id", label: t('bom') },
      { key: "description", label: t('description') },
      { key: "outputMaterialId", label: t('outputMaterial') },
      { key: "outputUnitOfMeasureId", label: t('outputUom') },
      { key: "outputQuantity", label: t('outputQuantity') },
      { key: "active", label: t('active') },
    ],
  },
  {
    id: "billOfMaterialsComponents",
    label: t('components'),
    loadLabel: t('loadComponents'),
    emptyLabel: t('noComponents'),
    columns: [
      { key: "billOfMaterialsId", label: t('bom') },
      { key: "componentMaterialId", label: t('componentMaterial') },
      { key: "componentMaterialUnitOfMeasureId", label: t('componentUom') },
      { key: "quantity", label: t('quantity') },
    ],
  },
  {
    id: "productionResources",
    label: t('resources'),
    loadLabel: t('loadResources'),
    emptyLabel: t('noResources'),
    columns: [
      { key: "productionResourceId", label: t('resource') },
      { key: "description", label: t('description') },
      { key: "locationId", label: t('location') },
      { key: "efficiency", label: t('efficiency') },
      { key: "active", label: t('active') },
    ],
  },
  {
    id: "inconsistencies",
    label: t('inconsistencies'),
    loadLabel: t('loadInconsistencies'),
    emptyLabel: t('noInconsistencies'),
    columns: [
      { key: "productionRoutingId", label: t('routing') },
      { key: "lastOperationPosition", label: t('lastOperation') },
      {
        key: "productionRoutingOutputMaterial",
        label: t('routingOutput'),
      },
      { key: "operationBillOfMaterials", label: t('operationBom') },
      {
        key: "operationBillOfMaterialsOutputMaterial",
        label: t('bomOutput'),
      },
      { key: "inconsistency", label: t('inconsistency') },
    ],
  },
]);

const activeTabId = ref<ProductionMasterDataTab>("routings");
const loadedRowsByTab = ref<
  Partial<Record<ProductionMasterDataTab, ProductionMasterDataRow[]>>
>({});
const loadingTabId = ref<ProductionMasterDataTab | null>(null);
const productionResourceDraft = ref<CommunityProductionResourceDraft | null>(
  null
);
const locations = ref<CommunityNamedOption[]>([]);
const loadingLocations = ref(true);
const pendingProductionResourceSave =
  ref<CommunityProductionResourceSaveRequest | null>(null);
const savingProductionResource = ref(false);
const resultMessage = ref<string | null>(null);
const errorMessage = ref<string | null>(null);

const activeTab = computed(
  () =>
    tabDefinitions.value.find((tab) => tab.id === activeTabId.value) ??
    tabDefinitions.value[0]
);
const activeRows = computed(
  () => loadedRowsByTab.value[activeTabId.value] ?? null
);
const activeTabIsLoading = computed(
  () => loadingTabId.value === activeTabId.value
);
const productionResourceRowsLoaded = computed(
  () => loadedRowsByTab.value.productionResources !== undefined
);
const isProductionResourcesTab = computed(
  () => activeTabId.value === "productionResources"
);
const isBusy = computed(
  () => loadingTabId.value !== null || savingProductionResource.value
);
const locationOptions = computed(() => [
  { label: t('selectLocation'), value: "" },
  ...locations.value.map((location) => ({
    label: communityNamedOptionLabel(location),
    value: location.id,
  })),
]);
const lifecycleOptions = computed(() => [
  { label: t('notInformed'), value: "" },
  { label: t('active'), value: "true" },
  { label: t('inactive'), value: "false" },
]);

function toErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return t(value ? 'yes' : 'no');
  return String(value);
}

function selectTab(tabId: ProductionMasterDataTab): void {
  if (isBusy.value) return;

  activeTabId.value = tabId;
  errorMessage.value = null;
  resultMessage.value = null;
  productionResourceDraft.value = null;
  pendingProductionResourceSave.value = null;
}

/** Requests one raw catalog only; no other production family is preloaded or joined by the browser. */
async function loadTab(tabId: ProductionMasterDataTab): Promise<boolean> {
  loadingTabId.value = tabId;
  errorMessage.value = null;
  resultMessage.value = null;
  try {
    let rows: unknown[];
    switch (tabId) {
      case "routings":
        rows = await productionMasterDataService.getRoutings();
        break;
      case "routingOperations":
        rows = await productionMasterDataService.getRoutingOperations();
        break;
      case "billsOfMaterials":
        rows = await productionMasterDataService.getBillsOfMaterials();
        break;
      case "billOfMaterialsComponents":
        rows = await productionMasterDataService.getBillOfMaterialsComponents();
        break;
      case "productionResources":
        rows = await productionMasterDataService.getProductionResources();
        break;
      case "inconsistencies":
        rows = await productionMasterDataService.getRoutingBomInconsistencies();
        break;
    }
    loadedRowsByTab.value[tabId] = rows as ProductionMasterDataRow[];
    return true;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      `Unable to load ${
        tabDefinitions.value.find((tab) => tab.id === tabId)?.label.toLowerCase() ??
        "this catalog"
      }.`
    );
    return false;
  } finally {
    if (loadingTabId.value === tabId) loadingTabId.value = null;
  }
}

/** Uses the selected tab only for the ordinary read action. */
async function loadActiveTab(): Promise<void> {
  await loadTab(activeTabId.value);
}

/** New resources are available only after the authoritative resource snapshot was requested. */
function startProductionResourceCreation(): void {
  if (
    !isProductionResourcesTab.value ||
    !productionResourceRowsLoaded.value ||
    isBusy.value
  )
    return;

  productionResourceDraft.value = newProductionResourceDraft();
  pendingProductionResourceSave.value = null;
  errorMessage.value = null;
  resultMessage.value = null;
}

/** Existing resource IDs remain immutable because the backend uses them as the persistent identity. */
function startProductionResourceEditing(
  resource: CommunityProductionResource
): void {
  if (isBusy.value) return;

  try {
    productionResourceDraft.value = buildProductionResourceDraft(resource);
    pendingProductionResourceSave.value = null;
    errorMessage.value = null;
    resultMessage.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('incomplete')
    );
  }
}

/** Validates and freezes the five-field snapshot before the user confirms the mutation. */
function requestProductionResourceSave(): void {
  const draft = productionResourceDraft.value;
  if (draft === null || isBusy.value) return;

  try {
    pendingProductionResourceSave.value =
      buildProductionResourceSaveRequest(draft);
    errorMessage.value = null;
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('reviewValues')
    );
  }
}

/** Persists exactly one resource and refreshes only the production-resource snapshot. */
async function confirmProductionResourceSave(): Promise<void> {
  const snapshot = pendingProductionResourceSave.value;
  if (snapshot === null || savingProductionResource.value) return;

  savingProductionResource.value = true;
  errorMessage.value = null;
  resultMessage.value = null;
  try {
    const response = await productionMasterDataService.saveProductionResource(
      snapshot
    );
    productionResourceDraft.value = null;
    pendingProductionResourceSave.value = null;
    const reloaded = await loadTab("productionResources");
    if (reloaded) {
      resultMessage.value =
        response.trim() ||
        t('saved');
    }
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('saveError')
    );
  } finally {
    savingProductionResource.value = false;
  }
}

/** Loads the persisted Location catalog required by the resource foreign key. */
onMounted(async () => {
  try {
    locations.value = await loadCommunityLocations();
  } catch (error) {
    errorMessage.value = toErrorMessage(
      error,
      t('locationError')
    );
  } finally {
    loadingLocations.value = false;
  }
});
</script>

<template>
  <TaskPageLayout class="production-master-data-page">
    <OfxPageHeader
      :eyebrow="t('production')"
      :title="t('title')"
      :description="t('help')"
    />
    <OfxSectionCard class="boundary-card" :title="t('available')"
      ><p>
        {{ t('catalogHelp') }}
      </p>
      <p>
        {{ t('limitations') }}
      </p></OfxSectionCard
    >
    <p v-if="resultMessage" class="success-message" role="status">
      {{ resultMessage }}
    </p>
    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard
      class="explorer-card"
      aria-labelledby="production-master-data-title"
    >
      <div class="section-heading">
        <div>
          <p class="eyebrow">{{ t('catalog') }}</p>
          <h2 id="production-master-data-title">{{ activeTab.label }}</h2>
        </div>
        <div class="actions">
          <OfxButton variant="create" icon="new"
            v-if="isProductionResourcesTab"
            type="button"
            :disabled="isBusy || !productionResourceRowsLoaded"
            @click="startProductionResourceCreation"
          >
            {{ t('newResource') }}</OfxButton><OfxButton variant="secondary" icon="refresh"
                                                 type="button"
                                                 :disabled="isBusy"
                                                 @click="void loadActiveTab()"
                                               >
            {{ activeTabIsLoading ? t('loading') : activeTab.loadLabel }}
          </OfxButton>
        </div>
      </div>
      <div
        class="tabs"
        role="tablist"
        :aria-label="t('catalogAria')"
      >
        <button
          v-for="tab in tabDefinitions"
          :key="tab.id"
          class="tab-button"
          :class="{ active: activeTabId === tab.id }"
          type="button"
          role="tab"
          :aria-selected="activeTabId === tab.id"
          :disabled="isBusy"
          @click="selectTab(tab.id)"
        >
          {{ tab.label }}
        </button>
      </div>
      <p class="muted">
        {{ t('tabHelp') }}
      </p>

      <template v-if="activeRows !== null">
        <p v-if="activeRows.length === 0" class="empty-state">
          {{ activeTab.emptyLabel }}
        </p>
        <div v-else class="table-scroll">
          <table>
            <thead>
              <tr>
                <th v-for="column in activeTab.columns" :key="column.key">
                  {{ column.label }}
                </th>
                <th v-if="isProductionResourcesTab">{{ t('actions') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(row, rowIndex) in activeRows"
                :key="`${activeTab.id}-${rowIndex}`"
              >
                <td v-for="column in activeTab.columns" :key="column.key">
                  {{ formatValue(row[column.key]) }}
                </td>
                <td v-if="isProductionResourcesTab">
                  <OfxButton variant="secondary" icon="edit" size="table"
                    type="button"
                    :disabled="isBusy"
                    @click="
                      startProductionResourceEditing(
                      row as unknown as CommunityProductionResource
                      )
                    "
                  >
                    {{ t('edit') }}
                  </OfxButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <p v-else class="empty-state">
        {{ t('loadHint', { action: activeTab.loadLabel }) }}
      </p>

      <section
        v-if="isProductionResourcesTab && productionResourceDraft"
        class="editor-panel"
      >
        <div class="editor-heading">
          <div>
            <p class="eyebrow">{{ t('oneResource') }}</p>
            <h3>
              {{
                productionResourceDraft.isNew
                  ? t('newResourceShort')
                  : productionResourceDraft.productionResourceId
              }}
            </h3>
          </div>
          <OfxButton variant="secondary" icon="close"
            type="button"
            :disabled="savingProductionResource"
            @click="productionResourceDraft = null"
          >
            {{ t('cancel') }}
          </OfxButton>
        </div>
        <div class="field-grid">
          <label
            >{{ t('resourceId') }}<input
              v-model="productionResourceDraft.productionResourceId"
              :disabled="
                savingProductionResource || !productionResourceDraft.isNew
              "
              type="text"
            /><small>{{ t('idEditable') }}</small></label
          ><OfxSelectField
            v-model="productionResourceDraft.locationId"
            :label="t('location')"
            :options="locationOptions"
            :disabled="savingProductionResource || loadingLocations"
          />
          ><label
            >{{ t('description') }}<input
              v-model="productionResourceDraft.description"
              :disabled="savingProductionResource"
              type="text" /></label
          ><label
            >{{ t('efficiency') }}<input
              v-model="productionResourceDraft.efficiency"
              :disabled="savingProductionResource"
              step="any"
              type="number"
            /><small>{{ t('optionalFinite') }}</small></label
          ><OfxSelectField
            :model-value="productionResourceDraft.active === null ? '' : String(productionResourceDraft.active)"
            :label="t('lifecycle')"
            :options="lifecycleOptions"
            :disabled="savingProductionResource"
            :show-placeholder-option="false"
            @update:model-value="productionResourceDraft.active = $event === '' ? null : $event === 'true'"
          />
        </div>
        <div class="editor-footer">
          <p>
            {{ t('saveHelp') }}
          </p>
          <OfxButton variant="primary" icon="save"
            type="button"
            :disabled="savingProductionResource || loadingLocations"
            @click="requestProductionResourceSave"
          >
            {{ t('reviewSave') }}
          </OfxButton>
        </div>
      </section>
    </OfxSectionCard>

    <OfxSectionCard
      v-if="pendingProductionResourceSave"
      class="confirmation"
      role="dialog"
      aria-modal="true"
      ><h2>{{ t('confirmSave') }}</h2>
      <p>
        <strong>{{
          pendingProductionResourceSave.productionResourceId
        }}</strong>
        {{ t('atLocation') }}
        <strong>{{ pendingProductionResourceSave.locationId }}</strong> {{ t('singleRecord') }}
      </p>
      <div class="actions">
        <OfxButton variant="secondary" icon="close"
          type="button"
          :disabled="savingProductionResource"
          @click="pendingProductionResourceSave = null"
        >
          {{ t('keepEditing') }}</OfxButton><OfxButton variant="primary" icon="save"
                                    type="button"
                                    :disabled="savingProductionResource"
                                    @click="void confirmProductionResourceSave()"
                                  >
          {{
            savingProductionResource ? t('saving') : t('saveResource')
          }}
        </OfxButton>
      </div></OfxSectionCard
    >
  </TaskPageLayout>
</template>

<style scoped>
.boundary-card,
.explorer-card,
.editor-panel {
  display: grid;
  gap: 1rem;
  margin-bottom: 1rem;
}
.boundary-card h2,
.explorer-card h2,
.editor-panel h3,
.boundary-card p,
.explorer-card p,
.editor-panel p {
  margin: 0;
}
.boundary-card p,
.muted,
.empty-state,
.editor-panel p {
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
.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.tab-button {
  border: 1px solid #c8d0de;
  border-radius: 0.5rem;
  background: #fff;
  cursor: pointer;
  padding: 0.65rem 0.8rem;
}
.tab-button.active {
  border-color: var(--ofx-accent);
  color: var(--ofx-accent);
  font-weight: 700;
}
.tab-button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
.table-scroll {
  overflow: auto;
}
.table-scroll table {
  border-collapse: collapse;
  min-width: 65rem;
  width: 100%;
}
.table-scroll th,
.table-scroll td {
  border-bottom: 1px solid #e8edf5;
  padding: 0.7rem;
  text-align: left;
  vertical-align: top;
  white-space: nowrap;
}
.table-scroll th {
  color: var(--ofx-muted);
  font-size: 0.72rem;
  text-transform: uppercase;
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
.field-grid label {
  display: grid;
  gap: 0.4rem;
  font-size: 0.875rem;
  font-weight: 700;
}
.field-grid input,
.field-grid select {
  border: 1px solid #c8d0de;
  border-radius: 0.5rem;
  background: white;
  min-height: 2.5rem;
  padding: 0.55rem;
}
.field-grid small {
  color: var(--ofx-muted);
  font-weight: 400;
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
.confirmation h2 {
  margin-top: 0;
}
.compact-hero {
  margin-bottom: 1rem;
}
@media (max-width: 48rem) {
  .section-heading,
  .editor-heading,
  .editor-footer,
  .actions {
    align-items: stretch;
    flex-direction: column;
  }
  .actions button {
    width: 100%;
  }
  .ofx-button {
    width: 100%;
  }
}
</style>
