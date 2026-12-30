<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import DashboardPageLayout from '@/layouts/page/DashboardPageLayout.vue';
import OfxDataTable from '@/components/ofx/data-display/OfxDataTable.vue';
import OfxSelectField from '@/components/ofx/forms/OfxSelectField.vue';
import OfxTextField from '@/components/ofx/forms/OfxTextField.vue';
import { OfxButton, OfxSectionCard, OfxPageHeader, OfxConfirmDialog } from '@opsfactor/front-shell';
import { fields, flags, keySize, modes, numbers, optional, policies, prepareRow, prepareSteps, quoteFields, type Catalogs, type Config, type Row, type Section } from '../services/transport-network';
import { previewNetwork, readNetwork, writeNetwork } from '../services/transport-network.service';
import { transportMessages } from './transport-network-messages';

const { t, te, locale } = useI18n({ useScope: 'local', messages: transportMessages });
const section = ref<Section>('lanes');
const config = shallowRef<Config>();
const options = shallowRef<Catalogs>({});
const busy = ref(false);
const error = ref('');
const status = ref('');
const selected = shallowRef<Row>();
const draft = ref<Row>({});
const steps = ref<Row[]>([]);
const quote = shallowRef<Row>();
const confirmDelete = ref(false);
const sections = computed(() => Object.keys(fields).map(value => ({ value, label: t(value) })));
const rows = computed(() => section.value === 'preview' ? [] : config.value?.[section.value] ?? []);
const columns = computed(() => fields[section.value].map(field => ({ field, header: t(field), dataType: 'text' as const })));
const gridRows = computed(() => rows.value.map((row, index) =>
  ({ index, ...Object.fromEntries(fields[section.value].map(field => [field, display(field, row[field])])) })));
const formFields = computed(() => section.value === 'steps' ? fields.steps.slice(0, 3) : fields[section.value]);
const preview = computed(() => section.value === 'preview');
const selectionLabel = computed(() => fields[section.value].slice(0, section.value === 'steps' ? 3 : keySize[section.value])
  .map(field => t(field) + ' ' + selected.value?.[field]).join(' · '));

/** Domain labels are localized without changing keys sent back to the API. */
function display(field: string, value: Row[string]) {

  if (value == null) return '—';
  if (typeof value === 'boolean') return t(value ? 'yes' : 'no');
  if (typeof value === 'number') return value.toLocaleString(locale.value, { maximumFractionDigits: 8, useGrouping: false });
  return ['mode', 'primaryMode', 'materialPolicy'].includes(field) && te(value) ? t(value) : value;

}

const catalogs = computed(() => {
  const result: Record<string, { value: string; label: string }[]> = {};
  const names: Record<string, keyof Catalogs> = { originId: 'locations', destinationId: 'locations',
    versionId: 'versions', materialId: 'materials' };
  for (const [key, source] of Object.entries(names)) {
    result[key] = (options.value[source] ?? []).map(item => ({
      value: item.id, label: item.description ? item.id + ' · ' + item.description : item.id,
    }));
  }
  for (const key of flags) result[key] = [{ value: 'true', label: t('yes') }, { value: 'false', label: t('no') }];
  result.primaryMode = result.mode = modes.map(value => ({ value, label: t(value) }));
  result.materialPolicy = policies.map(value => ({ value, label: t(value) }));
  result.legId = (config.value?.legs ?? []).map(row => ({ value: String(row.legId),
    label: row.legId + ' · ' + row.originId + ' → ' + row.destinationId + ' · ' + display('mode', row.mode) }));
  return result;
});

function choices(field: string) {

  if (field === 'legId' && section.value === 'legs') return undefined;
  if (field === 'alternativeNumber' && section.value !== 'alternatives') {
    return (config.value?.alternatives ?? [])
      .filter(row => row.originId === draft.value.originId && row.destinationId === draft.value.destinationId)
      .map(row => ({ value: String(row.alternativeNumber), label: row.alternativeNumber + ' · ' + display('primaryMode', row.primaryMode) }));
  }
  return catalogs.value[field];

}

function fieldLabel(field: string) {

  return t(field) + (optional(section.value, field) ? '' : ' *');

}

function update(field: string, value: string) {

  draft.value[field] = value;
  if (['originId', 'destinationId'].includes(field) && section.value !== 'alternatives') {
    draft.value.alternativeNumber = '';
  }
  if (section.value === 'steps' && field === 'alternativeNumber') {
    const row = rows.value.find(item => item.originId === draft.value.originId
      && item.destinationId === draft.value.destinationId && String(item.alternativeNumber) === value);
    if (row) select(row);
  }

}

function reset() {

  draft.value = { active: true, includeUnspecified: false, materialPolicy: 'ALL' };
  steps.value = [{ sequence: 1 }];
  selected.value = undefined;
  quote.value = undefined;
  confirmDelete.value = false;
  error.value = '';
  status.value = '';

}

function select(row: Row) {

  reset();
  selected.value = row;
  draft.value = { ...row };
  if (section.value === 'steps') {
    steps.value = rows.value.filter(item => item.originId === row.originId
      && item.destinationId === row.destinationId && item.alternativeNumber === row.alternativeNumber)
      .map(item => ({ ...item })).sort((a, b) => Number(a.sequence) - Number(b.sequence));
  }

}

function edit(row: Record<string, unknown>) {

  if (!busy.value && rows.value[Number(row.index)]) select(rows.value[Number(row.index)]);

}

function addStep() {

  steps.value.push({ sequence: Number(steps.value[steps.value.length - 1].sequence) + 1 });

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
    if (key === 'preview') {
      quote.value = await previewNetwork(prepareRow(key, draft.value));
      return;
    }
    if (remove && !selected.value) return;
    const records = key === 'steps'
      ? remove ? rows.value.filter(row => row.originId === selected.value?.originId
        && row.destinationId === selected.value?.destinationId && row.alternativeNumber === selected.value?.alternativeNumber)
        : prepareSteps(draft.value, steps.value)
      : [remove ? selected.value! : prepareRow(key, draft.value)];
    config.value = await writeNetwork({ [key]: records }, remove);
    reset();
    status.value = t('success');
  });

}

watch(section, reset);
watch(draft, () => { quote.value = undefined; }, { deep: true });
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
            {{ t(({ legs: 'legHelp', alternatives: 'routeHelp', steps: 'stepHelp', preview: 'previewInfo' } as Record<string,string>)[section] || 'select') }}
          </p>
        </div>
        <template v-if="config">
          <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <template v-for="(field, i) in formFields" :key="section + field">
              <OfxSelectField v-if="choices(field)" :model-value="String(draft[field] ?? '')" :options="choices(field)!"
                :label="fieldLabel(field)" :disabled="busy || (!!selected && i < keySize[section])" @update:model-value="update(field, $event)" />
              <OfxTextField v-else :model-value="String(draft[field] ?? '')" :type="numbers.includes(field) ? 'number' : 'text'"
                :label="fieldLabel(field)" :disabled="busy || (!!selected && i < keySize[section])" @update:model-value="update(field, $event)" />
            </template>
          </div>
          <template v-if="section === 'steps'">
            <div v-for="(step, index) in steps" :key="index" class="grid items-end gap-3 md:grid-cols-[1fr_3fr_2fr_auto]">
              <OfxTextField :label="fieldLabel('sequence')" :model-value="String(step.sequence ?? '')" type="number"
                :disabled="busy || !!step.originId" @update:model-value="step.sequence = $event" />
              <OfxSelectField :label="fieldLabel('legId')" :options="catalogs.legId" :disabled="busy"
                :model-value="String(step.legId ?? '')" @update:model-value="step.legId = $event" />
              <OfxTextField :label="fieldLabel('transferDays')" :model-value="String(step.transferDays ?? '')" type="number"
                :disabled="busy" @update:model-value="step.transferDays = $event" />
              <OfxButton v-if="!step.originId && steps.length > 1" :disabled="busy" icon="close" @click="steps.splice(index, 1)">{{ t('remove') }}</OfxButton>
            </div>
            <OfxButton icon="add" :disabled="busy" @click="addStep">{{ t('addStep') }}</OfxButton>
          </template>
          <div class="flex flex-wrap items-center justify-end gap-2">
            <span class="mr-auto text-xs">* {{ t('required') }}</span>
            <OfxButton v-if="selected" variant="danger" icon="delete" :disabled="busy" @click="confirmDelete = true">{{ t(section === 'steps' ? 'clearPath' : 'remove') }}</OfxButton>
            <OfxButton v-if="!preview" variant="create" icon="new" :disabled="busy" @click="reset">{{ t('reset') }}</OfxButton>
            <OfxButton variant="primary" :icon="preview ? 'run' : 'save'" :disabled="busy" @click="submit()">{{ t(preview ? 'preview' : 'save') }}</OfxButton>
          </div>
        </template>
        <p v-if="busy || status" role="status">{{ busy ? t('working') : status }}</p>
        <p v-if="error" role="alert">{{ error }}</p>
        <template v-if="quote">
          <dl class="flex flex-wrap gap-6 rounded-lg border border-[color:var(--ofx-border)] p-4">
            <div v-for="field in quoteFields" :key="field"><dt class="text-xs">{{ t(field) }}</dt><dd class="font-semibold">{{ display(field, quote[field]) }}</dd></div>
          </dl>
          <p v-if="quote.warning" role="alert"><strong>{{ t('warning') }}</strong> · {{ quote.warning }}</p>
        </template>
        <OfxDataTable v-if="config && !preview" :key="section" :columns="columns" :rows="gridRows" row-key="index"
          :height="320" pagination :export-base-name="'transport-' + section" @row-click="edit" />
      </div>
    </OfxSectionCard>
    <OfxConfirmDialog :open="confirmDelete" :title="t('confirm')" :description="selectionLabel" confirm-tone="danger"
      :confirm-label="t('remove')" @cancel="confirmDelete = false" @confirm="submit(true)" />
  </DashboardPageLayout>
</template>
