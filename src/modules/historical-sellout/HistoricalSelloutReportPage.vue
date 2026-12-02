<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { historicalSelloutMessages } from './historical-sellout-messages';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref } from 'vue';
import { OfxDateField, OfxEntityMultiSelect, OfxPageHeader, OfxSectionCard, TaskPageLayout } from '@opsfactor/front-shell';
import { httpClient } from '../../services/community-authentication.service';
import {
  communityNamedOptionLabel,
  loadCommunityLocations,
  loadCommunityMaterials,
  type CommunityNamedOption,
} from '../../services/community-option-catalog.service';
import { HistoricalSelloutReportService } from './historical-sellout.service';
import {
  buildCommunityHistoricalSelloutReportRequest,
  HistoricalSelloutDateError,
  type CommunityHistoricalSelloutReport,
} from './historical-sellout.types';

const { t } = useI18n({ useScope: 'local', messages: historicalSelloutMessages });

const historicalSelloutReportService = new HistoricalSelloutReportService(httpClient);
const startDate = ref('');
const endDate = ref('');
const materialIds = ref<string[]>([]);
const locationIds = ref<string[]>([]);
const materials = ref<CommunityNamedOption[]>([]);
const locations = ref<CommunityNamedOption[]>([]);
const report = ref<CommunityHistoricalSelloutReport | null>(null);
const loading = ref(false);
const loadingOptions = ref(true);
const errorMessage = ref<string | null>(null);
const materialOptions = computed(() => materials.value.map((material) => ({
  value: material.id,
  label: communityNamedOptionLabel(material),
})));
const locationOptions = computed(() => locations.value.map((location) => ({
  value: location.id,
  label: communityNamedOptionLabel(location),
})));

/** Loads one raw, server-defined report snapshot after local date-range validation. */
async function loadReport(): Promise<void> {

  if (loading.value) {
    return;
  }

  try {
    const request = buildCommunityHistoricalSelloutReportRequest({
      startDate: startDate.value,
      endDate: endDate.value,
      materialIds: materialIds.value,
      locationIds: locationIds.value,
    });
    loading.value = true;
    errorMessage.value = null;
    report.value = await historicalSelloutReportService.getReport(request);
  } catch (error) {
    errorMessage.value = error instanceof HistoricalSelloutDateError
      ? t(error.code)
      : error instanceof Error ? error.message : t('loadError');
  } finally {
    loading.value = false;
  }

}

/** Preloads optional persisted scopes using the Planning Front selector pattern. */
onMounted(async () => {

  try {
    [materials.value, locations.value] = await Promise.all([
      loadCommunityMaterials(),
      loadCommunityLocations(),
    ]);
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('catalogError');
  } finally {
    loadingOptions.value = false;
  }

});
</script>

<template>
  <TaskPageLayout class="historical-sellout-page">
    <OfxPageHeader
      :eyebrow="t('eyebrow')"
      :title="t('title')"
      :description="t('description')"
    />

    <OfxSectionCard class="boundary-card" :title="t('available')">
      <p>{{ t('scopeHelp') }}</p>
      <p class="muted">{{ t('limitations') }}</p>
    </OfxSectionCard>

    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard class="filter-card" :title="t('interval')" :description="t('requestHelp')">
      <div class="filter-grid">
        <OfxDateField v-model="startDate" :label="t('initialDate')" :disabled="loading" required />
        <OfxDateField v-model="endDate" :label="t('finalDate')" :disabled="loading" required />
        <OfxEntityMultiSelect v-model="materialIds" :label="t('materials')" :options="materialOptions" :disabled="loading || loadingOptions" :placeholder="t('allMaterials')" />
        <OfxEntityMultiSelect v-model="locationIds" :label="t('locations')" :options="locationOptions" :disabled="loading || loadingOptions" :placeholder="t('allLocations')" />
      </div>
      <div class="actions"><OfxButton variant="secondary" icon="open" :disabled="loading" type="button" @click="loadReport">{{ loading ? t('loading') : t('load') }}</OfxButton></div>
    </OfxSectionCard>

    <OfxSectionCard v-if="report" class="results-card" :title="t('documents')" :description="t('resultsHelp')">
      <div class="section-heading"><p class="eyebrow">{{ t('snapshot') }}</p><span>{{ t(report.data.length === 1 ? 'oneRow' : 'manyRows', { count: report.data.length }) }}</span></div>
      <p v-if="report.data.length === 0" class="muted">{{ t('noDocuments') }}</p>
      <div v-else class="table-wrap"><table><thead><tr><th>{{ t('documentId') }}</th><th>{{ t('referenceDate') }}</th><th>{{ t('origin') }}</th><th>{{ t('material') }}</th><th>{{ t('documentUom') }}</th><th>{{ t('quantity') }}</th></tr></thead><tbody><tr v-for="(row, index) in report.data" :key="`${row.documentId ?? 'document'}-${row.referenceDate ?? 'date'}-${index}`"><td>{{ row.documentId ?? '—' }}</td><td>{{ row.referenceDate ?? '—' }}</td><td>{{ row.originLocationId ?? '—' }}</td><td>{{ row.materialId ?? '—' }}</td><td>{{ row.uomId ?? '—' }}</td><td>{{ row.quantity ?? '—' }}</td></tr></tbody></table></div>
    </OfxSectionCard>
  </TaskPageLayout>
</template>

<style scoped>
.boundary-card, .filter-card, .results-card { display: grid; gap: 1rem; }.muted, .boundary-card p { color: var(--ofx-text-muted); }.filter-grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); }.filter-grid label { display: grid; gap: .4rem; font-size: .875rem; font-weight: 700; }.filter-grid input { border: 1px solid var(--ofx-border); border-radius: .5rem; background: var(--ofx-surface); color: var(--ofx-text); min-height: 2.5rem; padding: .55rem; }.actions, .section-heading { align-items: start; display: flex; flex-wrap: wrap; gap: 1rem; justify-content: space-between; }.error { color: var(--ofx-text-danger); margin-bottom: 1rem; }.section-heading > span { color: var(--ofx-text-muted); }.table-wrap { overflow-x: auto; }table { border-collapse: collapse; min-width: 64rem; width: 100%; }th, td { border-bottom: 1px solid var(--ofx-border); padding: .65rem; text-align: left; vertical-align: top; white-space: nowrap; }th { color: var(--ofx-text-muted); font-size: .78rem; }

/* Commands stay together; section headings retain their own spacing. */
.actions { align-items: center; justify-content: flex-end; gap: .5rem; flex-wrap: wrap; }
</style>
