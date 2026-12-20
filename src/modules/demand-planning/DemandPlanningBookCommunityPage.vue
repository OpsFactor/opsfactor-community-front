<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { demandPlanningBookMessages } from './demand-planning-book-messages';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  LegacyPlanningBookGrid,
  buildPlanningBookSelectedCellKey,
  createDemandPlanningBookConflictFinder,
  proposeDemandPlanningBookEdit,
  type PlanningBookRow as CanonicalPlanningBookRow,
  type PlanningBookSelectedCellDto,
} from '@opsfactor/front-planning-book';
import {
  OfxConfirmDialog,
  OfxEmptyState,
  OfxEditionAvailabilityMark,
  OfxLoadingState,
  OfxModalDialog,
  OfxPageHeader,
  OfxSectionCard,
  OfxSelectField,
  OfxToggleField,
} from '@opsfactor/front-shell';
import DashboardPageLayout from '@/layouts/page/DashboardPageLayout.vue';
import { useNavigationStore } from '@/stores/app/navigation.store';
import { getDemandPlans } from './demand-plans.service';
import { exportPlanningBookXlsx, getPlanningBookViews, loadPlanningBook, savePlanningBookCells } from './planning-book.service';
import { resolvePlanningBookPeriod } from './planning-book.utils';
import type { DemandPlan } from './demand-plan.types';
import type { PlanningBook, PlanningBookCellUpdate, PlanningBookSelection, PlanningBookView } from './planning-book.types';

/** Location identity participates in draft matching; the Community POST remains unchanged. */
type CommunityPlanningBookDraft = PlanningBookCellUpdate & { locationId?: string | null };

const { t } = useI18n({ useScope: 'local', messages: demandPlanningBookMessages });
const navigationStore = useNavigationStore();

const demandPlans = ref<DemandPlan[]>([]);
const planningBookViews = ref<PlanningBookView[]>([]);
const selectedPlanId = ref('');
const selectedViewName = ref('');
const planningBook = ref<PlanningBook | null>(null);
const openedPlanningBookSelection = ref<PlanningBookSelection | null>(null);
const pendingCells = ref(new Map<string, CommunityPlanningBookDraft>());
const conflictingEditProposal = ref<(ReturnType<typeof proposeDemandPlanningBookEdit> & {
  resumeEditing?: () => Promise<void>;
}) | null>(null);
const isLoadingOptions = ref(true);
const isLoadingBook = ref(false);
const isSaving = ref(false);
const isExporting = ref(false);
const logDialogOpen = ref(false);
const discardDialogOpen = ref(false);
const errorMessage = ref<string | null>(null);

const demandPlanOptions = computed(() => [
  { label: t('selectPlan'), value: '' },
  ...demandPlans.value.map((plan) => ({
    label: `${plan.demandPlanId} - ${plan.description || t('unnamedPlan')}`,
    value: String(plan.demandPlanId),
  })),
]);
const planningBookViewOptions = computed(() => [
  { label: t('selectView'), value: '' },
  ...planningBookViews.value.map((view) => ({ label: view.viewName, value: view.viewName })),
]);
const canOpenPlanningBook = computed(() => selectedPlanId.value !== '' && selectedViewName.value !== '');
const openedPlanLabel = computed(() =>
  demandPlanOptions.value.find(({ value }) => value === openedPlanningBookSelection.value?.planId)?.label
  ?? openedPlanningBookSelection.value?.planId,
);
const canExportPlanningBook = computed(() => planningBook.value !== null
  && openedPlanningBookSelection.value !== null
  && !isLoadingBook.value
  && !isSaving.value
  && !conflictingEditProposal.value
  && !isExporting.value);

function errorText(error: unknown, fallback: string): string { return error instanceof Error ? error.message : fallback; }
const pendingEditList = computed<PlanningBookSelectedCellDto[]>(() => Array.from(pendingCells.value.values()));
const conflictDescription = computed(() => {
  const proposal = conflictingEditProposal.value;
  if (!proposal) return '';
  const keyFigures = [...new Set(proposal.conflicts.map((edit) => edit.keyFigure))].join(', ');
  return t(proposal.conflicts.length === 1 ? 'conflictOne' : 'conflictMany', { keyFigures });
});
const workspaceLogEntries = computed(() => [
  ...(planningBook.value?.errorMessage ?? []),
  ...(errorMessage.value ? [errorMessage.value] : []),
].filter((entry, index, entries) => entry.length > 0 && entries.indexOf(entry) === index));

/** Keeps the legacy composite row identity unchanged for draft-cell reconciliation. */
async function loadOptions(): Promise<void> {
  isLoadingOptions.value = true; errorMessage.value = null;
  try {
    const [plans, views] = await Promise.all([getDemandPlans(), getPlanningBookViews()]);
    demandPlans.value = plans; planningBookViews.value = views;
  } catch (error) { errorMessage.value = errorText(error, t('loadOptionsError')); }
  finally { isLoadingOptions.value = false; }
}

async function openPlanningBook(): Promise<void> {
  if (!canOpenPlanningBook.value || isLoadingBook.value || isSaving.value || conflictingEditProposal.value) return;
  const selection: PlanningBookSelection = { planId: selectedPlanId.value, viewName: selectedViewName.value };
  isLoadingBook.value = true; errorMessage.value = null; pendingCells.value = new Map();
  try {
    planningBook.value = await loadPlanningBook(selection);
    openedPlanningBookSelection.value = selection;
  }
  catch (error) { errorMessage.value = errorText(error, t('loadBookError')); }
  finally { isLoadingBook.value = false; }
}

/** Returns from the immersive workbook to the reference-style plan selection. */
function leavePlanningBook(): void {

  if (isSaving.value || conflictingEditProposal.value) return;
  planningBook.value = null;
  openedPlanningBookSelection.value = null;
  pendingCells.value = new Map();
}

/** Triggers a local browser download of the server-generated read-only spreadsheet. */
function downloadPlanningBookSpreadsheet(spreadsheet: Blob): void {

  const downloadUrl = URL.createObjectURL(spreadsheet);
  const downloadLink = document.createElement('a');
  downloadLink.href = downloadUrl;
  downloadLink.download = 'planning-book.xlsx';
  document.body.append(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  URL.revokeObjectURL(downloadUrl);
}

/** Exports only the exact selection that produced the currently displayed Planning Book. */
async function exportOpenedPlanningBook(): Promise<void> {

  const selection = openedPlanningBookSelection.value;
  if (selection === null || !canExportPlanningBook.value) return;

  isExporting.value = true;
  errorMessage.value = null;
  try {
    downloadPlanningBookSpreadsheet(await exportPlanningBookXlsx(selection));
  } catch (error) {
    errorMessage.value = errorText(error, t('exportError'));
  } finally {
    isExporting.value = false;
  }
}

/** Extracts one dimension map from the normalized canonical grid row. */
function descriptorValues(
  row: CanonicalPlanningBookRow,
  dimension: 'location' | 'material',
): Record<string, string> {

  if (planningBook.value === null) return {};

  return Object.fromEntries(planningBook.value.columnDefs
    .filter((column) => !column.dataColumn && column.dimension === dimension)
    .map((column) => [column.field, String(row[column.field] ?? '').trim()])
    .filter(([, value]) => value !== ''));

}

/** Builds only Community-supported fields while sharing canonical edit identities. */
function buildCellUpdate(payload: {
  row: CanonicalPlanningBookRow;
  field: string;
  oldValue: number;
  newValue: number;
}): CommunityPlanningBookDraft {

  if (planningBook.value === null) throw new Error('A Planning Book must be open before editing.');
  const selection = openedPlanningBookSelection.value;
  if (selection === null) throw new Error('The opened Planning Book selection is required before editing.');
  const locationDescriptionCols = descriptorValues(payload.row, 'location');

  return {
    planId: selection.planId,
    viewType: planningBook.value.viewType,
    viewName: planningBook.value.viewName,
    locationDescriptionCols,
    locationId: locationDescriptionCols.locationId ?? payload.row.locationId,
    materialDescriptionCols: descriptorValues(payload.row, 'material'),
    keyFigure: payload.row.keyFigure,
    period: resolvePlanningBookPeriod(planningBook.value, payload.field),
    uom: planningBook.value.uom,
    oldValue: payload.oldValue,
    newValue: payload.newValue,
  };

}

/** Keeps shared draft proposals within the Community POST contract. */
function replacePendingCells(edits: PlanningBookSelectedCellDto[]): void {

  if (planningBook.value === null) return;
  const viewType = planningBook.value.viewType;
  pendingCells.value = new Map(edits.map((edit) => [buildPlanningBookSelectedCellKey(edit), {
    planId: String(edit.planId),
    viewType,
    viewName: edit.viewName,
    locationId: edit.locationId,
    locationDescriptionCols: edit.locationDescriptionCols,
    materialDescriptionCols: edit.materialDescriptionCols,
    keyFigure: edit.keyFigure,
    period: edit.period,
    uom: edit.uom,
    oldValue: edit.oldValue,
    newValue: edit.newValue,
  }]));

}

/** Retains a commit-time guard for edit paths that do not open an editor. */
function queueCellUpdate(payload: {
  row: CanonicalPlanningBookRow;
  field: string;
  oldValue: number;
  newValue: number;
}): void {

  if (planningBook.value === null || isSaving.value || conflictingEditProposal.value) return;
  const proposal = proposeDemandPlanningBookEdit(planningBook.value, pendingEditList.value, buildCellUpdate(payload));
  if (proposal.conflicts.length) {
    conflictingEditProposal.value = proposal;
    return;
  }
  replacePendingCells(proposal.pendingEdits);
  if (planningBook.value.autoSubmitChanges) void savePendingChanges();

}

/** Asks before opening a cell covered by another unsaved adjustment. */
function handleGridEditAttempt(payload: {
  row: CanonicalPlanningBookRow;
  field: string;
  resumeEditing: () => Promise<void>;
}): void {

  if (planningBook.value === null || isSaving.value || conflictingEditProposal.value) return;
  const value = Number(payload.row[payload.field] ?? 0);
  const edit = buildCellUpdate({ ...payload, oldValue: value, newValue: value });
  const conflicts = createDemandPlanningBookConflictFinder(planningBook.value, pendingEditList.value)(edit);
  if (!conflicts.length) return;
  const conflictKeys = new Set(conflicts.map(buildPlanningBookSelectedCellKey));
  conflictingEditProposal.value = {
    conflicts,
    pendingEdits: pendingEditList.value.filter((pending) => !conflictKeys.has(buildPlanningBookSelectedCellKey(pending))),
    resumeEditing: payload.resumeEditing,
  };

}

/** Applies the accepted batch before the shared grid resumes editing. */
async function confirmConflictingEdit(): Promise<void> {

  const proposal = conflictingEditProposal.value;
  if (!proposal || isSaving.value) return;
  replacePendingCells(proposal.pendingEdits);
  conflictingEditProposal.value = null;
  if (proposal.resumeEditing) await proposal.resumeEditing();
  else if (planningBook.value?.autoSubmitChanges) await savePendingChanges();

}

/** Reloads immediately when clean and asks before discarding local edits. */
function requestReload(): void {

  if (isSaving.value || conflictingEditProposal.value) return;
  if (pendingCells.value.size > 0) {
    discardDialogOpen.value = true;
    return;
  }

  void openPlanningBook();

}

/** Discards local edits and replaces the grid with the authoritative snapshot. */
async function confirmDiscardChanges(): Promise<void> {

  discardDialogOpen.value = false;
  pendingCells.value = new Map();
  await openPlanningBook();

}

/** Surfaces the backend reason emitted by a canonical unavailable cell. */
function handleUnavailableEdit(payload: { reason: string }): void {

  errorMessage.value = payload.reason;

}

async function savePendingChanges(cells = Array.from(pendingCells.value.values())): Promise<void> {
  if (cells.length === 0 || isSaving.value || conflictingEditProposal.value) return;
  isSaving.value = true; errorMessage.value = null;
  try {
    // The canonical row identity is local only; the endpoint keeps its edition-specific payload.
    const updates = cells.map(({ locationId: _locationId, ...update }) => update);
    planningBook.value = await savePlanningBookCells(updates);
    pendingCells.value = new Map();
  }
  catch (error) {
    const failureMessage = errorText(error, t('saveError'));
    /* A rejected update can leave local input values divergent from the server.
       Reload the authoritative Planning Book before allowing another edit. */
    try {
      const selection = openedPlanningBookSelection.value;
      if (selection === null) throw new Error('The opened Planning Book selection is required before reloading.');
      planningBook.value = await loadPlanningBook(selection);
      pendingCells.value = new Map();
    } catch {
      /* Keep the original functional failure as the visible message. */
    }
    errorMessage.value = failureMessage;
  }
  finally { isSaving.value = false; }
}

onMounted(loadOptions);

// The book owns the immersive shell only while its grid is open.
watch(
  () => Boolean(planningBook.value),
  (isOpen) => navigationStore.setImmersiveWorkspace(isOpen),
  { immediate: true },
);
onBeforeUnmount(() => navigationStore.setImmersiveWorkspace(false));
</script>

<template>
  <DashboardPageLayout class="demand-planning-book-page">
    <OfxLoadingState v-if="isLoadingOptions" :label="t('loadingOptions')" />

    <OfxEmptyState
      v-else-if="errorMessage && demandPlans.length === 0"
      :title="t('metadataUnavailable')"
      :description="errorMessage"
    >
      <OfxButton variant="secondary" icon="refresh" @click="loadOptions">{{ t('tryAgain') }}</OfxButton>
    </OfxEmptyState>

    <template v-else>
      <OfxPageHeader v-if="!planningBook" :eyebrow="t('eyebrow')" :title="t('title')">
        <template #actions>
          <OfxButton variant="secondary" icon="refresh" :disabled="isLoadingOptions" @click="loadOptions">{{ t('refreshOptions') }}</OfxButton>
        </template>
      </OfxPageHeader>

      <div v-if="!planningBook" class="planning-book-selection-stack">
        <OfxSectionCard :title="t('planContext')" :description="t('planContextHelp')">
          <div class="selection-grid">
            <OfxSelectField
              :label="t('demandPlan')"
              :model-value="selectedPlanId"
              :options="demandPlanOptions"
              :disabled="isLoadingOptions || isLoadingBook"
              @update:model-value="selectedPlanId = $event"
            />
            <OfxSelectField
              :label="t('userView')"
              :model-value="selectedViewName"
              :options="planningBookViewOptions"
              :disabled="isLoadingOptions || isLoadingBook"
              @update:model-value="selectedViewName = $event"
            />
            <OfxToggleField
              :model-value="false"
              :label="t('referencePlan')"
              :description="t('referenceHelp')"
              disabled
              required-edition="Pro / Enterprise"
            />
          </div>
        </OfxSectionCard>

        <OfxSectionCard :title="t('collaboration')" :description="t('collaborationHelp')">
          <div class="workflow-grid">
            <button type="button" class="workflow-option workflow-option--selected text-left">
              <span class="workflow-option__title">{{ t('editBook') }}</span>
              <span>{{ t('editBookHelp') }}</span>
            </button>
            <button type="button" class="workflow-option workflow-option--locked text-left" disabled>
              <span class="workflow-option__title">{{ t('excelCollaboration') }} <OfxEditionAvailabilityMark edition-label="Pro / Enterprise" theme-mode="light" :size="12" /></span>
              <span>{{ t('excelHelp') }}</span>
            </button>
          </div>

          <template #actions>
            <OfxButton variant="secondary" icon="open" :disabled="!canOpenPlanningBook || isLoadingBook" @click="openPlanningBook">
              {{ isLoadingBook ? t('opening') : t('openBook') }}
            </OfxButton>
          </template>
        </OfxSectionCard>
      </div>

      <p v-if="!planningBook && errorMessage" class="message message-error" role="alert">{{ errorMessage }}</p>
      <OfxEmptyState
        v-if="!planningBook && !planningBookViews.length"
        :title="t('noViews')"
        :description="t('noViewsHelp')"
      />
      <OfxLoadingState v-else-if="!planningBook && isLoadingBook" :label="t('preparing')" />

      <div v-if="planningBook" class="flex h-full min-h-0 flex-col overflow-hidden">
        <section class="planning-book-workspace-header shrink-0 border-y px-4 py-2.5 shadow-[var(--ofx-shadow-md)] sm:px-5 lg:px-6 xl:px-8">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="planning-book-workspace-eyebrow text-[11px] font-semibold uppercase tracking-[0.18em]">{{ t('workspace') }}</div>
              <div class="planning-book-workspace-meta mt-1 flex flex-wrap items-center gap-2 text-xs">
                <span class="planning-book-workspace-name font-semibold">{{ planningBook.viewName }}</span>
                <span aria-hidden="true" class="planning-book-workspace-dot h-1 w-1 rounded-full"></span>
                <span>{{ openedPlanLabel }}</span>
              </div>
            </div>
            <OfxButton variant="filter" icon="filter" type="button" :disabled="isSaving || isExporting || Boolean(conflictingEditProposal)" @click="leavePlanningBook">
              {{ t('reopenSelection') }}
            </OfxButton>
          </div>
        </section>

        <p v-if="errorMessage" class="message-error shrink-0 border px-4 py-3 text-sm" role="alert">{{ errorMessage }}</p>

        <div class="planning-book-workspace-body min-h-0 flex-1 overflow-hidden">
          <LegacyPlanningBookGrid
            :planning-book="planningBook"
            height="100%"
            mode="demand"
            theme-mode="light"
            :pending-edit-count="pendingCells.size"
            :pending-edits="pendingEditList"
            :is-saving="isSaving || Boolean(conflictingEditProposal)"
            @edit="queueCellUpdate"
            @request-edit="handleGridEditAttempt"
            @unavailable-edit="handleUnavailableEdit"
          >
            <template #header-actions>
              <OfxButton variant="secondary" icon="open" size="compact" type="button" @click="logDialogOpen = true">Log</OfxButton>
              <OfxButton variant="secondary" icon="download" size="compact" type="button" :disabled="!canExportPlanningBook" @click="exportOpenedPlanningBook">
                {{ isExporting ? t('exporting') : t('exportXlsx') }}
              </OfxButton>
              <OfxButton variant="secondary" icon="refresh" size="compact" type="button" :disabled="isLoadingBook || isSaving || isExporting || Boolean(conflictingEditProposal)" @click="requestReload">
                {{ pendingCells.size ? t('discardLocal') : t('reload') }}
              </OfxButton>
              <OfxButton variant="primary" icon="save" size="compact"
                v-if="!planningBook.autoSubmitChanges"
                type="button"
                :disabled="!pendingCells.size || isSaving || isExporting || Boolean(conflictingEditProposal)"
                @click="savePendingChanges()"
              >
                {{ isSaving ? t('saving') : pendingCells.size ? t('saveBatchCount', { count: pendingCells.size }) : t('saveBatch') }}
              </OfxButton>
            </template>
          </LegacyPlanningBookGrid>
        </div>
      </div>
    </template>

    <OfxConfirmDialog
      :open="Boolean(conflictingEditProposal)"
      :title="t('conflictTitle')"
      :description="conflictDescription"
      :confirm-label="t('replaceAdjustments')"
      :cancel-label="t('keepAdjustments')"
      @cancel="conflictingEditProposal = null"
      @confirm="confirmConflictingEdit"
    />

    <OfxConfirmDialog
      :open="discardDialogOpen"
      :title="t('discardTitle')"
      :description="t('discardHelp')"
      :confirm-label="t('discard')"
      :cancel-label="t('keepEditing')"
      @cancel="discardDialogOpen = false"
      @confirm="confirmDiscardChanges"
    />

    <OfxModalDialog
      :open="logDialogOpen"
      :title="t('logTitle')"
      :description="t('logHelp')"
      @close="logDialogOpen = false"
    >
      <div v-if="workspaceLogEntries.length" class="space-y-2">
        <div v-for="entry in workspaceLogEntries" :key="entry" class="log-entry">{{ entry }}</div>
      </div>
      <div v-else class="log-empty">{{ t('emptyLog') }}</div>
    </OfxModalDialog>
  </DashboardPageLayout>
</template>

<style scoped>
.planning-book-selection-stack {
  display: grid;
  gap: 1.5rem;
}

.planning-book-workspace-header {
  border-color: var(--ofx-border);
  background: var(--ofx-surface-elevated);
}

.planning-book-workspace-eyebrow {
  color: var(--ofx-text-subtle);
}

.planning-book-workspace-meta {
  color: var(--ofx-text-muted);
}

.planning-book-workspace-name {
  color: var(--ofx-text);
}

.planning-book-workspace-dot {
  background: var(--ofx-border-strong);
}

.planning-book-workspace-body {
  background: var(--ofx-surface);
}

.selection-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
}

.workflow-grid {
  display: grid;
  gap: .75rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.workflow-option {
  display: grid;
  gap: .35rem;
  border: 1px solid var(--ofx-border);
  border-radius: 12px;
  background: var(--ofx-surface);
  padding: 1rem;
}

.workflow-option--selected {
  border-color: var(--ofx-primary);
  box-shadow: inset 0 0 0 1px var(--ofx-primary);
}

.workflow-option--locked {
  background: var(--ofx-muted);
  color: var(--ofx-text-muted);
  cursor: not-allowed;
}

.workflow-option__title {
  color: var(--ofx-text);
  font-size: .875rem;
  font-weight: 600;
}

.workflow-option span:not(.workflow-option__title) {
  color: var(--ofx-text-muted);
  font-size: .8rem;
  line-height: 1.35;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: .75rem;
}

.log-entry {
  border: 1px solid var(--ofx-border);
  border-radius: 12px;
  background: var(--ofx-surface-elevated);
  padding: .75rem 1rem;
  color: var(--ofx-text-muted);
  font-size: .875rem;
}

.log-empty {
  border: 1px dashed var(--ofx-border);
  border-radius: 12px;
  padding: 2rem 1rem;
  color: var(--ofx-text-muted);
  text-align: center;
  font-size: .875rem;
}

.muted {
  color: var(--ofx-text-muted);
  font-size: .875rem;
}

.message {
  margin-top: 1.25rem;
  border-radius: 14px;
  padding: .85rem 1rem;
  font-size: .875rem;
}

.message-error {
  border: 1px solid #f0b7b2;
  background: #fff8f7;
  color: #b42318;
}

@media (max-width: 720px) {
  .workflow-grid {
    grid-template-columns: 1fr;
  }
}
</style>
