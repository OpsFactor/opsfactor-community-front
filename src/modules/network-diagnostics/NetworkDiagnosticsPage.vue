<script setup lang="ts">
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { OfxPageHeader, OfxSectionCard, TaskPageLayout } from '@opsfactor/front-shell';
import OfxSelectField from '../../components/ofx/forms/OfxSelectField.vue';
import { getCircularNetworkAlerts, getSupplyNetworkVersions } from './network-diagnostics.service';
import type { CircularNetworkAlert, SupplyNetworkVersion } from './network-diagnostics.types';

const { t } = useI18n({ useScope: 'local', messages: {
  en: {
    eyebrow: 'Supply Planning', title: 'Supply Network Diagnostics',
    description: 'Inspect circular dependencies for a Supply Network Version.',
    version: 'Supply Network Version', selectVersion: 'Select a Supply Network Version',
    selectionHelp: 'The selected network is analyzed when requested.',
    diagnosing: 'Diagnosing…', diagnose: 'Diagnose circularity',
    versionError: 'Unable to load Supply Network Versions.', diagnoseError: 'Unable to diagnose Supply Network circularity.',
    circular: 'Circular dependencies', circularHelp: 'The diagnostic returns the dependencies in this table.',
    empty: 'No circular dependency was found for this Supply Network Version.',
    masterDataType: 'Master data type', masterDataId: 'Master data ID', lowLevelCode: 'Low level code',
    circularityId: 'Circularity ID', materialId: 'Reference material ID', outputMaterialId: 'BOM output material ID',
    transportation: 'Transportation line', bill: 'Bill of materials',
  },
  'pt-BR': {
    eyebrow: 'Planejamento de suprimento', title: 'Diagnóstico da rede de suprimento',
    description: 'Inspecione dependências circulares de uma versão da rede de suprimento.',
    version: 'Versão da rede de suprimento', selectVersion: 'Selecione uma versão da rede de suprimento',
    selectionHelp: 'A rede selecionada é analisada quando você solicita o diagnóstico.',
    diagnosing: 'Diagnosticando…', diagnose: 'Diagnosticar circularidade',
    versionError: 'Não foi possível carregar as versões da rede de suprimento.', diagnoseError: 'Não foi possível diagnosticar a circularidade da rede de suprimento.',
    circular: 'Dependências circulares', circularHelp: 'A tabela apresenta as dependências retornadas pelo diagnóstico.',
    empty: 'Nenhuma dependência circular foi encontrada para esta versão da rede de suprimento.',
    masterDataType: 'Tipo de dado mestre', masterDataId: 'ID do dado mestre', lowLevelCode: 'Código de nível baixo',
    circularityId: 'ID da circularidade', materialId: 'ID do produto de referência', outputMaterialId: 'ID do produto de saída da lista técnica',
    transportation: 'Linha de transporte', bill: 'Lista técnica',
  },
} });
const masterDataMessageKeys: Record<string, string> = {
  'Transportation Line': 'transportation',
  'Bill of Materials': 'bill',
};

const supplyNetworkVersions = ref<SupplyNetworkVersion[]>([]);
const supplyNetworkVersionId = ref('');
const circularNetworkAlerts = ref<CircularNetworkAlert[] | null>(null);
const isLoadingSelectors = ref(true);
const isLoadingDiagnostics = ref(false);
const errorMessage = ref<string | null>(null);

const canLoadDiagnostics = computed(() => supplyNetworkVersionId.value.trim().length > 0);
const supplyNetworkVersionOptions = computed(() => [
  { label: t('selectVersion'), value: '' },
  ...supplyNetworkVersions.value.map((version) => ({ label: supplyNetworkVersionLabel(version), value: version.id })),
]);

/** Shows a raw backend field while preserving null and absent values as unavailable. */
function formatRawValue(value: string | number | null | undefined): string {

  return value === null || value === undefined || value === '' ? '—' : String(value);

}

/** Traduz somente as categorias conhecidas, sem alterar os dados retornados. */
function masterDataLabel(value: string | null | undefined): string {

  return value && Object.prototype.hasOwnProperty.call(masterDataMessageKeys, value)
    ? t(masterDataMessageKeys[value])
    : formatRawValue(value);

}

function supplyNetworkVersionLabel(supplyNetworkVersion: SupplyNetworkVersion): string {

  return supplyNetworkVersion.description?.trim()
    ? `${supplyNetworkVersion.description} (${supplyNetworkVersion.id})`
    : supplyNetworkVersion.id;

}

/** Loads the selector only; the potentially expensive subgraph reconstruction remains explicit. */
async function loadSupplyNetworkVersions(): Promise<void> {

  isLoadingSelectors.value = true;
  errorMessage.value = null;

  try {
    supplyNetworkVersions.value = await getSupplyNetworkVersions();
    supplyNetworkVersionId.value = supplyNetworkVersions.value[0]?.id ?? '';
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('versionError');
  } finally {
    isLoadingSelectors.value = false;
  }

}

/** Replaces the raw result only after the user explicitly requests one selected network diagnostic. */
async function loadCircularNetworkDiagnostics(): Promise<void> {

  if (!canLoadDiagnostics.value) return;

  isLoadingDiagnostics.value = true;
  errorMessage.value = null;

  try {
    circularNetworkAlerts.value = await getCircularNetworkAlerts(supplyNetworkVersionId.value);
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('diagnoseError');
  } finally {
    isLoadingDiagnostics.value = false;
  }

}

onMounted(loadSupplyNetworkVersions);
</script>

<template>
  <TaskPageLayout class="network-diagnostics-page">
    <OfxPageHeader :eyebrow="t('eyebrow')" :title="t('title')" :description="t('description')" />

    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard class="filters" aria-labelledby="network-diagnostics-selection-title">
      <div class="section-header">
        <div>
          <h2 id="network-diagnostics-selection-title">{{ t('version') }}</h2>
          <p>{{ t('selectionHelp') }}</p>
        </div>
      </div>
      <OfxSelectField v-model="supplyNetworkVersionId" :label="t('version')" :options="supplyNetworkVersionOptions" :disabled="isLoadingSelectors" />
      <div class="actions">
        <OfxButton variant="primary" icon="run" :disabled="!canLoadDiagnostics || isLoadingDiagnostics" @click="loadCircularNetworkDiagnostics">
          {{ isLoadingDiagnostics ? t('diagnosing') : t('diagnose') }}
        </OfxButton>
      </div>
    </OfxSectionCard>

    <OfxSectionCard v-if="circularNetworkAlerts !== null" aria-labelledby="network-diagnostics-result-title">
      <div class="section-header">
        <div>
          <h2 id="network-diagnostics-result-title">{{ t('circular') }}</h2>
          <p>{{ t('circularHelp') }}</p>
        </div>
      </div>
      <p v-if="circularNetworkAlerts.length === 0" class="muted">{{ t('empty') }}</p>
      <div v-else class="table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">{{ t('masterDataType') }}</th>
              <th scope="col">{{ t('masterDataId') }}</th>
              <th scope="col">{{ t('lowLevelCode') }}</th>
              <th scope="col">{{ t('circularityId') }}</th>
              <th scope="col">{{ t('materialId') }}</th>
              <th scope="col">{{ t('outputMaterialId') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(circularNetworkAlert, index) in circularNetworkAlerts" :key="`${circularNetworkAlert.circularNetworkId ?? 'none'}-${circularNetworkAlert.masterData ?? 'none'}-${circularNetworkAlert.masterDataId ?? 'none'}-${index}`">
              <td>{{ masterDataLabel(circularNetworkAlert.masterData) }}</td>
              <td>{{ formatRawValue(circularNetworkAlert.masterDataId) }}</td>
              <td>{{ formatRawValue(circularNetworkAlert.lowLevelCode) }}</td>
              <td>{{ formatRawValue(circularNetworkAlert.circularNetworkId) }}</td>
              <td>{{ formatRawValue(circularNetworkAlert.materialId) }}</td>
              <td>{{ formatRawValue(circularNetworkAlert.outputMaterialId) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </OfxSectionCard>
  </TaskPageLayout>
</template>

<style scoped>
.section-header, .actions { display: flex; align-items: end; gap: 1rem; justify-content: space-between; }
.section-header h2 { margin: .25rem 0; }
.filters { display: grid; gap: 1rem; grid-template-columns: minmax(16rem, 28rem) auto; }.filters .section-header { grid-column: 1 / -1; }
.table-scroll { overflow-x: auto; } table { width: 100%; border-collapse: collapse; text-align: left; } th, td { border-top: 1px solid var(--ofx-border); padding: .8rem .65rem; vertical-align: top; white-space: nowrap; } thead th { color: var(--ofx-text-muted); font-size: .75rem; text-transform: uppercase; }.muted, .section-header p { color: var(--ofx-text-muted); }.error { color: var(--ofx-text-danger); }
</style>
