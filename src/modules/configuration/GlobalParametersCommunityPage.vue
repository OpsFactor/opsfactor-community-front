<script setup lang="ts">
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { refreshLocaleAfterGlobalChange } from '@/app/i18n';
import DashboardPageLayout from '@/layouts/page/DashboardPageLayout.vue';
import OfxSelectField from '@/components/ofx/forms/OfxSelectField.vue';
import OfxTextField from '@/components/ofx/forms/OfxTextField.vue';
import OfxToggleField from '@/components/ofx/forms/OfxToggleField.vue';
import { OfxLoadingState, OfxPageHeader, OfxSectionCard } from '@opsfactor/front-shell';
import { requestJson } from '@/services/api/request';
import { loadCommunityUnitOfMeasureIds } from '@/services/community-option-catalog.service';
import type { OfxSelectOption } from '@/types/ui';

const { t } = useI18n({
  useScope: 'local',
  messages: {
    en: {
      configuration: 'Configuration', title: 'Global Parameters',
      description: 'Cross-module defaults used by demand planning, supply planning, and transactional data handling.',
      refresh: 'Refresh', saving: 'Saving...', save: 'Save Parameters', loading: 'Loading global parameters from the backend...',
      loadError: 'Unable to load global parameters.', saveError: 'Unable to save global parameters.', saved: 'Global parameter changes were saved.',
      localeRefreshError: 'Parameters were saved, but the language could not be refreshed. Reload the page.',
      general: 'General Parameters', generalHelp: 'Defaults that decide how shared configuration behaves before module-level overrides apply.',
      activation: 'Material-Location Activation Default', activeWhenAbsent: 'No Material/Location Record = Active',
      salesDocument: 'Default Sales Document Type', timeZone: 'Scheduling Time Zone', timeZoneHelp: 'Used by scheduled planning tasks.',
      transactional: 'Transactional Data', transactionalHelp: 'Rules applied when orders and deliveries are interpreted by the planning engine.',
      remainingBalance: 'Sales / Transfer / Purchase Order Quantities Represent Remaining Balance',
      demand: 'Demand Planning', demandHelp: 'Forecast horizon, normalization, forecast rounding, frozen horizon, and demand planning unit defaults.',
      forecastHorizon: 'Forecast Horizon (days)', forecastHorizonHelp: 'Number of future days projected for demand planning.',
      stockoutModel: 'Stockout Normalization Model', stockoutDoh: 'Stockout Normalization DOH', outlierModel: 'Outlier Normalization Model',
      history: 'Demand Planning Historical Period (days)', historyHelp: 'Number of past days considered by statistical forecast models.',
      frozen: 'Frozen Horizon (days)', demandUnit: 'Demand Planning Standard Unit', selectUnit: 'Select a unit', disabled: 'Deactivated',
      roundForecast: 'Round Forecast to Sales UOM', zeroMaterial: 'Allow Aggregated Adjustments for Zero Reference Material',
      zeroLocation: 'Allow Aggregated Adjustments for Zero Reference Location',
      supply: 'Supply Planning', supplyHelp: 'Supply planning availability behavior and the standard units used by network planning and logistics capacity.',
      consumeAvailability: 'Deliveries Consume Availability at First Planning Period', supplyUnit: 'Supply Network Planning Standard Unit',
      fleetWeight: 'Fleet Capacity Weight Standard Unit', fleetVolume: 'Fleet Capacity Volume Standard Unit',
      clustering: 'Clustering, Sales/Outbound Curves, New Products', clusteringHelp: 'Historical windows used by curve definition and new-product classification.',
      curveHistory: 'Curve Historical Period (days)', productHistory: 'New Product Historical Period (days)',
    },
    'pt-BR': {
      configuration: 'Configuração', title: 'Parâmetros globais',
      description: 'Padrões usados pelo planejamento de demanda, planejamento de suprimento e tratamento de dados transacionais.',
      refresh: 'Atualizar', saving: 'Salvando...', save: 'Salvar parâmetros', loading: 'Carregando parâmetros globais...',
      loadError: 'Não foi possível carregar os parâmetros globais.', saveError: 'Não foi possível salvar os parâmetros globais.', saved: 'Parâmetros globais salvos.',
      localeRefreshError: 'Os parâmetros foram salvos, mas não foi possível atualizar o idioma. Recarregue a página.',
      general: 'Parâmetros gerais', generalHelp: 'Padrões da configuração compartilhada, aplicados antes das configurações específicas de cada módulo.',
      activation: 'Ativação padrão de produto-localidade', activeWhenAbsent: 'Sem cadastro de produto-localidade = ativo',
      salesDocument: 'Tipo padrão de documento de venda', timeZone: 'Fuso horário dos agendamentos', timeZoneHelp: 'Usado pelas tarefas de planejamento agendadas.',
      transactional: 'Dados transacionais', transactionalHelp: 'Regras para a interpretação de pedidos e entregas pelo planejamento.',
      remainingBalance: 'Quantidades de pedidos de venda, transferência e compra representam o saldo restante',
      demand: 'Planejamento de demanda', demandHelp: 'Horizonte de previsão, normalização, arredondamento, horizonte congelado e unidade padrão.',
      forecastHorizon: 'Horizonte de previsão (dias)', forecastHorizonHelp: 'Número de dias futuros projetados no planejamento de demanda.',
      stockoutModel: 'Modelo de normalização de ruptura', stockoutDoh: 'Cobertura para normalização de ruptura (dias)', outlierModel: 'Modelo de normalização de valores atípicos',
      history: 'Período histórico do planejamento de demanda (dias)', historyHelp: 'Número de dias passados considerados pelos modelos de previsão estatística.',
      frozen: 'Horizonte congelado (dias)', demandUnit: 'Unidade padrão do planejamento de demanda', selectUnit: 'Selecione uma unidade', disabled: 'Desativado',
      roundForecast: 'Arredondar previsão para a unidade de venda', zeroMaterial: 'Permitir ajustes agregados com referência zero no produto',
      zeroLocation: 'Permitir ajustes agregados com referência zero na localidade',
      supply: 'Planejamento de suprimento', supplyHelp: 'Comportamento da disponibilidade e unidades padrão do planejamento de rede e da capacidade logística.',
      consumeAvailability: 'Entregas consomem disponibilidade no primeiro período de planejamento', supplyUnit: 'Unidade padrão do planejamento de rede',
      fleetWeight: 'Unidade padrão de peso da capacidade de frota', fleetVolume: 'Unidade padrão de volume da capacidade de frota',
      clustering: 'Agrupamentos, curvas de vendas e saídas, novos produtos', clusteringHelp: 'Períodos históricos para definição de curvas e classificação de novos produtos.',
      curveHistory: 'Período histórico das curvas (dias)', productHistory: 'Período histórico de novos produtos (dias)',
    },
  },
});

/**
 * Contract intentionally limited to the parameters published by Community.
 * Enterprise controls are rendered below as disabled visual gates so the page
 * keeps the legacy composition without sending private fields to this API.
 */
interface CommunityGlobalParameters {

  id?: number | null;
  timeZone?: string | null;
  defaultLocale?: string | null;
  tipoDocumentoVenda?: string | null;
  horizonteForecastDias?: number | null;
  diasHistoricosForecastEstatistico?: number | null;
  dpArredondaParaUnidadeVenda?: boolean | null;
  unidadeMedidaPadraoDP?: string | null;
  unidadeMedidaPadraoSNP?: string | null;
}

const parameters = ref<CommunityGlobalParameters>(createCommunityDefaults());
const isLoading = ref(true);
const isSaving = ref(false);
const persistedLocale = ref<string | null>(null);
const feedback = ref('');
const failure = ref('');
const unitOptions = ref<OfxSelectOption[]>([]);

const salesDocumentOptions: OfxSelectOption[] = [
  { value: 'SELLOUT', label: 'Sell-Out' },
];

const enterpriseActivationOptions = computed<OfxSelectOption[]>(() => [
  { value: 'ATIVO_SE_AUSENTE', label: t('activeWhenAbsent') },
]);

const enterpriseDisabledOptions = computed<OfxSelectOption[]>(() => [
  { value: 'DESATIVADO', label: t('disabled') },
]);

/** Returns the public defaults used when the local Community database is empty. */
function createCommunityDefaults(): CommunityGlobalParameters {

  return {
    tipoDocumentoVenda: 'SELLOUT',
    horizonteForecastDias: 365,
    diasHistoricosForecastEstatistico: 365,
    dpArredondaParaUnidadeVenda: false,
  };
}

/** Drops fields that are not part of the Community controller contract. */
function toCommunityParameters(value: CommunityGlobalParameters): CommunityGlobalParameters {

  return {
    id: value.id ?? null,
    timeZone: value.timeZone ?? null,
    defaultLocale: value.defaultLocale ?? null,
    tipoDocumentoVenda: 'SELLOUT',
    horizonteForecastDias: value.horizonteForecastDias ?? 365,
    diasHistoricosForecastEstatistico: value.diasHistoricosForecastEstatistico ?? 365,
    dpArredondaParaUnidadeVenda: false,
    unidadeMedidaPadraoDP: value.unidadeMedidaPadraoDP ?? null,
    unidadeMedidaPadraoSNP: value.unidadeMedidaPadraoSNP ?? null,
  };
}

/** Reloads the published Community values without attempting to infer private defaults. */
async function loadParameters(): Promise<void> {

  isLoading.value = true;
  failure.value = '';
  feedback.value = '';

  try {
    const [parameterSnapshot, unitOfMeasureIds] = await Promise.all([
      requestJson<CommunityGlobalParameters>('/api/secured/configs/parameters'),
      loadCommunityUnitOfMeasureIds(),
    ]);
    parameters.value = toCommunityParameters(parameterSnapshot);
    persistedLocale.value = parameters.value.defaultLocale ?? null;
    unitOptions.value = unitOfMeasureIds.map((unitOfMeasureId) => ({ value: unitOfMeasureId, label: unitOfMeasureId }));
  } catch (error) {
    failure.value = error instanceof Error ? error.message : t('loadError');
  } finally {
    isLoading.value = false;
  }
}

/** Persists only the editable Community fields displayed on this page. */
async function saveParameters(): Promise<void> {

  if (isSaving.value || isLoading.value) return;

  isSaving.value = true;
  failure.value = '';
  feedback.value = '';

  try {
    const previousLocale = persistedLocale.value;
    parameters.value = toCommunityParameters(await requestJson<CommunityGlobalParameters>(
      '/api/secured/configs/parameters',
      {
        method: 'POST',
        body: JSON.stringify(toCommunityParameters(parameters.value)),
      },
    ));
    persistedLocale.value = parameters.value.defaultLocale ?? null;
    if (previousLocale !== persistedLocale.value) {
      try {
        await refreshLocaleAfterGlobalChange();
      } catch {
        failure.value = t('localeRefreshError');
      }
    }
    feedback.value = t('saved');
  } catch (error) {
    failure.value = error instanceof Error ? error.message : t('saveError');
  } finally {
    isSaving.value = false;
  }
}

onMounted(loadParameters);
</script>

<template>
  <DashboardPageLayout>
    <OfxPageHeader
      :eyebrow="t('configuration')"
      :title="t('title')"
      :description="t('description')"
    >
      <template #actions>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <OfxButton variant="secondary" icon="refresh" type="button" :disabled="isLoading || isSaving" @click="loadParameters">{{ t('refresh') }}</OfxButton>
          <OfxButton variant="primary" icon="save" type="button" :disabled="isLoading || isSaving" @click="saveParameters">{{ t(isSaving ? 'saving' : 'save') }}</OfxButton>
        </div>
      </template>
    </OfxPageHeader>

    <OfxLoadingState v-if="isLoading" :label="t('loading')" />

    <div v-else class="grid gap-5">
      <p v-if="failure" class="error-panel" role="alert">{{ failure }}</p>
      <p v-if="feedback" class="success-panel" role="status">{{ feedback }}</p>

      <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <OfxSectionCard :title="t('general')" :description="t('generalHelp')">
          <div class="grid gap-4 md:grid-cols-2">
            <OfxSelectField :label="t('activation')" :model-value="'ATIVO_SE_AUSENTE'" :options="enterpriseActivationOptions" disabled required-edition="Pro / Enterprise" />
            <OfxSelectField v-model="parameters.tipoDocumentoVenda" :label="t('salesDocument')" :options="salesDocumentOptions" :show-placeholder-option="false" disabled required-edition="Pro / Enterprise" />
            <OfxTextField v-model="parameters.timeZone" :label="t('timeZone')" placeholder="America/Sao_Paulo" :help-text="t('timeZoneHelp')" />
            <!-- The environment default is a valid choice. Empty values display the unselected badge. -->
            <OfxSelectField
              :model-value="parameters.defaultLocale || 'runtime'"
              @update:model-value="parameters.defaultLocale = $event === 'runtime' ? null : $event"
              :label="$t('language.title')"
              :options="[
                { value: 'runtime', label: $t('language.runtime') },
                { value: 'pt-BR', label: $t('language.portuguese') },
                { value: 'en', label: $t('language.english') },
              ]"
              :show-placeholder-option="false"
            />
          </div>
        </OfxSectionCard>

        <OfxSectionCard :title="t('transactional')" :description="t('transactionalHelp')">
          <OfxToggleField :model-value="false" :label="t('remainingBalance')" disabled required-edition="Pro / Enterprise" />
        </OfxSectionCard>
      </div>

      <OfxSectionCard :title="t('demand')" :description="t('demandHelp')">
        <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <OfxTextField v-model="parameters.horizonteForecastDias" type="number" :label="t('forecastHorizon')" :help-text="t('forecastHorizonHelp')" />
          <OfxSelectField :label="t('stockoutModel')" :model-value="'DESATIVADO'" :options="enterpriseDisabledOptions" :show-placeholder-option="false" disabled required-edition="Pro / Enterprise" />
          <OfxTextField :model-value="''" type="number" :label="t('stockoutDoh')" disabled required-edition="Pro / Enterprise" />
          <OfxSelectField :label="t('outlierModel')" :model-value="'DESATIVADO'" :options="enterpriseDisabledOptions" :show-placeholder-option="false" disabled required-edition="Pro / Enterprise" />
          <OfxTextField v-model="parameters.diasHistoricosForecastEstatistico" type="number" :label="t('history')" :help-text="t('historyHelp')" />
          <OfxTextField :model-value="''" type="number" :label="t('frozen')" disabled required-edition="Pro / Enterprise" />
          <OfxSelectField v-model="parameters.unidadeMedidaPadraoDP" :label="t('demandUnit')" :options="unitOptions" :placeholder-label="t('selectUnit')" />
        </div>

        <div class="mt-5 grid gap-4 lg:grid-cols-3">
          <OfxToggleField
            :model-value="false"
            :label="t('roundForecast')"
            disabled
            required-edition="Pro / Enterprise"
          />
          <OfxToggleField :model-value="false" :label="t('zeroMaterial')" disabled required-edition="Pro / Enterprise" />
          <OfxToggleField :model-value="false" :label="t('zeroLocation')" disabled required-edition="Pro / Enterprise" />
        </div>
      </OfxSectionCard>

      <OfxSectionCard :title="t('supply')" :description="t('supplyHelp')">
        <div class="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <OfxToggleField :model-value="false" :label="t('consumeAvailability')" disabled required-edition="Pro / Enterprise" />
          <div class="grid gap-4 md:grid-cols-3">
            <OfxSelectField v-model="parameters.unidadeMedidaPadraoSNP" :label="t('supplyUnit')" :options="unitOptions" :placeholder-label="t('selectUnit')" />
            <OfxSelectField :model-value="''" :label="t('fleetWeight')" :options="unitOptions" :placeholder-label="t('selectUnit')" disabled required-edition="Pro / Enterprise" />
            <OfxSelectField :model-value="''" :label="t('fleetVolume')" :options="unitOptions" :placeholder-label="t('selectUnit')" disabled required-edition="Pro / Enterprise" />
          </div>
        </div>
      </OfxSectionCard>

      <OfxSectionCard :title="t('clustering')" :description="t('clusteringHelp')">
        <div class="grid gap-4 md:grid-cols-2">
          <OfxTextField :model-value="''" type="number" :label="t('curveHistory')" disabled required-edition="Pro / Enterprise" />
          <OfxTextField :model-value="''" type="number" :label="t('productHistory')" disabled required-edition="Pro / Enterprise" />
        </div>
      </OfxSectionCard>
    </div>
  </DashboardPageLayout>
</template>

<style scoped>
.error-panel, .success-panel { border: 1px solid; border-radius: 14px; padding: 1rem 1.25rem; font-size: .875rem; }
.error-panel { border-color: rgb(208 69 95 / .35); background: rgb(255 236 240 / .9); color: rgb(125 31 49); }
.success-panel { border-color: rgb(52 145 94 / .35); background: rgb(232 248 238 / .9); color: rgb(27 97 58); }
</style>
