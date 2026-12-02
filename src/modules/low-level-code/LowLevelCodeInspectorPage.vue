<script setup lang="ts">
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { OfxPageHeader, OfxSectionCard, TaskPageLayout } from '@opsfactor/front-shell';
import OfxSelectField from '../../components/ofx/forms/OfxSelectField.vue';
import { httpClient } from '../../services/community-authentication.service';
import {
  communityNamedOptionLabel,
  loadCommunityMaterials,
  loadCommunitySupplyNetworkVersions,
  type CommunityNamedOption,
} from '../../services/community-option-catalog.service';
import { LowLevelCodeInspectorService } from './low-level-code.service';
import type { CommunityLowLevelCodeSnapshot } from './low-level-code.types';

const lowLevelCodeInspectorService = new LowLevelCodeInspectorService(httpClient);
const { t } = useI18n({ useScope: 'local', messages: {
  en: {
    eyebrow: 'Supply Planning', title: 'Low Level Code Inspector',
    description: 'Inspect the supply dependency path for a material and Supply Network Version.',
    diagnostic: 'Read-only diagnostic',
    diagnosticHelp: 'The server resolves the selected material path. Nodes and directed edges are shown as returned.',
    boundaryHelp: 'This view is limited to the selected material and version.',
    path: 'Material path', pathHelp: 'Select a version and material to inspect.',
    version: 'Supply Network Version', selectVersion: 'Select a Supply Network Version',
    material: 'Material', selectMaterial: 'Select a material', loading: 'Loading…', load: 'Load material path',
    loadError: 'Unable to load the material diagnostic.', optionsError: 'Unable to load the selectors.',
    nodes: 'Nodes', nodesHelp: 'Node levels are calculated by the server.', noNodes: 'No nodes were returned for this material path.',
    edges: 'Directed edges', edgesHelp: 'Edge direction and labels come from the server.', noEdges: 'No directed edges were returned for this material path.',
    type: 'Type', id: 'ID', label: 'Label', level: 'Level', from: 'From', to: 'To',
    nodeType: { material: 'Material', client: 'Client', location: 'Location', operation: 'Production routing operation', resource: 'Production resource', bill: 'Bill of materials' },
  },
  'pt-BR': {
    eyebrow: 'Planejamento de suprimento', title: 'Inspeção do código de nível baixo',
    description: 'Inspecione o caminho de dependências de suprimento de um produto e versão de rede.',
    diagnostic: 'Diagnóstico somente para leitura',
    diagnosticHelp: 'O servidor resolve o caminho do produto selecionado. Os nós e suas ligações direcionadas são exibidos conforme retornados.',
    boundaryHelp: 'Esta visão é limitada ao produto e à versão selecionados.',
    path: 'Caminho do produto', pathHelp: 'Selecione uma versão e um produto para inspecionar.',
    version: 'Versão da rede de suprimento', selectVersion: 'Selecione uma versão da rede de suprimento',
    material: 'Produto', selectMaterial: 'Selecione um produto', loading: 'Carregando…', load: 'Carregar caminho do produto',
    loadError: 'Não foi possível carregar o diagnóstico do produto.', optionsError: 'Não foi possível carregar as opções.',
    nodes: 'Nós', nodesHelp: 'Os níveis dos nós são calculados pelo servidor.', noNodes: 'Nenhum nó foi retornado para este caminho.',
    edges: 'Ligações direcionadas', edgesHelp: 'A direção e os rótulos das ligações vêm do servidor.', noEdges: 'Nenhuma ligação direcionada foi retornada para este caminho.',
    type: 'Tipo', id: 'ID', label: 'Rótulo', level: 'Nível', from: 'Origem', to: 'Destino',
    nodeType: { material: 'Produto', client: 'Cliente', location: 'Localidade', operation: 'Operação do roteiro de produção', resource: 'Recurso de produção', bill: 'Lista técnica' },
  },
} });
const nodeTypeKeys: Record<string, string> = {
  Material: 'material', Client: 'client', Location: 'location', 'Production Routing Operation': 'operation',
  'Production Resource': 'resource', 'Bill of Materials': 'bill',
};
const supplyNetworkVersionId = ref('');
const materialId = ref('');
const supplyNetworkVersions = ref<CommunityNamedOption[]>([]);
const materials = ref<CommunityNamedOption[]>([]);
const lowLevelCodeSnapshot = ref<CommunityLowLevelCodeSnapshot | null>(null);
const loading = ref(false);
const loadingOptions = ref(true);
const errorMessage = ref<string | null>(null);

const canLoad = computed(() => supplyNetworkVersionId.value.trim().length > 0 && materialId.value.trim().length > 0);
const nodes = computed(() => lowLevelCodeSnapshot.value?.nodeDTOSet ?? []);
const edges = computed(() => lowLevelCodeSnapshot.value?.edgeDTOSet ?? []);
const supplyNetworkVersionOptions = computed(() => [
  { label: t('selectVersion'), value: '' },
  ...supplyNetworkVersions.value.map((version) => ({ label: communityNamedOptionLabel(version), value: version.id })),
]);
const materialOptions = computed(() => [
  { label: t('selectMaterial'), value: '' },
  ...materials.value.map((material) => ({ label: communityNamedOptionLabel(material), value: material.id })),
]);

function formatRawValue(value: string | number | null): string {

  return value === null || value === '' ? '—' : String(value);
}

/** Mantém tipos desconhecidos como recebidos, preservando IDs e rótulos do grafo. */
function nodeTypeLabel(value: string | null): string {

  return value && Object.prototype.hasOwnProperty.call(nodeTypeKeys, value)
    ? t(`nodeType.${nodeTypeKeys[value]}`)
    : formatRawValue(value);
}

/** Reads exactly one material graph only after both operational identities are explicitly informed. */
async function loadLowLevelCode(): Promise<void> {

  if (!canLoad.value || loading.value) return;

  loading.value = true;
  errorMessage.value = null;
  lowLevelCodeSnapshot.value = null;
  try {
    lowLevelCodeSnapshot.value = await lowLevelCodeInspectorService.getMaterialSnapshot(
      supplyNetworkVersionId.value,
      materialId.value,
    );
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('loadError');
  } finally {
    loading.value = false;
  }
}

/** Loads the same persisted selectors used by the Planning Front diagnostic screens. */
onMounted(async () => {

  try {
    [supplyNetworkVersions.value, materials.value] = await Promise.all([
      loadCommunitySupplyNetworkVersions(),
      loadCommunityMaterials(),
    ]);
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('optionsError');
  } finally {
    loadingOptions.value = false;
  }

});
</script>

<template>
  <TaskPageLayout class="low-level-code-page">
    <OfxPageHeader
      :eyebrow="t('eyebrow')"
      :title="t('title')"
      :description="t('description')"
    />

    <OfxSectionCard class="boundary-card" :title="t('diagnostic')">
      <p>{{ t('diagnosticHelp') }}</p>
      <p>{{ t('boundaryHelp') }}</p>
    </OfxSectionCard>
    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard class="selector-card" :title="t('path')" :description="t('pathHelp')">
      <div class="field-grid">
        <OfxSelectField v-model="supplyNetworkVersionId" :label="t('version')" :options="supplyNetworkVersionOptions" :disabled="loading || loadingOptions" />
        <OfxSelectField v-model="materialId" :label="t('material')" :options="materialOptions" :disabled="loading || loadingOptions" />
      </div>
      <div class="actions"><OfxButton variant="secondary" icon="open" type="button" :disabled="!canLoad || loading" @click="void loadLowLevelCode()">{{ loading ? t('loading') : t('load') }}</OfxButton></div>
    </OfxSectionCard>

    <template v-if="lowLevelCodeSnapshot">
      <OfxSectionCard class="result-card" :title="t('nodes')" :description="t('nodesHelp')">
        <p v-if="nodes.length === 0" class="empty-state">{{ t('noNodes') }}</p>
        <div v-else class="table-scroll"><table><thead><tr><th>{{ t('type') }}</th><th>{{ t('id') }}</th><th>{{ t('label') }}</th><th>{{ t('level') }}</th></tr></thead><tbody><tr v-for="(node, index) in nodes" :key="`${node.id ?? 'node'}-${index}`"><td>{{ nodeTypeLabel(node.tipo) }}</td><td>{{ formatRawValue(node.id) }}</td><td>{{ formatRawValue(node.label) }}</td><td>{{ formatRawValue(node.level) }}</td></tr></tbody></table></div>
      </OfxSectionCard>
      <OfxSectionCard class="result-card" :title="t('edges')" :description="t('edgesHelp')">
        <p v-if="edges.length === 0" class="empty-state">{{ t('noEdges') }}</p>
        <div v-else class="table-scroll"><table><thead><tr><th>{{ t('from') }}</th><th>{{ t('to') }}</th><th>{{ t('label') }}</th></tr></thead><tbody><tr v-for="(edge, index) in edges" :key="`${edge.from ?? 'from'}-${edge.to ?? 'to'}-${index}`"><td>{{ formatRawValue(edge.from) }}</td><td>{{ formatRawValue(edge.to) }}</td><td>{{ formatRawValue(edge.label) }}</td></tr></tbody></table></div>
      </OfxSectionCard>
    </template>
  </TaskPageLayout>
</template>

<style scoped>
.boundary-card, .selector-card, .result-card { display: grid; gap: 1rem; }.boundary-card p, .empty-state { color: var(--ofx-text-muted); }.field-grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr)); }.actions { display: flex; justify-content: flex-end; }.table-scroll { overflow-x: auto; }.table-scroll table { border-collapse: collapse; min-width: 52rem; width: 100%; }.table-scroll th, .table-scroll td { border-bottom: 1px solid var(--ofx-border); padding: .7rem; text-align: left; vertical-align: top; white-space: nowrap; }.table-scroll th { color: var(--ofx-text-muted); font-size: .75rem; text-transform: uppercase; }.error { color: var(--ofx-text-danger); }@media (max-width: 48rem) { .actions { justify-content: stretch; }.ofx-button { width: 100%; } }
</style>
