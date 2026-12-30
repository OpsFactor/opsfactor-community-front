<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import DashboardPageLayout from '@/layouts/page/DashboardPageLayout.vue';
import OfxDataTable from '@/components/ofx/data-display/OfxDataTable.vue';
import OfxSelectField from '@/components/ofx/forms/OfxSelectField.vue';
import OfxTextField from '@/components/ofx/forms/OfxTextField.vue';
import { OfxButton, OfxSectionCard, OfxPageHeader, OfxConfirmDialog } from '@opsfactor/front-shell';
import { fields, flags, keySize, prepareRow, type Catalogs, type Config, type Row, type Section } from '../services/transport-network';
import { readNetwork, writeNetwork } from '../services/transport-network.service';
import { transportMessages } from './transport-network-messages';

const { t, locale } = useI18n({ useScope: 'local', messages: transportMessages });
const section = ref<Section>('lanes');
const config = shallowRef<Config>();
const options = shallowRef<Catalogs>({});
const busy = ref(false);
const error = ref('');
const status = ref('');
const selected = shallowRef<Row>();
const draft = ref<Row>({});
const confirmDelete = ref(false);
const sections = computed(() => Object.keys(fields).map(value => ({ value, label: t(value) })));
const rows = computed(() => config.value?.[section.value] ?? []);
const columns = computed(() => fields[section.value].map(field => ({ field, header: t(field), dataType: 'text' as const })));
const gridRows = computed(() => rows.value.map((row, index) =>
  ({ index, ...Object.fromEntries(fields[section.value].map(field => [field, display(row[field])])) })));
const selectionLabel = computed(() => fields[section.value].slice(0, keySize[section.value])
  .map(field => t(field) + ' ' + selected.value?.[field]).join(' · '));

/** Domain labels are localized without changing keys sent back to the API. */
function display(value: Row[string]) {

  if (value == null) return '—';
  if (typeof value === 'boolean') return t(value ? 'yes' : 'no');
  if (typeof value === 'number') return value.toLocaleString(locale.value, { maximumFractionDigits: 8, useGrouping: false });
  return value;

}

const catalogs = computed(() => {
  const result: Record<string, { value: string; label: string }[]> = {};
  const names: Record<string, keyof Catalogs> = { originId: 'locations', destinationId: 'locations',
    versionId: 'versions' };
  for (const [key, source] of Object.entries(names)) {
    result[key] = (options.value[source] ?? []).map(item => ({
      value: item.id, label: item.description ? item.id + ' · ' + item.description : item.id,
    }));
  }
  for (const key of flags) result[key] = [{ value: 'true', label: t('yes') }, { value: 'false', label: t('no') }];
  return result;
});

function fieldLabel(field: string) {

  return t(field) + (field === 'leadTimeDays' ? '' : ' *');

}

function reset() {

  draft.value = { active: true, includeUnspecified: false };
  selected.value = undefined;
  confirmDelete.value = false;
  error.value = '';
  status.value = '';

}

function select(row: Row) {

  reset();
  selected.value = row;
  draft.value = { ...row };

}

function edit(row: Record<string, unknown>) {

  if (!busy.value && rows.value[Number(row.index)]) select(rows.value[Number(row.index)]);

}

async function run(action: () => Promise<void>) {

  if (busy.value) return;
  busy.value = true;
  error.value = '';
  status.value = '';
  try {
    await action();
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : '';
    error.value = fields[section.value].includes(message) ? t('invalid', { field: t(message) }) : message || t('failure');
  } finally {
    busy.value = false;
  }

}

function load() {

  return run(async () => {
    [config.value, options.value] = await readNetwork();
    reset();
  });

}

/** A delete sends the persisted keys and values, never any unsaved edits. */
function submit(remove = false) {

  confirmDelete.value = false;
  return run(async () => {
    const key = section.value;
    const record = remove ? selected.value : draft.value;
    if (!record) return;
    config.value = await writeNetwork({ [key]: [prepareRow(key, record)] }, remove);
    reset();
    status.value = t('success');
  });

}

watch(section, reset);
onMounted(load);
</script>

<template>
  <DashboardPageLayout>
    <OfxPageHeader :title="t('title')" :description="t('intro')">
      <template #actions><OfxButton icon="refresh" :disabled="busy" @click="load">{{ t('load') }}</OfxButton></template>
    </OfxPageHeader>
    <OfxSectionCard>
      <div class="space-y-4">
        <div class="grid items-end gap-3 md:grid-cols-2">
          <OfxSelectField :model-value="section" :options="sections" :label="t('section')" :disabled="busy"
            :show-placeholder-option="false" @update:model-value="section = $event as Section" />
          <p class="text-sm text-[color:var(--ofx-text-muted)]">
            {{ t(section + 'Help') }}
          </p>
        </div>
        <template v-if="config">
          <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <template v-for="(field, i) in fields[section]" :key="section + field">
              <OfxSelectField v-if="catalogs[field]" :model-value="String(draft[field] ?? '')" :options="catalogs[field]"
                :label="fieldLabel(field)" :disabled="busy || (!!selected && i < keySize[section])" @update:model-value="draft[field] = $event" />
              <OfxTextField v-else :model-value="String(draft[field] ?? '')" type="number"
                :label="fieldLabel(field)" :disabled="busy || (!!selected && i < keySize[section])" @update:model-value="draft[field] = $event" />
            </template>
          </div>
          <div class="flex flex-wrap items-center justify-end gap-2">
            <span class="mr-auto text-xs">* {{ t('required') }}</span>
            <OfxButton v-if="selected" variant="danger" icon="delete" :disabled="busy" @click="confirmDelete = true">{{ t('remove') }}</OfxButton>
            <OfxButton variant="create" icon="new" :disabled="busy" @click="reset">{{ t('reset') }}</OfxButton>
            <OfxButton variant="primary" icon="save" :disabled="busy" @click="submit()">{{ t('save') }}</OfxButton>
          </div>
        </template>
        <p v-if="busy || status" role="status">{{ busy ? t('working') : status }}</p>
        <p v-if="error" role="alert">{{ error }}</p>
        <OfxDataTable v-if="config" :key="section" :columns="columns" :rows="gridRows" row-key="index"
          :height="320" pagination :export-base-name="'transport-' + section" @row-click="edit" />
      </div>
    </OfxSectionCard>
    <OfxConfirmDialog :open="confirmDelete" :title="t('confirm')" :description="selectionLabel" confirm-tone="danger"
      :confirm-label="t('remove')" @cancel="confirmDelete = false" @confirm="submit(true)" />
  </DashboardPageLayout>
</template>
