<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { OfxButton, TaskPageLayout } from '@opsfactor/front-shell';
import { OfxPageHeader } from '@opsfactor/front-shell';
import { OfxDataTable } from '@opsfactor/front-shell';
import { OfxTableToolbar } from '@opsfactor/front-shell';
import { OfxTableCellText } from '@opsfactor/front-shell';
import { OfxSectionCard } from '@opsfactor/front-shell';
import { OfxEmptyState } from '@opsfactor/front-shell';
import { OfxLoadingState } from '@opsfactor/front-shell';
import { OfxConfirmDialog } from '@opsfactor/front-shell';
import type { OfxExportFormat } from '@opsfactor/front-shell';
import type { OfxTableColumn } from '@opsfactor/front-shell';
import type { SupplyPlanHistoryDto } from './supply-plans-history.types';

interface SupplyPlanHistoryRow extends Record<string, unknown>, SupplyPlanHistoryDto {
  rowKey: string;
  demandPlanIdDisplay?: number;
  demandPlanDescriptionDisplay?: string;
}

interface PlanHistoryNotification {
  tone: 'error' | 'success';
  title: string;
  description: string;
}

interface PlanHistoryNotifications {
  push: (notification: PlanHistoryNotification) => void;
}

const props = defineProps<{
  fetchSupplyPlanHistory: () => Promise<SupplyPlanHistoryDto[]>;
  deleteSupplyPlans: (plans: SupplyPlanHistoryDto[]) => Promise<string>;
  notifications: PlanHistoryNotifications;
}>();

const notifications = props.notifications;
const { t } = useI18n({ useScope: 'global' });
const tableRef = ref<InstanceType<typeof OfxDataTable> | null>(null);

const exportFormat = ref<OfxExportFormat>('xlsx');
const isLoading = ref(true);
const isDeleting = ref(false);
const loadError = ref<string | null>(null);
const confirmDeleteOpen = ref(false);

const plans = ref<SupplyPlanHistoryDto[]>([]);
const selectedPlans = ref<SupplyPlanHistoryRow[]>([]);

// Identify the plan before showing its execution and historical calendar context.
const columns = computed<OfxTableColumn[]>(() => [
  { field: 'supplyPlanId', header: t('planHistory.columns.supplyPlanId'), width: '8%', dataType: 'number-0' },
  { field: 'description', header: t('planHistory.columns.description'), width: '18%', dataType: 'text' },
  { field: 'executionProfileId', header: t('planHistory.columns.executionProfileId'), width: '12%', dataType: 'text' },
  { field: 'calendarProfileId', header: t('planHistory.columns.calendarProfileId'), width: '12%', dataType: 'text' },
  { field: 'beginsOn', header: t('planHistory.columns.beginsOn'), width: '10%', dataType: 'date' },
  { field: 'supplyNetworkVersionId', header: t('planHistory.columns.supplyNetworkVersionId'), width: '12%', dataType: 'text' },
  { field: 'demandPlanIdDisplay', header: t('planHistory.columns.demandPlanId'), width: '8%', dataType: 'number-0' },
  { field: 'demandPlanDescriptionDisplay', header: t('planHistory.columns.demandPlanDescription'), width: '16%', dataType: 'text' },
  { field: 'generatedBy', header: t('planHistory.columns.generatedBy'), width: '10%', dataType: 'text' },
  { field: 'timeOfExecution', header: t('planHistory.columns.timeOfExecution'), width: '12%', dataType: 'datetime' },
]);

const rows = computed<SupplyPlanHistoryRow[]>(() =>
  plans.value.map((plan) => ({
    ...plan,
    rowKey: String(plan.supplyPlanId),
    demandPlanIdDisplay: plan.demandPlanDTO?.demandPlanId,
    demandPlanDescriptionDisplay: plan.demandPlanDTO?.description,
  })),
);

const selectedPlanIds = computed(() => selectedPlans.value.map((plan) => plan.supplyPlanId));
const selectedPlanListLabel = computed(() => selectedPlanIds.value.join(', '));

function formatError(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return t('planHistory.supply.unexpected');
}

function toDeletePayload(plan: SupplyPlanHistoryRow): SupplyPlanHistoryDto {
  return {
    supplyPlanId: plan.supplyPlanId,
    supplyNetworkVersionId: plan.supplyNetworkVersionId,
    executionProfileId: plan.executionProfileId,
    description: plan.description,
    bucketSize: plan.bucketSize,
    timeOfExecution: plan.timeOfExecution,
    beginsOn: plan.beginsOn,
    generatedBy: plan.generatedBy,
    demandPlanDTO: plan.demandPlanDTO,
  };
}

async function loadPlans(options: { silent?: boolean } = {}) {
  if (!options.silent) {
    isLoading.value = true;
  }

  loadError.value = null;

  try {
    plans.value = await props.fetchSupplyPlanHistory();
  } catch (error) {
    loadError.value = formatError(error);

    if (options.silent) {
      notifications.push({
        tone: 'error',
        title: t('planHistory.supply.refreshFailed'),
        description: loadError.value,
      });
    }
  } finally {
    isLoading.value = false;
  }
}

function handleSelectionChange(selection: Record<string, unknown>[]) {
  selectedPlans.value = selection as unknown as SupplyPlanHistoryRow[];
}

function clearSelection() {
  tableRef.value?.clearSelection();
  selectedPlans.value = [];
}

function handleExport() {
  tableRef.value?.exportData(exportFormat.value);
}

async function confirmDeleteSelection() {
  if (!selectedPlans.value.length) return;

  isDeleting.value = true;

  try {
    const payload = selectedPlans.value.map(toDeletePayload);
    const responseMessage = await props.deleteSupplyPlans(payload);

    confirmDeleteOpen.value = false;
    clearSelection();
    await loadPlans({ silent: true });

    const requestedIds = payload.map((plan) => plan.supplyPlanId);
    const remainingIds = new Set(plans.value.map((plan) => plan.supplyPlanId));
    const stillVisible = requestedIds.filter((id) => remainingIds.has(id));

    notifications.push({
      tone: 'success',
      title: t('planHistory.deletionSubmitted'),
      description: stillVisible.length
        ? `${responseMessage} ${t('planHistory.asyncNotice')}`
        : responseMessage,
    });
  } catch (error) {
    notifications.push({
      tone: 'error',
      title: t('planHistory.supply.deleteFailed'),
      description: formatError(error),
    });
  } finally {
    isDeleting.value = false;
  }
}

onMounted(() => {
  loadPlans();
});
</script>

<template>
  <TaskPageLayout>
    <OfxPageHeader :eyebrow="t('planHistory.supply.eyebrow')" :title="t('planHistory.supply.title')" />

    <div class="space-y-4">
      <OfxSectionCard>
        <div v-if="isLoading" class="space-y-4">
          <OfxLoadingState :label="t('planHistory.supply.loading')" />
        </div>

        <div v-else-if="loadError && !rows.length" class="space-y-4">
          <OfxEmptyState :title="t('planHistory.supply.unavailable')" :description="loadError">
            <OfxButton variant="secondary" icon="refresh"
              @click="loadPlans()"
            >
              {{ t('planHistory.retry') }}
            </OfxButton>
          </OfxEmptyState>
        </div>

        <div v-else class="space-y-4">
          <div
            v-if="loadError && rows.length"
            class="rounded-lg border border-[color:rgb(211_155_42_/_0.24)] bg-[color:rgb(211_155_42_/_0.1)] px-4 py-3 text-sm text-[color:var(--ofx-text-warning)]"
          >
            {{ loadError }}
          </div>

          <OfxTableToolbar
            :results-label="t('planHistory.supply.count', rows.length)"
            :download-format="exportFormat"
            @update:download-format="exportFormat = $event"
            @download="handleExport"
          >
            <template #actions>
              <OfxButton variant="danger" icon="delete"
                :disabled="!selectedPlans.length || isDeleting"
                @click="confirmDeleteOpen = true"
              >
                {{ isDeleting ? t('planHistory.deleting') : `${t('planHistory.deleteSelected')}${selectedPlans.length ? ` (${selectedPlans.length})` : ''}` }}
              </OfxButton>
            </template>
          </OfxTableToolbar>

          <OfxDataTable
            ref="tableRef"
            :rows="rows"
            :columns="columns"
            row-key="rowKey"
            :dense="true"
            :pagination="true"
            :page-size="10"
            :auto-page-size="false"
            :page-size-options="false"
            export-base-name="supply-plans-history"
            selection-mode="multiple"
            :selection-checkboxes="true"
            @selection-change="handleSelectionChange"
          >
            <template #empty>
              <OfxEmptyState
                :title="t('planHistory.supply.emptyTitle')"
                :description="t('planHistory.supply.emptyDescription')"
              />
            </template>

            <template #cell-supplyPlanId="{ value }">
              <OfxTableCellText :value="String(value || '')" />
            </template>

            <template #cell-description="{ row }">
              <OfxTableCellText :value="String(row.description || '')" :fallback="t('planHistory.supply.unnamed')" />
            </template>

            <template #cell-generatedBy="{ value }">
              <OfxTableCellText :value="String(value || '')" :fallback="t('planHistory.system')" />
            </template>

            <template #cell-supplyNetworkVersionId="{ value }">
              <OfxTableCellText :value="String(value || '')" :fallback="t('planHistory.notInformed')" />
            </template>

            <template #cell-executionProfileId="{ value }">
              <OfxTableCellText :value="String(value || '')" :fallback="t('planHistory.notInformed')" />
            </template>

            <template #cell-demandPlanDescriptionDisplay="{ value }">
              <OfxTableCellText :value="String(value || '')" :fallback="t('planHistory.supply.noDemand')" />
            </template>
          </OfxDataTable>
        </div>
      </OfxSectionCard>
    </div>

    <OfxConfirmDialog
      :open="confirmDeleteOpen"
      :title="t('planHistory.supply.confirmTitle')"
      confirm-tone="danger"
      :confirm-label="isDeleting ? t('planHistory.submitting') : t('planHistory.deleteSelected')"
      :cancel-label="t('planHistory.keepPlans')"
      @cancel="!isDeleting ? (confirmDeleteOpen = false) : undefined"
      @confirm="!isDeleting ? confirmDeleteSelection() : undefined"
    >
      <div class="space-y-4">
        <div class="rounded-lg border border-[color:rgb(211_155_42_/_0.24)] bg-[color:rgb(211_155_42_/_0.08)] px-4 py-3 text-sm text-[color:var(--ofx-text-warning)]">
          {{ t('planHistory.supply.background') }}
        </div>

        <div class="rounded-lg border border-[color:rgb(208_69_95_/_0.24)] bg-[color:rgb(208_69_95_/_0.08)] px-4 py-3 text-sm text-[color:var(--ofx-text-danger)]">
          {{ t('planHistory.supply.warning') }}
        </div>

        <div class="rounded-lg border border-[color:var(--ofx-border)] bg-[color:var(--ofx-bg-subtle)] px-4 py-3">
          <div class="text-xs uppercase tracking-[0.14em] text-[color:var(--ofx-text-subtle)]">{{ t('planHistory.selectedIds') }}</div>
          <div class="mt-2 text-sm font-medium text-[color:var(--ofx-text)]">
            {{ selectedPlanListLabel }}
          </div>
        </div>
      </div>
    </OfxConfirmDialog>
  </TaskPageLayout>
</template>
