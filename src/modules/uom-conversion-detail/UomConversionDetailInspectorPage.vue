<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { uomConversionMessages } from '../uom-conversion-gaps/uom-conversion-messages';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref } from 'vue';
import { OfxPageHeader, OfxSectionCard, TaskPageLayout } from '@opsfactor/front-shell';
import OfxSelectField from '../../components/ofx/forms/OfxSelectField.vue';
import { httpClient } from '../../services/community-authentication.service';
import {
  communityNamedOptionLabel,
  loadCommunityMaterials,
  loadCommunityUnitOfMeasureIds,
  type CommunityNamedOption,
} from '../../services/community-option-catalog.service';
import { UomConversionDetailInspectorService } from './uom-conversion-detail.service';
import type { UomConversionDetail } from '../uom-conversion-gaps/uom-conversion-gaps.types';

const { t } = useI18n({ useScope: 'local', messages: uomConversionMessages });

const uomConversionDetailInspectorService = new UomConversionDetailInspectorService(httpClient);
const materialId = ref('');
const originUomId = ref('');
const targetUomId = ref('');
const materials = ref<CommunityNamedOption[]>([]);
const unitOfMeasureIds = ref<string[]>([]);
const conversionDetail = ref<UomConversionDetail | null>(null);
const loading = ref(false);
const loadingOptions = ref(true);
const errorMessage = ref<string | null>(null);
const canInspect = computed(() => !loading.value
  && !loadingOptions.value
  && materialId.value.length > 0
  && originUomId.value.length > 0
  && targetUomId.value.length > 0);
const materialOptions = computed(() => [
  { label: t('selectMaterial'), value: '' },
  ...materials.value.map((material) => ({ label: communityNamedOptionLabel(material), value: material.id })),
]);
const originUomOptions = computed(() => [
  { label: t('selectOrigin'), value: '' },
  ...unitOfMeasureIds.value.map((unitOfMeasure) => ({ label: unitOfMeasure, value: unitOfMeasure })),
]);
const targetUomOptions = computed(() => [
  { label: t('selectTarget'), value: '' },
  ...unitOfMeasureIds.value.map((unitOfMeasure) => ({ label: unitOfMeasure, value: unitOfMeasure })),
]);

function rawValue(value: string | number | null | undefined): string {

  return value === null || value === undefined || value === '' ? '—' : String(value);

}

/** Reads exactly one path chosen manually; it never starts a planning-flow diagnosis. */
async function inspectConversion(): Promise<void> {

  if (!canInspect.value) {
    return;
  }

  try {
    loading.value = true;
    errorMessage.value = null;
    conversionDetail.value = await uomConversionDetailInspectorService.getDetail({
      materialId: materialId.value,
      originUomId: originUomId.value,
      targetUomId: targetUomId.value,
    });
  } catch (error) {
    conversionDetail.value = null;
    errorMessage.value = error instanceof Error ? error.message : t('inspectError');
  } finally {
    loading.value = false;
  }

}

/** Uses persisted catalogs so the conversion identity cannot be mistyped. */
onMounted(async () => {

  try {
    [materials.value, unitOfMeasureIds.value] = await Promise.all([
      loadCommunityMaterials(),
      loadCommunityUnitOfMeasureIds(),
    ]);
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('selectorsError');
  } finally {
    loadingOptions.value = false;
  }

});
</script>

<template>
  <TaskPageLayout class="uom-conversion-detail-page">
    <OfxPageHeader
      :eyebrow="t('configuration')"
      :title="t('detailTitle')"
      :description="t('detailHelp')"
    />

    <OfxSectionCard class="boundary-card" :title="t('available')">
      <p>{{ t('detailInfo') }}</p>
      <p class="muted">{{ t('detailLimits') }}</p>
    </OfxSectionCard>

    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard class="inspection-card" :title="t('conversionPath')" :description="t('pathHelp')">
      <div class="input-grid">
        <OfxSelectField v-model="materialId" :label="t('material')" :options="materialOptions" :disabled="loading || loadingOptions" />
        <OfxSelectField v-model="originUomId" :label="t('originUom')" :options="originUomOptions" :disabled="loading || loadingOptions" />
        <OfxSelectField v-model="targetUomId" :label="t('targetUom')" :options="targetUomOptions" :disabled="loading || loadingOptions" />
      </div>
      <div class="actions"><OfxButton variant="secondary" icon="open" :disabled="!canInspect" type="button" @click="inspectConversion">{{ loading ? t('inspecting') : t('inspect') }}</OfxButton></div>
    </OfxSectionCard>

    <OfxSectionCard v-if="conversionDetail" class="result-card" :title="t('materialConversion')" :description="t('rawResponse')">
      <dl class="detail-grid">
        <div><dt>{{ t('material') }}</dt><dd>{{ rawValue(conversionDetail.materialId) }}</dd></div>
        <div><dt>{{ t('originUom') }}</dt><dd>{{ rawValue(conversionDetail.originUomId) }}</dd></div>
        <div><dt>{{ t('targetUom') }}</dt><dd>{{ rawValue(conversionDetail.targetUomId) }}</dd></div>
        <div><dt>{{ t('coefficient') }}</dt><dd>{{ rawValue(conversionDetail.conversionCoefficient) }}</dd></div>
        <div class="full"><dt>{{ t('stepByStep') }}</dt><dd>{{ rawValue(conversionDetail.stepByStep) }}</dd></div>
      </dl>
    </OfxSectionCard>
  </TaskPageLayout>
</template>

<style scoped>
.boundary-card, .inspection-card, .result-card { display: grid; gap: 1rem; }.boundary-card p, .muted { color: var(--ofx-text-muted); }.input-grid, .detail-grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); }.actions { display: flex; flex-wrap: wrap; gap: 1rem; }.error { color: var(--ofx-text-danger); margin-bottom: 1rem; }.detail-grid dt { color: var(--ofx-text-muted); font-size: .75rem; font-weight: 700; text-transform: uppercase; }.detail-grid dd { margin: .35rem 0 0; white-space: pre-wrap; }.detail-grid .full { grid-column: 1 / -1; }
</style>
