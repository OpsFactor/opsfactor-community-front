<script setup lang="ts">
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { calendarBucketLabel } from '@opsfactor/front-core';
import { demandProfileMessages } from './demand-profile-messages';
import {
  OfxConfirmDialog,
  OfxEditionAvailabilityMark,
  OfxEmptyState,
  OfxPageHeader,
  OfxSectionCard,
  OfxSelectField,
  OfxTextField,
  OfxToggleField,
  TaskPageLayout,
} from '@opsfactor/front-shell';
import { httpClient } from '@/services/community-authentication.service';
import { loadCommunityUnitOfMeasureIds } from '@/services/community-option-catalog.service';
import { DemandExecutionProfilesInspectorService } from './demand-execution-profiles.service';
import {
  buildCommunityDemandExecutionProfileDraft,
  buildCommunityDemandExecutionProfileSaveRequest,
  type CommunityDemandExecutionProfile,
  type CommunityDemandExecutionProfileDraft,
} from './demand-execution-profiles.types';

const demandExecutionProfilesInspectorService = new DemandExecutionProfilesInspectorService(httpClient);
// Community evaluates each material and location after the split. These labels
// describe the fixed grain without sending editable aggregation levels to the API.
const { t } = useI18n({
  messages: {
    en: { ...demandProfileMessages.en, materialLevel: 'Material', locationLevel: 'Location' },
    'pt-BR': { ...demandProfileMessages['pt-BR'], materialLevel: 'Material', locationLevel: 'Localidade' },
  },
  useScope: 'local',
  inheritLocale: true,
});
import { fetchCalendarProfiles, requireCalendarProfile, type CalendarProfile } from '@/modules/calendar-profiles/calendar-profiles.service';

const calendars = ref<CalendarProfile[]>([]);
/** Format the calendar horizon without changing the server's stored value. */
function calendarPeriods(count: number | string | null | undefined): string {
  if (count == null || String(count).trim() === '') return t('notConfigured');
  const numericCount = Number(count);
  return Number.isFinite(numericCount) ? t('common.calendarPeriods', numericCount) : `${count} ${t('common.periods')}`;
}
const calendarOptions = computed(() => calendars.value.map((calendar) => ({
  value: calendar.id,
  label: `${calendar.id} — ${calendarBucketLabel(calendar.baseBucketSize, t)} · ${calendarPeriods(calendar.numberOfBasePeriods)}`,
})));
const newCalendarProfileId = ref('');
const selectedCalendar = computed(() => calendars.value.find((calendar) => calendar.id === draft.value?.calendarProfileId));
const profiles = ref<CommunityDemandExecutionProfile[]>([]);
const unitOfMeasureIds = ref<string[]>([]);
const selectedProfileId = ref('');
const draft = ref<CommunityDemandExecutionProfileDraft | null>(null);
const loading = ref(true);
const saving = ref(false);
const copying = ref(false);
const createDialogOpen = ref(false);
const copyDialogOpen = ref(false);
const newProfileId = ref('');
const newProfileDescription = ref('');
const copiedProfileId = ref('');
const copiedProfileDescription = ref('');
const errorMessage = ref<string | null>(null);
const resultMessage = ref<string | null>(null);

const isBusy = computed(() => loading.value || saving.value || copying.value);
const profileOptions = computed(() => [
  {
    value: '',
    label: profiles.value.length === 0 ? t('noProfiles') : t('selectProfile'),
  },
  ...profiles.value.map((profile) => ({
    value: profile.id,
    label: profile.description?.trim() ? `${profile.id} - ${profile.description}` : profile.id,
  })),
]);
const unitOfMeasureOptions = computed(() => [
  { value: '', label: t('noUom') },
  ...unitOfMeasureIds.value.map((unitOfMeasureId) => ({
    value: unitOfMeasureId,
    label: unitOfMeasureId,
  })),
]);

function toErrorMessage(error: unknown, fallback: string): string {

  return error instanceof Error ? error.message : fallback;

}

/**
 * Reloads the authoritative Community catalog and selects either the requested
 * profile or the first available profile, matching the canonical page behavior.
 */
async function loadProfiles(preferredProfileId = ''): Promise<void> {

  loading.value = true;
  errorMessage.value = null;

  try {
    const [loadedProfiles, loadedUnitOfMeasureIds, loadedCalendars] = await Promise.all([
      demandExecutionProfilesInspectorService.getProfiles(),
      loadCommunityUnitOfMeasureIds(),
      fetchCalendarProfiles(),
    ]);
    calendars.value = loadedCalendars;
    profiles.value = loadedProfiles;
    unitOfMeasureIds.value = loadedUnitOfMeasureIds;

    const profileIdToSelect = loadedProfiles.some((profile) => profile.id === preferredProfileId)
      ? preferredProfileId
      : loadedProfiles[0]?.id ?? '';
    selectProfileById(profileIdToSelect);
  } catch (error) {
    profiles.value = [];
    selectedProfileId.value = '';
    draft.value = null;
    errorMessage.value = toErrorMessage(error, t('loadFailed'));
  } finally {
    loading.value = false;
  }

}

/** Resolves a select value only through the authoritative catalog snapshot. */
function selectProfileById(profileId: string): void {

  selectedProfileId.value = profileId;
  const profile = profiles.value.find((candidate) => candidate.id === profileId);
  draft.value = profile === undefined ? null : buildCommunityDemandExecutionProfileDraft(profile);
  errorMessage.value = null;
  resultMessage.value = null;

}

/** Saves the complete Community-safe representation and reloads it afterwards. */
async function saveProfile(): Promise<void> {

  if (draft.value === null || isBusy.value) {
    return;
  }

  saving.value = true;
  errorMessage.value = null;
  resultMessage.value = null;

  try {
    requireCalendarProfile(calendars.value, draft.value.calendarProfileId);
    const snapshot = buildCommunityDemandExecutionProfileSaveRequest(draft.value);
    const response = await demandExecutionProfilesInspectorService.saveProfile(snapshot);
    await loadProfiles(snapshot.id);
    resultMessage.value = response.trim() || t('saved', { id: snapshot.id });
  } catch (error) {
    errorMessage.value = toErrorMessage(error, t('saveFailed'));
  } finally {
    saving.value = false;
  }

}

/** Opens creation without hiding it behind an edition gate. */
function openCreateDialog(): void {

  newProfileId.value = '';
  newProfileDescription.value = '';
  newCalendarProfileId.value = '';
  createDialogOpen.value = true;

}

/** Discards incomplete creation values. */
function closeCreateDialog(): void {

  createDialogOpen.value = false;
  newProfileId.value = '';
  newProfileDescription.value = '';
  newCalendarProfileId.value = '';

}

/** Creates a Community profile with explicit sell-out and no Enterprise fields. */
async function createProfile(): Promise<void> {

  const id = newProfileId.value.trim();
  if (id.length === 0) {
    errorMessage.value = t('requiredId');
    return;
  }
  if (profiles.value.some((profile) => profile.id === id)) {
    errorMessage.value = t('exists', { id });
    return;
  }

  saving.value = true;
  errorMessage.value = null;
  resultMessage.value = null;

  try {
    const snapshot = buildCommunityDemandExecutionProfileSaveRequest({
      id,
      description: newProfileDescription.value.trim() || id,
      calendarProfileId: requireCalendarProfile(calendars.value, newCalendarProfileId.value).id,
      constrainPlanEditPeriods: false,
      initialPlanEditPeriod: '',
      finalPlanEditPeriod: '',
      defaultDemandPlanningUomId: '',
    });
    await demandExecutionProfilesInspectorService.saveProfile(snapshot);
    closeCreateDialog();
    await loadProfiles(id);
    resultMessage.value = t('created', { id });
  } catch (error) {
    errorMessage.value = toErrorMessage(error, t('createFailed'));
  } finally {
    saving.value = false;
  }

}

/** Prepares a separate identifier while preserving the selected source profile. */
function openCopyDialog(): void {

  if (draft.value === null) {
    return;
  }

  copiedProfileId.value = `${draft.value.id}_COPY`;
  copiedProfileDescription.value = t('copyOf', { name: draft.value.description || draft.value.id });
  copyDialogOpen.value = true;

}

/** Clears transient copy values after cancel or a successful POST. */
function closeCopyDialog(): void {

  copyDialogOpen.value = false;
  copiedProfileId.value = '';
  copiedProfileDescription.value = '';

}

/** Copies only the fields supported by Community under a new identifier. */
async function copyProfile(): Promise<void> {

  if (draft.value === null) {
    return;
  }

  const id = copiedProfileId.value.trim();
  if (id.length === 0) {
    errorMessage.value = t('requiredNewId');
    return;
  }
  if (profiles.value.some((profile) => profile.id === id)) {
    errorMessage.value = t('exists', { id });
    return;
  }

  copying.value = true;
  errorMessage.value = null;
  resultMessage.value = null;

  try {
    const snapshot = buildCommunityDemandExecutionProfileSaveRequest({
      ...draft.value,
      id,
      description: copiedProfileDescription.value.trim() || id,
    });
    await demandExecutionProfilesInspectorService.saveProfile(snapshot);
    closeCopyDialog();
    await loadProfiles(id);
    resultMessage.value = t('copied', { id });
  } catch (error) {
    errorMessage.value = toErrorMessage(error, t('copyFailed'));
  } finally {
    copying.value = false;
  }

}

onMounted(async () => {

  await loadProfiles();

});
</script>

<template>
  <TaskPageLayout>
    <OfxPageHeader
      :eyebrow="t('area')"
      :title="t('title')"
      :description="t('intro')"
    >
      <template #actions>
        <div class="flex flex-wrap justify-end gap-2 items-center">
          <OfxButton variant="create" icon="new" type="button" :disabled="isBusy" @click="openCreateDialog">
            {{ t('newProfile') }}
          </OfxButton>
          <OfxButton variant="copy" icon="copy" type="button" :disabled="!draft || isBusy" @click="openCopyDialog">
            {{ t('copyProfile') }}
          </OfxButton>
          <OfxButton variant="primary" icon="save" type="button" :disabled="!draft || isBusy" @click="saveProfile">
            {{ saving ? t('saving') : t('save') }}
          </OfxButton>
        </div>
      </template>
    </OfxPageHeader>

    <p v-if="errorMessage" class="message message-error" role="alert">{{ errorMessage }}</p>
    <p v-if="resultMessage" class="message message-success" role="status">{{ resultMessage }}</p>

    <OfxSectionCard
      :title="t('selection')"
      :description="t('selectionHelp')"
    >
      <OfxSelectField
        :model-value="selectedProfileId"
        :label="t('executionProfile')"
        :options="profileOptions"
        :disabled="isBusy"
        :loading="loading"
        :loading-label="t('loading')"
        @update:model-value="selectProfileById"
      />
    </OfxSectionCard>

    <form v-if="draft" class="space-y-4" @submit.prevent="saveProfile">
      <div class="grid gap-4 xl:grid-cols-2 xl:items-start">
        <OfxSectionCard class="!h-auto min-w-0" :title="t('identity')" :description="t('identityHelp')">
          <div class="grid gap-4 md:grid-cols-2">
            <OfxTextField :model-value="draft.id" :label="t('profileId')" disabled />
            <OfxTextField v-model="draft.description" :label="t('profileDescription')" :disabled="isBusy" />
          </div>
        </OfxSectionCard>

        <OfxSectionCard class="!h-auto !overflow-visible min-w-0" :title="t('calendar')" :description="t('calendarHelp')">
          <div class="min-w-0 space-y-4">
            <OfxSelectField v-model="draft.calendarProfileId" :label="t('calendarProfile')" :options="calendarOptions" :disabled="isBusy">
              <template #label-action>
                <span class="group relative inline-flex">
                  <RouterLink to="/configuration/calendars" target="_blank" rel="noopener noreferrer" class="inline-flex h-5 w-5 items-center justify-center rounded text-[color:var(--ofx-text-muted)] hover:text-[color:var(--ofx-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ofx-primary)]" :aria-label="t('configureCalendar')">
                    <svg viewBox="0 0 20 20" fill="none" class="h-4 w-4" aria-hidden="true"><path d="M11.75 3.5h4.75v4.75M16.5 3.5l-7.25 7.25M15 11.25V15a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 15V6.5A1.5 1.5 0 0 1 5 5h3.75" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
                  </RouterLink>
                  <span role="tooltip" class="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-52 -translate-x-1/2 rounded-lg border border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-overlay)] px-2.5 py-2 text-xs font-normal text-[color:var(--ofx-text)] shadow-[var(--ofx-shadow-lg)] group-hover:block group-focus-within:block">{{ t('calendarTooltip') }}</span>
                </span>
              </template>
            </OfxSelectField>
            <dl v-if="selectedCalendar" class="grid grid-cols-2 gap-4 rounded-[10px] border border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface)] p-4">
              <div>
                <dt class="text-xs text-[color:var(--ofx-text-muted)]">{{ t('bucket') }}</dt>
                <dd class="mt-1 text-sm font-semibold text-[color:var(--ofx-text)]">{{ calendarBucketLabel(selectedCalendar.baseBucketSize, t) }}</dd>
              </div>
              <div>
                <dt class="text-xs text-[color:var(--ofx-text-muted)]">{{ t('horizon') }}</dt>
                <dd class="mt-1 text-sm font-semibold text-[color:var(--ofx-text)]">{{ calendarPeriods(selectedCalendar.numberOfBasePeriods) }}</dd>
              </div>
            </dl>
            <p v-if="!selectedCalendar" class="text-sm text-[color:var(--ofx-text-muted)]">{{ t('selectCalendar') }}</p>
          </div>
        </OfxSectionCard>

        <OfxSectionCard class="!h-auto min-w-0" :title="t('analysis')" :description="t('analysisHelp')">
          <div class="grid gap-4 md:grid-cols-2">
            <OfxSelectField
              model-value="Sell-out"
              :label="t('historicalDocument')"
              :options="[{ label: 'Sell-out', value: 'Sell-out' }]"
              locked
              locked-label="Pro / Enterprise"
            />
            <OfxSelectField
              v-model="draft.defaultDemandPlanningUomId"
              :label="t('defaultUom')"
              :options="unitOfMeasureOptions"
              :disabled="isBusy"
            />
            <OfxSelectField
              model-value="material"
              :label="t('materialMape')"
              :options="[{ label: t('materialLevel'), value: 'material' }]"
              locked
              locked-label="Pro / Enterprise"
            />
            <OfxSelectField
              model-value="location"
              :label="t('locationMape')"
              :options="[{ label: t('locationLevel'), value: 'location' }]"
              locked
              locked-label="Pro / Enterprise"
            />
          </div>
        </OfxSectionCard>

        <OfxSectionCard class="!h-auto min-w-0" :title="t('forecast')" :description="t('forecastHelp')">
          <div class="grid gap-4 md:grid-cols-2">
            <OfxSelectField
              model-value=""
              :label="t('defaultAutofit')"
              :options="[{ label: t('none'), value: '' }]"
              locked
              locked-label="Pro / Enterprise"
            />
            <div class="md:col-span-2">
              <OfxToggleField
                :model-value="false"
                :label="t('editWindow')"
                locked
                locked-label="Pro / Enterprise"
              />
            </div>
          </div>
        </OfxSectionCard>
      </div>

      <OfxSectionCard
        :title="t('autofit')"
        class="auto-fit-pro-section"
      >
        <template #actions>
          <OfxEditionAvailabilityMark edition-label="Pro / Enterprise" theme-mode="light" :size="12" />
        </template>
      </OfxSectionCard>
    </form>

    <OfxEmptyState
      v-else-if="!loading"
      :title="t('empty')"
      :description="t('emptyHelp')"
    />
  </TaskPageLayout>

  <OfxConfirmDialog
    :open="createDialogOpen"
    confirm-tone="create"
    :title="t('createTitle')"
    :description="t('createHelp')"
    :confirm-label="saving ? t('creating') : t('create')"
    :cancel-label="t('cancel')"
    @cancel="closeCreateDialog"
    @confirm="createProfile"
  >
    <div class="space-y-4">
      <OfxTextField v-model="newProfileId" :label="t('profileId')" placeholder="DP_MONTHLY_BASE" />
      <OfxTextField v-model="newProfileDescription" :label="t('profileDescription')" :placeholder="t('profileDescription')" />
      <OfxSelectField v-model="newCalendarProfileId" :label="t('calendarProfile')" :options="calendarOptions" />
    </div>
  </OfxConfirmDialog>

  <OfxConfirmDialog
    :open="copyDialogOpen"
    confirm-tone="copy"
    :title="t('copyTitle')"
    :description="draft ? t('copyHelp', { id: draft.id }) : ''"
    :confirm-label="copying ? t('copying') : t('copyProfile')"
    :cancel-label="t('cancel')"
    @cancel="closeCopyDialog"
    @confirm="copyProfile"
  >
    <div class="space-y-4">
      <OfxTextField
        v-model="copiedProfileId"
        :label="t('newId')"
        placeholder="DP_MONTHLY_COPY"
        :help-text="t('newIdHelp')"
      />
      <OfxTextField
        v-model="copiedProfileDescription"
        :label="t('newDescription')"
        :placeholder="t('descriptionPlaceholder')"
      />
    </div>
  </OfxConfirmDialog>
</template>

<style scoped>
.message {
  border-radius: 14px;
  padding: .85rem 1rem;
  font-size: .875rem;
}

.message-error {
  border: 1px solid #f0b7b2;
  background: #fff8f7;
  color: #b42318;
}

.message-success {
  border: 1px solid #9ad5b2;
  background: #f0fbf4;
  color: #146c43;
}

.auto-fit-pro-section :deep(.ofx-section-card__body) {
  display: none;
}
</style>
