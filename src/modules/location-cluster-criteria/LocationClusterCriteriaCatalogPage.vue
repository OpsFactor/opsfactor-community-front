<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { locationCriteriaMessages } from './location-criteria-messages';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, ref } from 'vue';
import { OfxPageHeader, OfxSectionCard, TaskPageLayout } from '@opsfactor/front-shell';
import { httpClient } from '../../services/community-authentication.service';
import { LocationClusterCriteriaCatalogService } from './location-cluster-criteria.service';
import type { CommunityLocationClusterCriterion } from './location-cluster-criteria.types';

const { t, locale } = useI18n({ useScope: 'local', messages: locationCriteriaMessages });

const locationClusterCriteriaCatalogService = new LocationClusterCriteriaCatalogService(httpClient);
const criteria = ref<CommunityLocationClusterCriterion[] | null>(null);
const loading = ref(false);
const errorMessage = ref<string | null>(null);

/** Map only the criteria declared by the backend, retaining unknown extensions. */
const criterionMessageKeys: Readonly<Record<string, string>> = {
  'Location Type': 'locationType', Characteristic: 'characteristic', 'Country / State': 'countryState',
};
function criterionLabel(value: string): string {
  const key = criterionMessageKeys[value];
  return key ? t(key) : value;
}

const hasSnapshot = computed(() => criteria.value !== null);

function toErrorMessage(error: unknown, fallback: string): string {

  return error instanceof Error ? error.message : fallback;
}

/** Captures the server-owned allowed enum once; this catalog never changes cluster configuration. */
async function loadCriteria(): Promise<void> {

  if (loading.value || criteria.value !== null) {
    return;
  }

  loading.value = true;
  errorMessage.value = null;
  try {
    criteria.value = await locationClusterCriteriaCatalogService.getCriteria();
  } catch (error) {
    errorMessage.value = toErrorMessage(error, t('loadError'));
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <TaskPageLayout class="location-cluster-criteria-catalog-page">
    <OfxPageHeader
      :eyebrow="t('eyebrow')"
      :title="t('title')"
      :description="t('description')"
    />

    <OfxSectionCard class="boundary-card" :title="t('allowed')">
      <p>{{ t('allowedHelp') }}</p>
      <OfxButton variant="secondary" icon="open" v-if="!hasSnapshot" type="button" :disabled="loading" @click="loadCriteria">{{ loading ? t('loading') : t('load') }}</OfxButton>
      <p v-else class="captured-message" role="status">{{ t('captured') }}</p>
    </OfxSectionCard>

    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard v-if="criteria" class="catalog-card" :title="t('published')">
      <div>
        <p class="eyebrow">{{ t('rawEnum') }}</p>
      </div>
      <ul v-if="criteria.length > 0" class="criteria-list">
        <li v-for="criterion in criteria" :key="criterion">{{ criterionLabel(criterion) }}<span v-if="locale === 'pt-BR' && criterionLabel(criterion) !== criterion"> ({{ criterion }})</span></li>
      </ul>
      <p v-else class="muted">{{ t('empty') }}</p>
    </OfxSectionCard>
    <OfxSectionCard v-else-if="!loading" class="empty-state">{{ t('loadHint') }}</OfxSectionCard>
  </TaskPageLayout>
</template>

<style scoped>
.boundary-card, .catalog-card { display: grid; gap: 1rem; margin-bottom: 1rem; }.boundary-card h2, .catalog-card h2 { margin: 0; }.boundary-card p, .catalog-card p { margin: 0; }.boundary-card p, .muted, .empty-state { color: var(--ofx-muted); }.captured-message { border-left: 3px solid #70b694; padding-left: .75rem; }.criteria-list { display: grid; gap: .65rem; list-style: none; margin: 0; padding: 0; }.criteria-list li { border-left: 3px solid #e7e2ff; font-family: monospace; font-weight: 700; overflow-wrap: anywhere; padding-left: .75rem; }.error { color: #b42318; }.empty-state { margin-bottom: 1rem; }.compact-hero { margin-bottom: 1rem; }
</style>
