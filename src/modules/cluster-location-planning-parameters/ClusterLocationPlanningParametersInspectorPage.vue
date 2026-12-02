<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { clusterLocationParameterMessages } from './cluster-location-parameter-messages';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, ref } from 'vue';
import { OfxPageHeader, OfxSectionCard, TaskPageLayout } from '@opsfactor/front-shell';
import { httpClient } from '../../services/community-authentication.service';
import { ClusterLocationPlanningParametersInspectorService } from './cluster-location-planning-parameters.service';
import type { CommunityClusterLocationPlanningParameter } from './cluster-location-planning-parameters.types';

const { t } = useI18n({ useScope: 'local', messages: clusterLocationParameterMessages });

const clusterLocationPlanningParametersInspectorService =
  new ClusterLocationPlanningParametersInspectorService(httpClient);
const parameters = ref<CommunityClusterLocationPlanningParameter[] | null>(null);
const loading = ref(false);
const errorMessage = ref<string | null>(null);

const hasSnapshot = computed(() => parameters.value !== null);

function formatRawValue(value: string | number | boolean | null | undefined): string {

  if (typeof value === 'boolean') return t(value ? 'yes' : 'no');
  return value === null || value === undefined || value === '' ? t('notInformed') : String(value);
}

/** Captures the full administrative snapshot once; it intentionally has no refresh action. */
async function loadParameters(): Promise<void> {

  if (loading.value || parameters.value !== null) {
    return;
  }

  loading.value = true;
  errorMessage.value = null;
  try {
    parameters.value = await clusterLocationPlanningParametersInspectorService.getParameters();
  } catch (error) {
    errorMessage.value = error instanceof Error
      ? error.message
      : t('loadError');
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <TaskPageLayout class="cluster-location-planning-parameters-page">
    <OfxPageHeader :eyebrow="t('eyebrow')" :title="t('title')" :description="t('description')" />

    <OfxSectionCard class="boundary-card" :title="t('snapshot')">
      <p>{{ t('snapshotHelp') }}</p>
      <OfxButton variant="secondary" icon="open" v-if="!hasSnapshot" type="button" :disabled="loading" @click="loadParameters">
        {{ loading ? t('loading') : t('load') }}
      </OfxButton>
      <p v-else class="captured-message" role="status">{{ t('captured') }}</p>
      <p class="boundary-note">{{ t('pricingHelp') }}</p>
    </OfxSectionCard>

    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <template v-if="parameters">
      <OfxSectionCard v-if="parameters.length === 0" class="empty-state">
        {{ t('empty') }}
      </OfxSectionCard>

      <OfxSectionCard v-else class="results-card">
        <header class="results-header">
          <div>
            <h2>{{ t('registered') }}</h2>
            <p>{{ t('registeredHelp') }}</p>
          </div>
          <span>{{ t(parameters.length === 1 ? 'oneCluster' : 'manyClusters', { count: parameters.length }) }}</span>
        </header>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{{ t('parameterId') }}</th>
                <th>{{ t('locationCluster') }}</th>
                <th>{{ t('locationClusterId') }}</th>
                <th>{{ t('planDemand') }}</th>
                <th>{{ t('planPricing') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="parameter in parameters" :key="`${parameter.id}-${parameter.clusterLocationsID ?? ''}`">
                <td>{{ formatRawValue(parameter.id) }}</td>
                <td>{{ formatRawValue(parameter.clusterLocations) }}</td>
                <td>{{ formatRawValue(parameter.clusterLocationsID) }}</td>
                <td>{{ formatRawValue(parameter.planejaDP) }}</td>
                <td>{{ formatRawValue(parameter.planejaPricing) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </OfxSectionCard>
    </template>

    <OfxSectionCard v-else-if="!loading" class="empty-state">
      {{ t('loadPrompt') }}
    </OfxSectionCard>
  </TaskPageLayout>
</template>

<style scoped>
.boundary-card, .results-card { display: grid; gap: 1rem; }.boundary-card h2, .results-card h2, .boundary-card p, .results-card p { margin: 0; }.boundary-note, .results-card p, .empty-state { color: var(--ofx-text-muted); }.captured-message { border-left: 3px solid #70b694; padding-left: .75rem; }.error { color: var(--ofx-text-danger); }.results-header { align-items: start; display: flex; gap: 1rem; justify-content: space-between; }.results-header span { color: var(--ofx-text-muted); white-space: nowrap; }.table-wrap { overflow-x: auto; }table { border-collapse: collapse; min-width: 55rem; width: 100%; }th, td { border-bottom: 1px solid var(--ofx-border); padding: .65rem; text-align: left; vertical-align: top; }th { background: var(--ofx-surface-muted); color: var(--ofx-text-muted); font-size: .78rem; }td { overflow-wrap: anywhere; }
</style>
