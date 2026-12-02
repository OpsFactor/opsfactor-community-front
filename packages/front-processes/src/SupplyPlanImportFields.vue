<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { OfxButton, OfxPeriodPicker, OfxSelectField, OfxTextField } from '@opsfactor/front-shell';
import {
  supplyPlanImportFileSlots,
  supplyPlanImportMessages,
  type SupplyPlanImportDraft,
  type SupplyPlanImportFileField,
  type SupplyPlanImportFileType,
} from './supply-plan-file-import';

const { t } = useI18n({ useScope: 'local', messages: supplyPlanImportMessages });

type SelectOption = { value: string | number | boolean | null; label: string };

const props = defineProps<{
  draft: SupplyPlanImportDraft;
  supplyNetworkOptions: SelectOption[];
  demandPlanOptions: SelectOption[];
  executionProfileOptions: SelectOption[];
  firstPeriodBucket?: string;
  fileInputClass: string;
  supportsFreight: boolean;
  submitting: boolean;
  downloadingTemplate: SupplyPlanImportFileType | null;
}>();

const emit = defineEmits<{
  downloadTemplate: [type: SupplyPlanImportFileType];
}>();

const buckets = computed(() => [
  { value: 'Daily', label: t('daily') },
  { value: 'Weekly', label: t('weekly') },
  { value: 'Monthly', label: t('monthly') },
]);
const supportedBucket = computed(() => ['Daily', 'Weekly', 'Monthly', 'Yearly'].includes(props.firstPeriodBucket ?? ''));
const visibleSlots = computed(() => supplyPlanImportFileSlots.filter(({ type }) => type !== 'freight' || props.supportsFreight));

function selectFile(field: SupplyPlanImportFileField, event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) props.draft.files[field] = file;
  input.value = '';
}
</script>

<template>
  <fieldset :disabled="submitting" class="min-w-0 space-y-5">
    <div class="grid gap-4 lg:grid-cols-2">
      <OfxTextField v-model="draft.description" :label="t('description')" />
      <OfxSelectField
        v-model="draft.supplyNetworkVersionId"
        :label="t('network')"
        :options="supplyNetworkOptions"
        :placeholder-label="t('chooseNetwork')"
      />
      <OfxSelectField
        v-model="draft.executionProfileId"
        :label="t(firstPeriodBucket === undefined ? 'optionalProfile' : 'profile')"
        :options="executionProfileOptions"
        :placeholder-label="t(firstPeriodBucket === undefined ? 'noProfile' : 'chooseProfile')"
      />
      <OfxSelectField
        v-model="draft.demandPlanId"
        :label="t('demand')"
        :options="demandPlanOptions"
        :placeholder-label="t('noDemand')"
      />
      <OfxSelectField v-if="firstPeriodBucket === undefined" v-model="draft.timeBucket" :label="t('bucket')" :options="buckets" :show-placeholder-option="false" />
      <OfxPeriodPicker v-if="firstPeriodBucket === undefined" v-model="draft.referencePeriod" :label="t('period')" :bucket-size="draft.timeBucket" />
      <OfxPeriodPicker v-else-if="supportedBucket" v-model="draft.referencePeriod" :label="t('period')" :bucket-size="firstPeriodBucket" />
      <p v-else class="text-sm text-[color:var(--ofx-text-muted)]">{{ firstPeriodBucket ? t('subdaily') : t('selectProfile') }}</p>
    </div>

    <fieldset class="min-w-0 space-y-3">
      <legend class="mb-2 text-sm font-semibold text-[color:var(--ofx-text)]">{{ t('planFiles') }}</legend>
      <p class="text-sm text-[color:var(--ofx-text-muted)]">{{ t('chooseFiles') }}</p>
      <p v-if="supportsFreight" class="text-sm text-[color:var(--ofx-text-muted)]">
        {{ t('freightHint') }}
      </p>
      <div class="grid gap-4 lg:grid-cols-2">
        <div v-for="slot in visibleSlots" :key="slot.type" class="min-w-0 space-y-2 rounded-[12px] border border-[color:var(--ofx-border)] p-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label :for="`supply-plan-file-${slot.type}`" class="text-[13px] font-medium text-[color:var(--ofx-text)]">{{ t(`files.${slot.type}`) }}</label>
            <OfxButton
              type="button"
              variant="secondary"
              size="compact"
              :aria-label="t('downloadTemplateFor', { name: t(`files.${slot.type}`) })"
              :disabled="submitting || downloadingTemplate !== null"
              @click="emit('downloadTemplate', slot.type)"
            >
              {{ downloadingTemplate === slot.type ? t('downloading') : t('downloadTemplate') }}
            </OfxButton>
          </div>
          <input
            v-if="!draft.files[slot.field]"
            :id="`supply-plan-file-${slot.type}`"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            :class="['block w-full min-w-0', fileInputClass]"
            @change="selectFile(slot.field, $event)"
          >
          <div v-else class="flex min-w-0 items-center justify-between gap-2">
            <span class="break-all text-sm text-[color:var(--ofx-text)]">{{ draft.files[slot.field]?.name }}</span>
            <OfxButton
              type="button"
              variant="secondary"
              size="compact"
              :aria-label="t('removeFile', { name: t(`files.${slot.type}`) })"
              @click="delete draft.files[slot.field]"
            >
              {{ t('remove') }}
            </OfxButton>
          </div>
        </div>
      </div>
    </fieldset>
  </fieldset>
</template>
