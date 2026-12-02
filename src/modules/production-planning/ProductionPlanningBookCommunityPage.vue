<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { planningBookCommunityMessages } from '../planning-books/planning-book-community-messages';
import { i18n } from '@/app/i18n';
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, ref } from 'vue';
import { PlanningBookVirtualGrid, type PlanningBookVirtualGridColumn } from '@opsfactor/front-planning-book';
import { OfxPageHeader, OfxSectionCard } from '@opsfactor/front-shell';
import OfxSelectField from '../../components/ofx/forms/OfxSelectField.vue';
import DashboardPageLayout from '@/layouts/page/DashboardPageLayout.vue';
import {
  getProductionPlanningBook,
  getProductionPlanningBookSelectors,
  updateProductionPlanningBook,
} from './production-planning-book.service';
import {
  isValidPlannedQuantity,
  buildProductionPlanningBookRichRows,
  type ProductionPlanningBook,
  type ProductionPlanningLocationOption,
  type ProductionPlanningMaterial,
  type ProductionPlanningResource,
  type ProductionPlanningSupplyPlanOption,
  type ProductionPlanningBookRichRow,
} from './production-planning-book.types';

const { t } = useI18n({ useScope: 'local', messages: planningBookCommunityMessages });

const supplyPlans = ref<ProductionPlanningSupplyPlanOption[]>([]);
const locations = ref<ProductionPlanningLocationOption[]>([]);
const selectedSupplyPlanId = ref<number | null>(null);
const selectedLocationId = ref('');
const planningBook = ref<ProductionPlanningBook | null>(null);
const isLoadingSelectors = ref(true);
const isLoadingBook = ref(false);
const isSaving = ref(false);
const errorMessage = ref<string | null>(null);

const canOpenPlanningBook = computed(() => selectedSupplyPlanId.value !== null && selectedLocationId.value.length > 0);
const richRows = computed(() => planningBook.value === null ? [] : buildProductionPlanningBookRichRows(planningBook.value));
const supplyPlanOptions = computed(() => [
  { label: t('selectSupplyPlanCapital'), value: '' },
  ...supplyPlans.value.map((supplyPlan) => ({ label: supplyPlanLabel(supplyPlan), value: supplyPlan.supplyPlanId })),
]);
const locationOptions = computed(() => [
  { label: t('selectProductionLocation'), value: '' },
  ...locations.value.map((location) => ({ label: locationLabel(location), value: location.id })),
]);
const richColumns = computed<PlanningBookVirtualGridColumn<ProductionPlanningBookRichRow>[]>(() => [
  {
    id: 'production-row', label: t('resourceMaterial'), width: '22rem', hierarchy: true,
    getValue: (row) => row.rowLabel,
  },
  { id: 'uom', label: t('unit'), width: '6rem', getValue: (row) => row.unitOfMeasure },
  ...(planningBook.value?.periodEndDates ?? []).map((periodEndDate) => ({
    id: `period:${periodEndDate}`, label: formatPeriod(periodEndDate), width: '8rem',
    getValue: (row: ProductionPlanningBookRichRow) => row.values[periodEndDate],
  })),
]);

function errorText(error: unknown, fallback: string): string {

  return error instanceof Error ? error.message : fallback;
}

function supplyPlanLabel(supplyPlan: ProductionPlanningSupplyPlanOption): string {

  return supplyPlan.description?.trim()
    ? `#${supplyPlan.supplyPlanId} — ${supplyPlan.description}`
    : t('planNumber', { id: supplyPlan.supplyPlanId });
}

function locationLabel(location: ProductionPlanningLocationOption): string {

  return location.description?.trim() ? `${location.id} — ${location.description}` : location.id;
}

function formatPeriod(value: string): string {

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(i18n.global.locale.value, { dateStyle: 'medium' }).format(date);
}

function formatNumber(value: number | null | undefined): string {

  return value === null || value === undefined || !Number.isFinite(value)
    ? '—'
    : new Intl.NumberFormat(i18n.global.locale.value, { maximumFractionDigits: 2 }).format(value);
}

function isProductionPeriodColumn(column: PlanningBookVirtualGridColumn<ProductionPlanningBookRichRow>): boolean {

  return column.id.startsWith('period:');
}

function productionPeriodEndDate(column: PlanningBookVirtualGridColumn<ProductionPlanningBookRichRow>): string {

  return column.id.slice('period:'.length);
}

async function loadSelectors(): Promise<void> {

  isLoadingSelectors.value = true;
  errorMessage.value = null;

  try {
    const selectors = await getProductionPlanningBookSelectors();
    supplyPlans.value = selectors.supplyPlans;
    locations.value = selectors.locations;
    selectedSupplyPlanId.value ??= selectors.supplyPlans[0]?.supplyPlanId ?? null;
    selectedLocationId.value ||= selectors.locations[0]?.id ?? '';
  } catch (error) {
    errorMessage.value = errorText(error, t('productionSelectorsError'));
  } finally {
    isLoadingSelectors.value = false;
  }
}

async function openPlanningBook(): Promise<void> {

  if (!canOpenPlanningBook.value || selectedSupplyPlanId.value === null) return;

  isLoadingBook.value = true;
  errorMessage.value = null;

  try {
    planningBook.value = await getProductionPlanningBook(selectedLocationId.value, selectedSupplyPlanId.value);
  } catch (error) {
    planningBook.value = null;
    errorMessage.value = errorText(error, t('productionLoadError'));
  } finally {
    isLoadingBook.value = false;
  }
}

async function savePlannedQuantity(
  resource: ProductionPlanningResource,
  material: ProductionPlanningMaterial,
  periodEndDate: string,
  rawValue: string,
): Promise<void> {

  if (planningBook.value === null || isSaving.value) return;

  /* Number('') is zero in JavaScript; reject an empty edit instead of inventing production. */
  const normalizedValue = rawValue.trim();
  const plannedQuantity = Number(normalizedValue);
  if (normalizedValue.length === 0 || !isValidPlannedQuantity(plannedQuantity)) {
    errorMessage.value = t('invalidProductionQuantity');
    return;
  }

  const periodIndex = planningBook.value.periodEndDates.indexOf(periodEndDate);
  const previousQuantity = material.plannedQuantityByPeriod[periodIndex];
  if (previousQuantity === plannedQuantity) return;

  isSaving.value = true;
  errorMessage.value = null;

  try {
    /* The response is the complete recalculated book and replaces stale local data. */
    planningBook.value = await updateProductionPlanningBook({
      supplyPlanId: planningBook.value.supplyPlanId,
      locationId: planningBook.value.locationId,
      materialId: material.materialId,
      productionResourceId: resource.productionResourceId,
      periodEndDate,
      plannedQuantity,
    });
  } catch (error) {
    errorMessage.value = errorText(error, t('saveProductionError'));
  } finally {
    isSaving.value = false;
  }
}

/** Returns from the production workbook to the reference-style selector state. */
function leavePlanningBook(): void {

  planningBook.value = null;
}

onMounted(loadSelectors);
</script>

<template>
  <DashboardPageLayout class="production-planning-book-page">
    <OfxPageHeader v-if="!planningBook" :eyebrow="t('production')" :title="t('title')" :description="t('productionHelp')">
      <template #actions><OfxButton variant="secondary" icon="refresh" :disabled="isLoadingSelectors || isSaving" @click="loadSelectors">{{ t('refreshSelectors') }}</OfxButton></template>
    </OfxPageHeader>

    <p v-if="errorMessage" class="message message-error" role="alert">{{ errorMessage }}</p>

    <OfxSectionCard v-if="!planningBook" :title="t('selection')" :description="t('productionSelectionHelp')">
      <div class="selection-grid">
      <OfxSelectField v-model.number="selectedSupplyPlanId" :label="t('supplyPlan')" :options="supplyPlanOptions" :disabled="isLoadingSelectors || isSaving" />
      <OfxSelectField v-model="selectedLocationId" :label="t('productionLocation')" :options="locationOptions" :disabled="isLoadingSelectors || isSaving" />
      <div class="selection-open"><OfxButton variant="secondary" icon="open" :disabled="!canOpenPlanningBook || isLoadingBook || isSaving" @click="openPlanningBook">{{ isLoadingBook ? t('loading') : t('open') }}</OfxButton></div>
      </div>
    </OfxSectionCard>

    <p v-if="!planningBook && !isLoadingSelectors && !locations.length" class="muted">{{ t('noProductionLocations') }}</p>

    <section v-if="planningBook" class="planning-book-workspace-header">
      <div><div class="planning-book-workspace-eyebrow">{{ t('productionWorkspace') }}</div><div class="planning-book-workspace-meta">{{ t('planNumber', { id: planningBook.supplyPlanId }) }} <span>•</span> {{ planningBook.locationId }}</div></div>
      <OfxButton variant="filter" icon="filter" type="button" :disabled="isSaving" @click="leavePlanningBook">{{ t('reopen') }}</OfxButton>
    </section>

    <OfxSectionCard v-if="planningBook" class="mt-5" :title="t('locationPlanTitle', { location: planningBook.locationId, id: planningBook.supplyPlanId })" :description="t('capacityHelp')">

      <p v-if="!planningBook.resources.length" class="muted">{{ t('noResources') }}</p>
      <PlanningBookVirtualGrid v-else :rows="richRows" :columns="richColumns" :busy="isSaving">
        <template #cell="{ row, column, value }">
          <strong v-if="column.id === 'production-row' && row.rowType === 'resourceCapacity'">{{ value }}</strong>
          <span v-else-if="column.id === 'production-row'">{{ value }}</span>
          <template v-else-if="isProductionPeriodColumn(column)">
            <input
              v-if="row.rowType === 'materialProduction' && row.material"
              :value="row.values[productionPeriodEndDate(column)]"
              type="number"
              min="0"
              step="any"
              :disabled="isSaving"
              :aria-label="t('plannedProductionAria', { material: row.material.materialId, period: productionPeriodEndDate(column) })"
              @change="savePlannedQuantity(row.resource, row.material, productionPeriodEndDate(column), ($event.target as HTMLInputElement).value)"
            />
            <span v-else>{{ formatNumber(value as number | null | undefined) }}</span>
          </template>
          <span v-else>{{ value }}</span>
        </template>
      </PlanningBookVirtualGrid>
      <template #actions><OfxButton variant="secondary" icon="refresh" :disabled="isLoadingBook || isSaving" @click="openPlanningBook">{{ t('reload') }}</OfxButton></template>
    </OfxSectionCard>
  </DashboardPageLayout>
</template>

<style scoped>
.selection-grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); }.selection-open { align-self: end; display: flex; min-height: 2.5rem; }.selection-open .ofx-button { width: 100%; justify-content: center; }.field-label { display: grid; gap: .5rem; color: var(--ofx-text); font-size: 13px; font-weight: 500; }.field-label select, input { border: 1px solid var(--ofx-border); border-radius: 12px; background: var(--ofx-surface); padding: .55rem .75rem; color: var(--ofx-text); }.community-planning-book-rich-grid :deep(input) { min-width: 7rem; width: 7rem; }.planning-book-workspace-header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin: 1.25rem 0; border: 1px solid var(--ofx-border); border-radius: 14px; background: var(--ofx-surface-elevated); padding: 1rem 1.25rem; }.planning-book-workspace-eyebrow { color: var(--ofx-text-muted); font-size: .6875rem; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }.planning-book-workspace-meta { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .35rem; color: var(--ofx-text); font-size: .8125rem; font-weight: 600; }.planning-book-workspace-meta span { color: var(--ofx-text-muted); }.muted { color: var(--ofx-text-muted); }.message { margin-top: 1.25rem; border-radius: 14px; padding: .85rem 1rem; font-size: .875rem; }.message-error { border: 1px solid #f0b7b2; background: #fff8f7; color: #b42318; }
</style>
