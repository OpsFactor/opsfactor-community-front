<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  OfxLocationCharacteristicsFilter,
  OfxLocationsFilter,
  OfxMaterialCharacteristicsFilter,
  OfxMaterialsFilter,
  OfxOperationFilters,
} from '@opsfactor/front-shell';
import { communityNamedOptionLabel } from '@/services/community-option-catalog.service';
import type {
  MaterialLocationScope,
  MaterialLocationScopeCatalog,
} from './material-location-scope.types';

const props = defineProps<{
  catalog: MaterialLocationScopeCatalog;
  title?: string;
  description?: string;
}>();
const { t } = useI18n({ useScope: 'local', inheritLocale: true, messages: {
  en: {
    title: 'Material and location scope', description: 'Use public master-data characteristics to restrict the initial selection.',
    materials: 'Material Filters', materialsHelp: 'Restrict the extraction by individual materials or material characteristics.',
    locations: 'Location Filters', locationsHelp: 'Restrict the extraction by individual locations or location characteristics.',
    allMaterials: 'All active materials', allLocations: 'All active locations', allValues: 'All values',
  },
  'pt-BR': {
    title: 'Escopo de produto e localidade', description: 'Use características públicas dos cadastros para restringir a seleção inicial.',
    materials: 'Filtros de produto', materialsHelp: 'Restrinja a extração por produtos ou características de produto.',
    locations: 'Filtros de localidade', locationsHelp: 'Restrinja a extração por localidades ou características de localidade.',
    allMaterials: 'Todos os produtos ativos', allLocations: 'Todas as localidades ativas', allValues: 'Todos os valores',
  },
} });

const model = defineModel<MaterialLocationScope>({ required: true });
const materialOptions = computed(() => props.catalog.materials
  .filter((material) => material.active !== false)
  .map((material) => ({ value: material.id, label: communityNamedOptionLabel(material) })));
const locationOptions = computed(() => props.catalog.locations
  .filter((location) => location.active !== false)
  .map((location) => ({ value: location.id, label: communityNamedOptionLabel(location) })));

/** Emits a fresh canonical scope so consumers never depend on nested mutation. */
function updateScope(patch: Partial<MaterialLocationScope>): void {

  model.value = { ...model.value, ...patch };

}

function updateMaterialCharacteristic(characteristicId: string, values: string[]): void {

  updateScope({
    valuesByMaterialCharacteristicId: {
      ...model.value.valuesByMaterialCharacteristicId,
      [characteristicId]: values,
    },
  });

}

function updateLocationCharacteristic(characteristicId: string, values: string[]): void {

  updateScope({
    valuesByLocationCharacteristicId: {
      ...model.value.valuesByLocationCharacteristicId,
      [characteristicId]: values,
    },
  });

}
</script>

<template>
  <div class="space-y-4">
    <div>
      <h3 class="text-sm font-semibold text-white/88">{{ props.title ?? t('title') }}</h3>
      <p v-if="props.description ?? t('description')" class="mt-1 text-sm text-white/54">{{ props.description ?? t('description') }}</p>
    </div>

    <OfxOperationFilters
      :title="t('materials')"
      :description="t('materialsHelp')"
      :show-date="false"
      :show-locations="false"
      :show-location-characteristics="false"
      :show-custom-selectors="false"
      :slot-order="['materials', 'material-characteristics']"
    >
      <template #materials>
        <OfxMaterialsFilter
          :model-value="model.materialIds"
          :options="materialOptions"
          :placeholder="t('allMaterials')"
          @update:model-value="updateScope({ materialIds: $event })"
        />
      </template>

      <template #material-characteristics>
        <OfxMaterialCharacteristicsFilter
          v-for="characteristic in catalog.materialCharacteristics"
          :key="characteristic.caracteristicaId"
          :model-value="model.valuesByMaterialCharacteristicId[characteristic.caracteristicaId] ?? []"
          :label="characteristic.descricao"
          :options="characteristic.listaAtributos.map((value) => ({ value, label: value }))"
          :placeholder="t('allValues')"
          @update:model-value="updateMaterialCharacteristic(characteristic.caracteristicaId, $event)"
        />
      </template>
    </OfxOperationFilters>

    <OfxOperationFilters
      :title="t('locations')"
      :description="t('locationsHelp')"
      :show-date="false"
      :show-materials="false"
      :show-material-characteristics="false"
      :show-custom-selectors="false"
      :slot-order="['locations', 'location-characteristics']"
    >
      <template #locations>
        <OfxLocationsFilter
          :model-value="model.locationIds"
          :options="locationOptions"
          :placeholder="t('allLocations')"
          @update:model-value="updateScope({ locationIds: $event })"
        />
      </template>

      <template #location-characteristics>
        <OfxLocationCharacteristicsFilter
          v-for="characteristic in catalog.locationCharacteristics"
          :key="characteristic.caracteristicaId"
          :model-value="model.valuesByLocationCharacteristicId[characteristic.caracteristicaId] ?? []"
          :label="characteristic.descricao"
          :options="characteristic.listaAtributos.map((value) => ({ value, label: value }))"
          :placeholder="t('allValues')"
          @update:model-value="updateLocationCharacteristic(characteristic.caracteristicaId, $event)"
        />
      </template>
    </OfxOperationFilters>
  </div>
</template>
