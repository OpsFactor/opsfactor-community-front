<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { locationCatalogMessages } from './location-catalog-messages';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, ref } from 'vue';
import { OfxPageHeader, OfxSectionCard, TaskPageLayout } from '@opsfactor/front-shell';
import { httpClient } from '../../services/community-authentication.service';
import { LocationMasterDataCatalogService } from './location-master-data.service';
import type { CommunityLocationMasterData } from './location-master-data.types';

const { t } = useI18n({ useScope: 'local', messages: locationCatalogMessages });

const locationMasterDataCatalogService = new LocationMasterDataCatalogService(httpClient);
const locations = ref<CommunityLocationMasterData[] | null>(null);
const isLoading = ref(false);
const errorMessage = ref<string | null>(null);
const locationCountLabel = computed(() => locations.value === null ? '' : t(locations.value.length === 1 ? 'oneLocation' : 'manyLocations', { count: locations.value.length }));

function formatValue(value: string | boolean | null): string {

  if (value === null || value === '') return '—';
  return typeof value === 'boolean' ? t(value ? 'yes' : 'no') : value;

}

/** Reads the single complete backend snapshot only after an explicit user action. */
async function loadLocations(): Promise<void> {

  if (isLoading.value) return;

  isLoading.value = true;
  errorMessage.value = null;
  try {
    locations.value = await locationMasterDataCatalogService.getLocations();
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('loadError');
  } finally {
    isLoading.value = false;
  }

}
</script>

<template>
  <TaskPageLayout class="location-master-data-catalog-page">
    <OfxPageHeader
      :eyebrow="t('eyebrow')"
      :title="t('title')"
      :description="t('description')"
    />

    <OfxSectionCard class="boundary-card" :title="t('available')">
      <p>{{ t('readOnly') }}</p>
      <p>{{ t('otherSettings') }}</p>
    </OfxSectionCard>

    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard class="catalog-card" :title="t('locations')">
      <div class="section-heading">
        <div>
          <p class="eyebrow">{{ t('catalog') }}</p>
          <p v-if="locations !== null" class="muted">{{ t('snapshot', { count: locationCountLabel }) }}</p>
          <p v-else class="muted">{{ t('unloaded') }}</p>
        </div>
        <OfxButton variant="secondary" icon="refresh" type="button" :disabled="isLoading" @click="void loadLocations()">
          {{ isLoading ? t('loading') : locations === null ? t('load') : t('reload') }}
        </OfxButton>
      </div>

      <div v-if="locations !== null" class="table-scroll">
        <p v-if="locations.length === 0" class="empty-state">{{ t('empty') }}</p>
        <table v-else>
          <thead>
            <tr>
              <th>{{ t('location') }}</th><th>{{ t('descriptionField') }}</th><th>{{ t('type') }}</th><th>{{ t('facilityType') }}</th><th>{{ t('active') }}</th><th>{{ t('country') }}</th><th>{{ t('state') }}</th><th>{{ t('city') }}</th>
              <th>{{ t('supplyBook') }}</th><th>{{ t('productionBook') }}</th><th>{{ t('inboundConstraints') }}</th>
              <th>{{ t('safetyIndirect') }}</th><th>{{ t('productionConstraints') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="location in locations" :key="location.id">
              <td>{{ formatValue(location.id) }}</td><td>{{ formatValue(location.description) }}</td><td>{{ formatValue(location.locationType) }}</td><td>{{ formatValue(location.facilityType ?? null) }}</td><td>{{ formatValue(location.active) }}</td>
              <td>{{ formatValue(location.country) }}</td><td>{{ formatValue(location.state) }}</td><td>{{ formatValue(location.city) }}</td>
              <td>{{ formatValue(location.showInSupplyPlanningBook) }}</td><td>{{ formatValue(location.showInProductionPlanningBook) }}</td>
              <td>{{ formatValue(location.applyInboundConstraints) }}</td><td>{{ formatValue(location.safetyStockConsiderIndirectDemand) }}</td><td>{{ formatValue(location.applyProductionConstraints) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="empty-state">{{ t('loadHint') }}</p>
    </OfxSectionCard>
  </TaskPageLayout>
</template>

<style scoped>
.boundary-card, .catalog-card { display: grid; gap: 1rem; }
.section-heading { align-items: start; display: flex; flex-wrap: wrap; gap: 1rem; justify-content: space-between; }
.muted, .empty-state, .boundary-card p { color: var(--ofx-text-muted); }
.table-scroll { overflow: auto; }
.table-scroll table { border-collapse: collapse; min-width: 105rem; width: 100%; }
.table-scroll th, .table-scroll td { border-bottom: 1px solid var(--ofx-border); padding: .7rem; text-align: left; vertical-align: top; white-space: nowrap; }
.table-scroll th { color: var(--ofx-text-muted); font-size: .72rem; text-transform: uppercase; }
@media (max-width: 56rem) { .section-heading { align-items: stretch; flex-direction: column; }.ofx-button { width: 100%; } }
</style>
