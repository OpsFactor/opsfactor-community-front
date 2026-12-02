<script setup lang="ts">
import OfxEntityMultiSelect from './OfxEntityMultiSelect.vue';
import type { OfxSelectOption } from './OfxSelectOption';

const model = defineModel<string[]>({ default: [] });
const props = withDefaults(
  defineProps<{
    options: OfxSelectOption[];
    label?: string;
    helpText?: string;
    placeholder?: string;
  }>(),
  {
    helpText: '',
  },
);
</script>

<template>
  <OfxEntityMultiSelect
    v-model="model"
    :label="props.label ?? $t('common.locationCharacteristics')"
    :options="props.options"
    :help-text="props.helpText"
    :placeholder="props.placeholder ?? $t('common.allLocationCharacteristics')"
  />
</template>
