<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { materialStatusMessages } from './material-status-messages';
import { materialStatusLabel } from './material-status-label';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, ref } from 'vue';
import { OfxPageHeader, OfxSectionCard, TaskPageLayout } from '@opsfactor/front-shell';
import { httpClient } from '../../services/community-authentication.service';
import { MaterialStatusesInspectorService } from './material-statuses.service';
import type { CommunityMaterialStatus } from './material-statuses.types';

const { t, locale } = useI18n({ useScope: 'local', messages: materialStatusMessages });

const materialStatusesInspectorService = new MaterialStatusesInspectorService(httpClient);
const statuses = ref<CommunityMaterialStatus[] | null>(null);
const loading = ref(false);
const errorMessage = ref<string | null>(null);


const hasSnapshot = computed(() => statuses.value !== null);

function toErrorMessage(error: unknown, fallback: string): string {

  return error instanceof Error ? error.message : fallback;
}

/** Captures the server-owned enum once; this inspector does not refresh or mutate it. */
async function loadStatuses(): Promise<void> {

  if (loading.value || statuses.value !== null) {
    return;
  }

  loading.value = true;
  errorMessage.value = null;
  try {
    statuses.value = await materialStatusesInspectorService.getStatuses();
  } catch (error) {
    errorMessage.value = toErrorMessage(error, t('loadError'));
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <TaskPageLayout class="material-statuses-inspector-page">
    <OfxPageHeader
      :eyebrow="t('eyebrow')"
      :title="t('title')"
      :description="t('description')"
    />

    <OfxSectionCard class="boundary-card" :title="t('allowed')">
      <p>{{ t('allowedHelp') }}</p>
      <OfxButton variant="secondary" icon="open" v-if="!hasSnapshot" type="button" :disabled="loading" @click="loadStatuses">{{ loading ? t('loading') : t('load') }}</OfxButton>
      <p v-else class="captured-message" role="status">{{ t('captured') }}</p>
    </OfxSectionCard>

    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard v-if="statuses" class="catalog-card" :title="t('published')">
      <div>
        <p class="eyebrow">{{ t('rawEnum') }}</p>
      </div>
      <ul v-if="statuses.length > 0" class="status-list">
        <li v-for="status in statuses" :key="status">{{ materialStatusLabel(status, t) }}<span v-if="locale === 'pt-BR' && materialStatusLabel(status, t) !== status"> ({{ status }})</span></li>
      </ul>
      <p v-else class="muted">{{ t('empty') }}</p>
    </OfxSectionCard>
    <OfxSectionCard v-else-if="!loading" class="empty-state">{{ t('loadHint') }}</OfxSectionCard>
  </TaskPageLayout>
</template>

<style scoped>
.boundary-card, .catalog-card { display: grid; gap: 1rem; margin-bottom: 1rem; }.boundary-card h2, .catalog-card h2 { margin: 0; }.boundary-card p, .catalog-card p { margin: 0; }.boundary-card p, .muted, .empty-state { color: var(--ofx-muted); }.captured-message { border-left: 3px solid #70b694; padding-left: .75rem; }.status-list { display: grid; gap: .65rem; list-style: none; margin: 0; padding: 0; }.status-list li { border-left: 3px solid #e7e2ff; font-family: monospace; font-weight: 700; overflow-wrap: anywhere; padding-left: .75rem; }.error { color: #b42318; }.empty-state { margin-bottom: 1rem; }.compact-hero { margin-bottom: 1rem; }
</style>
