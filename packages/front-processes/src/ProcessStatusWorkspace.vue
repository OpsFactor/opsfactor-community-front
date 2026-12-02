<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  OfxActiveFilterChips,
  OfxButton,
  OfxConfirmDialog,
  OfxDataTable,
  OfxEmptyState,
  OfxEntityMultiSelect,
  OfxLoadingState,
  OfxPageHeader,
  OfxSectionCard,
  OfxTableCellText,
  OfxTableToolbar,
  OfxTextField,
  TaskPageLayout,
  type OfxExportFormat,
  type OfxTableColumn,
} from '@opsfactor/front-shell';
import { OfxFilterBar } from '@opsfactor/front-shell';
import {
  deriveProcessTaskState,
  deriveScheduledCronTaskState,
  getProcessExecutionRows,
  getScheduledCronRows,
  type ProcessStatusTask,
} from '@opsfactor/front-core';

interface OfxFilterChip {
  key: string;
  label: string;
}

interface OfxSelectOption {
  label: string;
  value: string;
}

interface ProcessStatusNotification {
  tone: 'error' | 'success';
  title: string;
  description: string;
}

interface ProcessStatusNotifications {
  push: (notification: ProcessStatusNotification) => void;
}

const props = defineProps<{
  fetchProcessStatusTasks: () => Promise<ProcessStatusTask[]>;
  deleteProcessStatusTasks: (tasks: ProcessStatusTask[]) => Promise<string>;
  notifications: ProcessStatusNotifications;
}>();

interface ProcessStatusRow extends ProcessStatusTask {
  state: string;
}

interface ScheduledCronRow extends ProcessStatusRow {
  lastStartTime: string | null;
  lastEndTime: string | null;
  lastErrorMessage: string;
}

const notifications = props.notifications;
const { t } = useI18n({ useScope: 'global' });
const stateLabel = (state: string) => t(`processStatus.states.${state.replace(/\s/g, '')}`, state);
const executionTableRef = ref<InstanceType<typeof OfxDataTable> | null>(null);
const cronTableRef = ref<InstanceType<typeof OfxDataTable> | null>(null);

const exportFormat = ref<OfxExportFormat>('xlsx');
const isLoading = ref(true);
const isDeleting = ref(false);
const loadError = ref<string | null>(null);
const confirmDeleteOpen = ref(false);

const tasks = ref<ProcessStatusTask[]>([]);
const selectedExecutionRows = ref<ProcessStatusRow[]>([]);
const selectedCronRows = ref<ScheduledCronRow[]>([]);

const selectedProcessTypes = ref<string[]>([]);
const selectedTaskTypes = ref<string[]>([]);
const selectedOwners = ref<string[]>([]);
const selectedStates = ref<string[]>([]);
const searchTerm = ref('');

const executionColumns = computed<OfxTableColumn[]>(() => [
  { field: 'taskId', header: t('processStatus.columns.taskId'), width: '10%', dataType: 'text' },
  { field: 'processType', header: t('processStatus.columns.processType'), width: '14%', dataType: 'text' },
  { field: 'taskType', header: t('processStatus.columns.taskType'), width: '14%', dataType: 'text' },
  { field: 'description', header: t('processStatus.columns.description'), width: '23%', dataType: 'text' },
  { field: 'state', header: t('processStatus.columns.state'), width: '10%', dataType: 'text' },
  { field: 'userId', header: t('processStatus.columns.userId'), width: '10%', dataType: 'text' },
  { field: 'scheduledExecutionTime', header: t('processStatus.columns.scheduledExecutionTime'), width: '11%', dataType: 'datetime' },
  { field: 'startTime', header: t('processStatus.columns.startTime'), width: '10%', dataType: 'datetime' },
  { field: 'endTime', header: t('processStatus.columns.endTime'), width: '10%', dataType: 'datetime' },
  { field: 'errorMessage', header: t('processStatus.columns.errorMessage'), width: '18%', dataType: 'text', agGridColDef: { wrapText: true, autoHeight: true }, cellStyle: { whiteSpace: 'normal', lineHeight: '1.5', paddingTop: '8px', paddingBottom: '8px' } },
]);

const cronColumns = computed<OfxTableColumn[]>(() => [
  { field: 'taskId', header: t('processStatus.columns.taskId'), width: '12%', dataType: 'text' },
  { field: 'processType', header: t('processStatus.columns.processType'), width: '16%', dataType: 'text' },
  { field: 'description', header: t('processStatus.columns.description'), width: '22%', dataType: 'text' },
  { field: 'state', header: t('processStatus.columns.state'), width: '10%', dataType: 'text' },
  { field: 'cronExpression', header: t('processStatus.columns.cronExpression'), width: '12%', dataType: 'text' },
  { field: 'timeZone', header: t('processStatus.columns.timeZone'), width: '10%', dataType: 'text' },
  { field: 'userId', header: t('processStatus.columns.userId'), width: '10%', dataType: 'text' },
  { field: 'taskCreationTime', header: t('processStatus.columns.taskCreationTime'), width: '11%', dataType: 'datetime' },
  { field: 'lastStartTime', header: t('processStatus.columns.lastStartTime'), width: '11%', dataType: 'datetime' },
  { field: 'lastEndTime', header: t('processStatus.columns.lastEndTime'), width: '11%', dataType: 'datetime' },
  { field: 'lastErrorMessage', header: t('processStatus.columns.lastErrorMessage'), width: '18%', dataType: 'text', agGridColDef: { wrapText: true, autoHeight: true }, cellStyle: { whiteSpace: 'normal', lineHeight: '1.5', paddingTop: '8px', paddingBottom: '8px' } },
]);

const executionRows = computed<ProcessStatusRow[]>(() =>
  getProcessExecutionRows(tasks.value).map((task) => ({
    ...task,
    state: deriveProcessTaskState(task),
  })),
);

const scheduledCronRows = computed<ScheduledCronRow[]>(() =>
  getScheduledCronRows(tasks.value).map((task) => ({
    ...task,
    state: deriveScheduledCronTaskState(task),
    lastStartTime: task.startTime,
    lastEndTime: task.endTime,
    lastErrorMessage: task.errorMessage,
  })),
);

const rows = computed<Array<ProcessStatusRow | ScheduledCronRow>>(() => [
  ...executionRows.value,
  ...scheduledCronRows.value,
]);

const selectedRows = computed<Array<ProcessStatusRow | ScheduledCronRow>>(() => [
  ...selectedExecutionRows.value,
  ...selectedCronRows.value,
]);

const processTypeOptions = computed<OfxSelectOption[]>(() =>
  Array.from(new Set(rows.value.map((row) => row.processType).filter(Boolean)))
    .sort((left, right) => left.localeCompare(right))
    .map((value) => ({ label: value, value })),
);

const taskTypeOptions = computed<OfxSelectOption[]>(() =>
  Array.from(new Set(rows.value.map((row) => row.taskType).filter(Boolean)))
    .sort((left, right) => left.localeCompare(right))
    .map((value) => ({ label: value, value })),
);

const ownerOptions = computed<OfxSelectOption[]>(() =>
  Array.from(new Set(rows.value.map((row) => row.userId).filter(Boolean)))
    .sort((left, right) => left.localeCompare(right))
    .map((value) => ({ label: value, value })),
);

const stateOptions = computed<OfxSelectOption[]>(() => [
  { label: 'Running', value: 'Running' },
  { label: 'Active', value: 'Active' },
  { label: 'Paused', value: 'Paused' },
  { label: 'Scheduled', value: 'Scheduled' },
  { label: 'Completed', value: 'Completed' },
  { label: 'Failed', value: 'Failed' },
  { label: 'Last Failed', value: 'Last Failed' },
  { label: 'Queued', value: 'Queued' },
].map(({ value }) => ({ label: stateLabel(value), value })));

function matchesFilters(row: ProcessStatusRow | ScheduledCronRow) {
  const query = searchTerm.value.trim().toLowerCase();

  const matchesProcessType = !selectedProcessTypes.value.length || selectedProcessTypes.value.includes(row.processType);
  const matchesTaskType = !selectedTaskTypes.value.length || selectedTaskTypes.value.includes(row.taskType);
  const matchesOwner = !selectedOwners.value.length || selectedOwners.value.includes(row.userId);
  const matchesState = !selectedStates.value.length || selectedStates.value.includes(row.state);
  const matchesQuery = !query || [
    row.taskId,
    row.description,
    row.errorMessage,
    'lastErrorMessage' in row ? row.lastErrorMessage : '',
    row.userId,
    row.processType,
    row.taskType,
    row.taskInstance,
    row.cronExpression,
  ].some((value) => String(value ?? '').toLowerCase().includes(query));

  return matchesProcessType && matchesTaskType && matchesOwner && matchesState && matchesQuery;
}

const filteredExecutionRows = computed(() => executionRows.value.filter(matchesFilters));
const filteredCronRows = computed(() => scheduledCronRows.value.filter(matchesFilters));

const activeChips = computed<OfxFilterChip[]>(() => [
  ...selectedProcessTypes.value.map((value) => ({ key: `process:${value}`, label: `${t('processStatus.process')}: ${value}` })),
  ...selectedTaskTypes.value.map((value) => ({ key: `task:${value}`, label: `${t('processStatus.task')}: ${value}` })),
  ...selectedOwners.value.map((value) => ({ key: `owner:${value}`, label: `${t('processStatus.columns.userId')}: ${value}` })),
  ...selectedStates.value.map((value) => ({ key: `state:${value}`, label: `${t('processStatus.columns.state')}: ${stateLabel(value)}` })),
  ...(searchTerm.value.trim() ? [{ key: 'query', label: `${t('processStatus.search')}: ${searchTerm.value.trim()}` }] : []),
]);

const selectedIdsLabel = computed(() => selectedRows.value.map((row) => row.taskId).filter(Boolean).join(', '));

function formatError(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return t('processStatus.unexpectedError');
}

async function loadTasks(options: { silent?: boolean } = {}) {
  if (!options.silent) {
    isLoading.value = true;
  }

  loadError.value = null;

  try {
    tasks.value = await props.fetchProcessStatusTasks();
  } catch (error) {
    loadError.value = formatError(error);

    if (options.silent) {
      notifications.push({
        tone: 'error',
        title: t('processStatus.refreshFailed'),
        description: loadError.value,
      });
    }
  } finally {
    isLoading.value = false;
  }
}

function clearSelection() {
  executionTableRef.value?.clearSelection();
  cronTableRef.value?.clearSelection();
  selectedExecutionRows.value = [];
  selectedCronRows.value = [];
}

function handleExecutionSelectionChange(selection: Record<string, unknown>[]) {
  selectedExecutionRows.value = selection as ProcessStatusRow[];
}

function handleCronSelectionChange(selection: Record<string, unknown>[]) {
  selectedCronRows.value = selection as ScheduledCronRow[];
}

function handleExecutionExport() {
  executionTableRef.value?.exportData(exportFormat.value);
}

function handleCronExport() {
  cronTableRef.value?.exportData(exportFormat.value);
}

function clearFilters() {
  selectedProcessTypes.value = [];
  selectedTaskTypes.value = [];
  selectedOwners.value = [];
  selectedStates.value = [];
  searchTerm.value = '';
}

function removeChip(key: string) {
  const [group, value] = key.split(':');

  if (group === 'process') {
    selectedProcessTypes.value = selectedProcessTypes.value.filter((item) => item !== value);
    return;
  }
  if (group === 'task') {
    selectedTaskTypes.value = selectedTaskTypes.value.filter((item) => item !== value);
    return;
  }
  if (group === 'owner') {
    selectedOwners.value = selectedOwners.value.filter((item) => item !== value);
    return;
  }
  if (group === 'state') {
    selectedStates.value = selectedStates.value.filter((item) => item !== value);
    return;
  }
  if (group === 'query') {
    searchTerm.value = '';
  }
}

async function confirmDeleteSelection() {
  if (!selectedRows.value.length) return;

  isDeleting.value = true;

  try {
    const payload = selectedRows.value.map((row) => {
      const { state, ...task } = row;
      delete (task as Partial<ScheduledCronRow>).lastStartTime;
      delete (task as Partial<ScheduledCronRow>).lastEndTime;
      delete (task as Partial<ScheduledCronRow>).lastErrorMessage;
      return task as ProcessStatusTask;
    });
    const responseMessage = await props.deleteProcessStatusTasks(payload);

    confirmDeleteOpen.value = false;
    clearSelection();
    await loadTasks({ silent: true });

    notifications.push({
      tone: 'success',
      title: t('processStatus.deleteSubmitted'),
      description: responseMessage || t('processStatus.deleteSubmittedDescription'),
    });
  } catch (error) {
    notifications.push({
      tone: 'error',
      title: t('processStatus.deleteFailed'),
      description: formatError(error),
    });
  } finally {
    isDeleting.value = false;
  }
}

function stateTone(state: string) {
  if (state === 'Running') return 'bg-[color:rgb(47_155_113_/_0.12)] text-[color:var(--ofx-text-success)] border-[color:rgb(47_155_113_/_0.22)]';
  if (state === 'Active') return 'bg-[color:rgb(47_155_113_/_0.12)] text-[color:var(--ofx-text-success)] border-[color:rgb(47_155_113_/_0.22)]';
  if (state === 'Paused') return 'bg-[color:var(--ofx-bg-subtle)] text-[color:var(--ofx-text-muted)] border-[color:var(--ofx-border)]';
  if (state === 'Scheduled') return 'bg-[color:rgb(211_155_42_/_0.12)] text-[color:var(--ofx-text-warning)] border-[color:rgb(211_155_42_/_0.24)]';
  if (state === 'Failed') return 'bg-[color:rgb(208_69_95_/_0.12)] text-[color:var(--ofx-text-danger)] border-[color:rgb(208_69_95_/_0.22)]';
  if (state === 'Last Failed') return 'bg-[color:rgb(208_69_95_/_0.12)] text-[color:var(--ofx-text-danger)] border-[color:rgb(208_69_95_/_0.22)]';
  if (state === 'Completed') return 'bg-[color:rgb(40_115_217_/_0.12)] text-[color:var(--ofx-accent)] border-[color:rgb(40_115_217_/_0.22)]';
  return 'bg-[color:var(--ofx-bg-subtle)] text-[color:var(--ofx-text-muted)] border-[color:var(--ofx-border)]';
}

onMounted(() => {
  loadTasks();
});
</script>

<template>
  <TaskPageLayout>
    <OfxPageHeader :eyebrow="t('processStatus.processes')" :title="t('processStatus.title')" />

    <OfxFilterBar :title="t('processStatus.filters')" :description="t('processStatus.filterDescription')">
      <OfxEntityMultiSelect v-model="selectedProcessTypes" :label="t('processStatus.columns.processType')" :options="processTypeOptions" :placeholder="t('processStatus.allProcesses')" />
      <OfxEntityMultiSelect v-model="selectedTaskTypes" :label="t('processStatus.columns.taskType')" :options="taskTypeOptions" :placeholder="t('processStatus.allTasks')" />
      <OfxEntityMultiSelect v-model="selectedOwners" :label="t('processStatus.columns.userId')" :options="ownerOptions" :placeholder="t('processStatus.allUsers')" />
      <OfxEntityMultiSelect v-model="selectedStates" :label="t('processStatus.columns.state')" :options="stateOptions" :placeholder="t('processStatus.allStates')" />
      <OfxTextField v-model="searchTerm" :label="t('processStatus.search')" :placeholder="t('processStatus.searchPlaceholder')" />
      <template #actions>
        <OfxButton variant="filter" icon="filter" size="compact" @click="clearFilters">{{ t('processStatus.resetFilters') }}</OfxButton>
      </template>
    </OfxFilterBar>

    <OfxActiveFilterChips :chips="activeChips" @remove="removeChip" @clear="clearFilters" />

    <div class="space-y-4">
      <OfxSectionCard>
        <div v-if="isLoading" class="space-y-4">
          <OfxLoadingState :label="t('processStatus.loadingTasks')" />
        </div>

        <div v-else-if="loadError && !filteredExecutionRows.length && !filteredCronRows.length" class="space-y-4">
          <OfxEmptyState :title="t('processStatus.unavailable')" :description="loadError">
            <OfxButton variant="secondary" icon="refresh"
              @click="loadTasks()"
            >
              {{ t('processStatus.retry') }}
            </OfxButton>
          </OfxEmptyState>
        </div>

        <div v-else class="space-y-4">
          <div
            v-if="loadError && (filteredExecutionRows.length || filteredCronRows.length)"
            class="rounded-lg border border-[color:rgb(211_155_42_/_0.24)] bg-[color:rgb(211_155_42_/_0.1)] px-4 py-3 text-sm text-[color:var(--ofx-text-warning)]"
          >
            {{ loadError }}
          </div>

          <div class="text-sm font-semibold text-[color:var(--ofx-text)]">{{ t('processStatus.executions') }}</div>
          <OfxTableToolbar
            :results-label="t('processStatus.executionCount', filteredExecutionRows.length)"
            :download-format="exportFormat"
            @update:download-format="exportFormat = $event"
            @download="handleExecutionExport"
          >
            <template #actions>
              <OfxButton variant="secondary" icon="refresh"
                :disabled="isLoading || isDeleting"
                @click="loadTasks({ silent: true })"
              >
                {{ isLoading ? t('processStatus.loading') : t('processStatus.refresh') }}
              </OfxButton>
              <OfxButton variant="danger" icon="delete"
                :disabled="!selectedRows.length || isDeleting"
                @click="confirmDeleteOpen = true"
              >
                {{ isDeleting ? t('processStatus.deleting') : `${t('processStatus.deleteSelected')}${selectedRows.length ? ` (${selectedRows.length})` : ''}` }}
              </OfxButton>
            </template>
          </OfxTableToolbar>

          <OfxDataTable
            ref="executionTableRef"
            :rows="filteredExecutionRows"
            :columns="executionColumns"
            row-key="rowKey"
            :dense="true"
            :pagination="true"
            :page-size="10"
            :auto-page-size="false"
            :page-size-options="false"
            export-base-name="process-status"
            selection-mode="multiple"
            :selection-checkboxes="true"
            @selection-change="handleExecutionSelectionChange"
          >
            <template #empty>
              <OfxEmptyState
                :title="t('processStatus.noExecutions')"
                :description="t('processStatus.noExecutionsDescription')"
              />
            </template>

            <template #cell-taskId="{ row }">
              <OfxTableCellText :value="String(row.taskId || row.taskInstance || '')" :fallback="t('processStatus.noId')" />
            </template>

            <template #cell-description="{ row }">
              <OfxTableCellText :value="String(row.description || row.cronExpression || '')" :fallback="t('processStatus.noDescription')" />
            </template>

            <template #cell-state="{ value }">
              <span :class="['inline-flex rounded-[var(--ofx-radius-pill)] border px-2.5 py-1 text-xs font-medium', stateTone(String(value))]">
                {{ stateLabel(String(value)) }}
              </span>
            </template>

            <template #cell-errorMessage="{ value }">
              <div
                class="whitespace-normal break-words text-sm"
                :class="value ? 'text-[color:var(--ofx-text-danger)]' : 'text-[color:var(--ofx-text-muted)]'"
              >
                {{ String(value || '').trim() || t('processStatus.noErrors') }}
              </div>
            </template>
          </OfxDataTable>

          <div class="border-t border-[color:var(--ofx-border)] pt-4">
            <div class="mb-4 text-sm font-semibold text-[color:var(--ofx-text)]">{{ t('processStatus.cronTasks') }}</div>
            <OfxTableToolbar
              :results-label="t('processStatus.cronCount', filteredCronRows.length)"
              :download-format="exportFormat"
              @update:download-format="exportFormat = $event"
              @download="handleCronExport"
            />

            <OfxDataTable
              ref="cronTableRef"
              :rows="filteredCronRows"
              :columns="cronColumns"
              row-key="rowKey"
              :dense="true"
              :pagination="true"
              :page-size="10"
              :auto-page-size="false"
              :page-size-options="false"
              export-base-name="scheduled-cron-tasks"
              selection-mode="multiple"
              :selection-checkboxes="true"
              @selection-change="handleCronSelectionChange"
            >
              <template #empty>
                <OfxEmptyState
                  :title="t('processStatus.noCronTasks')"
                  :description="t('processStatus.noCronTasksDescription')"
                />
              </template>

              <template #cell-taskId="{ row }">
                <OfxTableCellText :value="String(row.taskId || '')" :fallback="t('processStatus.noId')" />
              </template>

              <template #cell-description="{ row }">
                <OfxTableCellText :value="String(row.description || row.cronExpression || '')" :fallback="t('processStatus.noDescription')" />
              </template>

              <template #cell-state="{ value }">
                <span :class="['inline-flex rounded-[var(--ofx-radius-pill)] border px-2.5 py-1 text-xs font-medium', stateTone(String(value))]">
                  {{ stateLabel(String(value)) }}
                </span>
              </template>

              <template #cell-lastErrorMessage="{ value }">
                <div
                  class="whitespace-normal break-words text-sm"
                  :class="value ? 'text-[color:var(--ofx-text-danger)]' : 'text-[color:var(--ofx-text-muted)]'"
                >
                  {{ String(value || '').trim() || t('processStatus.noErrors') }}
                </div>
              </template>
            </OfxDataTable>
          </div>
        </div>
      </OfxSectionCard>
    </div>

    <OfxConfirmDialog
      :open="confirmDeleteOpen"
      :title="t('processStatus.confirmDelete')"
      confirm-tone="danger"
      :confirm-label="isDeleting ? t('processStatus.submitting') : t('processStatus.confirmDeleteButton')"
      :cancel-label="t('processStatus.keepTasks')"
      @cancel="!isDeleting ? (confirmDeleteOpen = false) : undefined"
      @confirm="!isDeleting ? confirmDeleteSelection() : undefined"
    >
      <div class="space-y-4">
        <div class="rounded-lg border border-[color:rgb(211_155_42_/_0.24)] bg-[color:rgb(211_155_42_/_0.08)] px-4 py-3 text-sm text-[color:var(--ofx-text-warning)]">
          {{ t('processStatus.deleteBackground') }}
        </div>

        <div class="rounded-lg border border-[color:rgb(208_69_95_/_0.24)] bg-[color:rgb(208_69_95_/_0.08)] px-4 py-3 text-sm text-[color:var(--ofx-text-danger)]">
          {{ t('processStatus.deleteWarning') }}
        </div>

        <div class="rounded-lg border border-[color:var(--ofx-border)] bg-[color:var(--ofx-bg-subtle)] px-4 py-3">
          <div class="text-xs uppercase tracking-[0.14em] text-[color:var(--ofx-text-subtle)]">{{ t('processStatus.selectedIds') }}</div>
          <div class="mt-2 text-sm font-medium text-[color:var(--ofx-text)]">
            {{ selectedIdsLabel }}
          </div>
        </div>
      </div>
    </OfxConfirmDialog>
  </TaskPageLayout>
</template>
