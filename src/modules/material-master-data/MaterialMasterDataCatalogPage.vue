<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { materialCatalogMessages } from './material-catalog-messages';
import { materialStatusLabel } from '../material-statuses/material-status-label';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, ref } from 'vue';
import { OfxPageHeader, OfxSectionCard, TaskPageLayout } from '@opsfactor/front-shell';
import { RouterLink } from 'vue-router';
import { httpClient } from '../../services/community-authentication.service';
import { MaterialMasterDataCatalogService } from './material-master-data.service';
import type {
  CommunityMaterial,
  CommunityMaterialCluster,
  MaterialMasterDataCatalogTab,
} from './material-master-data.types';

const { t } = useI18n({ useScope: 'local', messages: materialCatalogMessages });

const materialMasterDataCatalogService = new MaterialMasterDataCatalogService(httpClient);
const activeTab = ref<MaterialMasterDataCatalogTab>('materials');
const materials = ref<CommunityMaterial[] | null>(null);
const materialClusters = ref<CommunityMaterialCluster[] | null>(null);
const selectedMaterialClusterId = ref<number | null>(null);
const selectedMaterialClusterMembers = ref<CommunityMaterial[] | null>(null);
const loadingScope = ref<'materials' | 'clusters' | 'members' | null>(null);
const errorMessage = ref<string | null>(null);

const isLoadingMaterials = computed(() => loadingScope.value === 'materials');
const isLoadingClusters = computed(() => loadingScope.value === 'clusters');
const isLoadingMembers = computed(() => loadingScope.value === 'members');
const selectedMaterialCluster = computed(() => materialClusters.value?.find((cluster) => cluster.id === selectedMaterialClusterId.value) ?? null);

function toErrorMessage(error: unknown, fallback: string): string {

  return error instanceof Error ? error.message : fallback;
}

function formatValue(value: unknown): string {

  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return t(value ? 'yes' : 'no');
  return String(value);
}

function selectTab(tab: MaterialMasterDataCatalogTab): void {

  if (loadingScope.value !== null) return;

  activeTab.value = tab;
  errorMessage.value = null;
}

/** Loads the complete material catalog only after the user requests this tab's data. */
async function loadMaterials(): Promise<void> {

  loadingScope.value = 'materials';
  errorMessage.value = null;
  try {
    materials.value = await materialMasterDataCatalogService.getMaterials();
  } catch (error) {
    errorMessage.value = toErrorMessage(error, t('materialsError'));
  } finally {
    loadingScope.value = null;
  }
}

/** Loads cluster headers only; cluster-member requests are intentionally separate. */
async function loadMaterialClusters(): Promise<void> {

  loadingScope.value = 'clusters';
  errorMessage.value = null;
  selectedMaterialClusterId.value = null;
  selectedMaterialClusterMembers.value = null;
  try {
    materialClusters.value = await materialMasterDataCatalogService.getMaterialClusters();
  } catch (error) {
    errorMessage.value = toErrorMessage(error, t('clustersError'));
  } finally {
    loadingScope.value = null;
  }
}

/** A changed selection invalidates the old snapshot without triggering a new request. */
function selectMaterialCluster(clusterId: number): void {

  if (loadingScope.value !== null) return;

  selectedMaterialClusterId.value = clusterId;
  selectedMaterialClusterMembers.value = null;
  errorMessage.value = null;
}

/** Reads members for exactly the selected cluster after a distinct user command. */
async function loadSelectedMaterialClusterMembers(): Promise<void> {

  const cluster = selectedMaterialCluster.value;
  if (cluster === null || loadingScope.value !== null) return;

  loadingScope.value = 'members';
  errorMessage.value = null;
  try {
    selectedMaterialClusterMembers.value = await materialMasterDataCatalogService.getMaterialClusterMembers(cluster.id);
  } catch (error) {
    errorMessage.value = toErrorMessage(error, t('membersError'));
  } finally {
    loadingScope.value = null;
  }
}
</script>

<template>
  <TaskPageLayout class="material-master-data-catalog-page">
    <OfxPageHeader :eyebrow="t('eyebrow')" :title="t('title')" :description="t('description')">
      <template #actions><RouterLink class="link-button" to="/data">{{ t('openData') }}</RouterLink></template>
    </OfxPageHeader>
    <OfxSectionCard class="boundary-card" :title="t('available')"><p>{{ t('readOnly') }}</p><p>{{ t('limitations') }}</p></OfxSectionCard>
    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard class="catalog-card" aria-labelledby="material-master-data-title">
      <div class="section-heading"><div><p class="eyebrow">{{ t('catalog') }}</p><h2 id="material-master-data-title">{{ activeTab === 'materials' ? t('materials') : t('clusters') }}</h2></div><div class="actions"><OfxButton variant="secondary" icon="refresh" v-if="activeTab === 'materials'" type="button" :disabled="loadingScope !== null" @click="void loadMaterials()">{{ isLoadingMaterials ? t('loading') : materials === null ? t('loadMaterials') : t('reloadMaterials') }}</OfxButton><OfxButton variant="secondary" icon="refresh" v-else type="button" :disabled="loadingScope !== null" @click="void loadMaterialClusters()">{{ isLoadingClusters ? t('loading') : materialClusters === null ? t('loadClusters') : t('reloadClusters') }}</OfxButton></div></div>
      <div class="tabs" role="tablist" :aria-label="t('catalogAria')"><button class="tab-button" :class="{ active: activeTab === 'materials' }" type="button" role="tab" :aria-selected="activeTab === 'materials'" :disabled="loadingScope !== null" @click="selectTab('materials')">{{ t('materials') }}</button><button class="tab-button" :class="{ active: activeTab === 'clusters' }" type="button" role="tab" :aria-selected="activeTab === 'clusters'" :disabled="loadingScope !== null" @click="selectTab('clusters')">{{ t('clusters') }}</button></div>
      <p class="muted">{{ t('tabHelp') }}</p>

      <template v-if="activeTab === 'materials'"><div v-if="materials !== null" class="table-scroll"><p v-if="materials.length === 0" class="empty-state">{{ t('noMaterials') }}</p><table v-else><thead><tr><th>{{ t('material') }}</th><th>{{ t('descriptionField') }}</th><th>{{ t('status') }}</th><th>{{ t('active') }}</th></tr></thead><tbody><tr v-for="material in materials" :key="material.id"><td>{{ formatValue(material.id) }}</td><td>{{ formatValue(material.description) }}</td><td>{{ material.materialStatus ? materialStatusLabel(material.materialStatus, t) : formatValue(material.materialStatus) }}</td><td>{{ formatValue(material.active) }}</td></tr></tbody></table></div><p v-else class="empty-state">{{ t('loadMaterialsHelp') }}</p></template>

      <template v-else><div v-if="materialClusters !== null" class="cluster-layout"><div class="table-scroll"><p v-if="materialClusters.length === 0" class="empty-state">{{ t('noClusters') }}</p><table v-else><thead><tr><th>{{ t('cluster') }}</th><th>{{ t('descriptionField') }}</th><th>{{ t('process') }}</th><th>{{ t('priority') }}</th></tr></thead><tbody><tr v-for="cluster in materialClusters" :key="cluster.id" :class="{ selected: selectedMaterialClusterId === cluster.id }"><td>{{ formatValue(cluster.id) }}</td><td>{{ formatValue(cluster.description) }}</td><td>{{ formatValue(cluster.process) }}</td><td>{{ formatValue(cluster.priority) }}</td><td><button class="secondary-button" type="button" :disabled="loadingScope !== null" @click="selectMaterialCluster(cluster.id)">{{ selectedMaterialClusterId === cluster.id ? t('selected') : t('select') }}</button></td></tr></tbody></table></div><aside class="member-panel"><p class="eyebrow">{{ t('oneCluster') }}</p><h3>{{ selectedMaterialCluster ? formatValue(selectedMaterialCluster.description) : t('noCluster') }}</h3><p>{{ t('membersHelp') }}</p><OfxButton variant="secondary" icon="open" type="button" :disabled="selectedMaterialCluster === null || loadingScope !== null" @click="void loadSelectedMaterialClusterMembers()">{{ isLoadingMembers ? t('loading') : t('loadMembers') }}</OfxButton><template v-if="selectedMaterialClusterMembers !== null"><p v-if="selectedMaterialClusterMembers.length === 0" class="empty-state">{{ t('noMembers') }}</p><div v-else class="table-scroll member-table"><table><thead><tr><th>{{ t('material') }}</th><th>{{ t('descriptionField') }}</th><th>{{ t('status') }}</th></tr></thead><tbody><tr v-for="material in selectedMaterialClusterMembers" :key="material.id"><td>{{ formatValue(material.id) }}</td><td>{{ formatValue(material.description) }}</td><td>{{ material.materialStatus ? materialStatusLabel(material.materialStatus, t) : formatValue(material.materialStatus) }}</td></tr></tbody></table></div></template><p v-else class="empty-state">{{ t('membersUnloaded') }}</p></aside></div><p v-else class="empty-state">{{ t('loadClustersHelp') }}</p></template>
    </OfxSectionCard>
  </TaskPageLayout>
</template>

<style scoped>
.boundary-card, .catalog-card, .member-panel { display: grid; gap: 1rem; }.boundary-card h2, .catalog-card h2, .member-panel h3, .boundary-card p, .catalog-card p, .member-panel p { margin: 0; }.boundary-card p, .muted, .empty-state, .member-panel p { color: var(--ofx-text-muted); }.link-button { border: 1px solid var(--ofx-border); border-radius: .5rem; color: var(--ofx-text); padding: .6rem .8rem; text-decoration: none; }.section-heading, .actions { align-items: start; display: flex; flex-wrap: wrap; gap: 1rem; justify-content: space-between; }.actions { align-items: center; justify-content: flex-end; }.tabs { display: flex; flex-wrap: wrap; gap: .5rem; }.tab-button, .secondary-button { border: 1px solid var(--ofx-border); border-radius: .5rem; background: var(--ofx-surface); color: var(--ofx-text); cursor: pointer; padding: .65rem .8rem; }.tab-button.active { border-color: var(--ofx-accent); color: var(--ofx-accent); font-weight: 700; }.tab-button:disabled, .secondary-button:disabled { cursor: not-allowed; opacity: .55; }.table-scroll { overflow: auto; }.table-scroll table { border-collapse: collapse; min-width: 44rem; width: 100%; }.table-scroll th, .table-scroll td { border-bottom: 1px solid var(--ofx-border); padding: .7rem; text-align: left; vertical-align: top; white-space: nowrap; }.table-scroll th { color: var(--ofx-text-muted); font-size: .72rem; text-transform: uppercase; }.table-scroll tr.selected { background: var(--ofx-surface-muted); }.cluster-layout { display: grid; gap: 1rem; grid-template-columns: minmax(0, 1.2fr) minmax(18rem, .8fr); }.member-panel { border: 1px solid var(--ofx-border); border-radius: .75rem; padding: 1rem; }.member-table table { min-width: 30rem; }@media (max-width: 56rem) { .section-heading, .actions { align-items: stretch; flex-direction: column; }.actions button, .ofx-button, .secondary-button { width: 100%; }.cluster-layout { grid-template-columns: 1fr; } }
</style>
