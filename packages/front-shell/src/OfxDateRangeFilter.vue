<script setup lang="ts">
import OfxDateRangePicker from './OfxDateRangePicker.vue';

const model = defineModel<[Date | null, Date | null] | null>({ default: null });

const props = withDefaults(
  defineProps<{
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
  <OfxDateRangePicker
    v-model="model"
    :label="props.label ?? $t('common.dateRange')"
    :help-text="props.helpText"
    :placeholder="props.placeholder ?? $t('common.chooseDateRange')"
  />
</template>
