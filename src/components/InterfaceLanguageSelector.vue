<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { loadLocalePreference, saveLocalePreference } from '@/app/i18n';
import OfxSelectField from '@/components/ofx/forms/OfxSelectField.vue';

const { t } = useI18n();
const selected = ref('');
const saving = ref(false);
const loading = ref(true);
const error = ref('');
const options = computed(() => [
  { value: '', label: t('language.default') },
  { value: 'pt-BR', label: t('language.portuguese') },
  { value: 'en', label: t('language.english') },
]);

onMounted(async () => {
  try {
    selected.value = (await loadLocalePreference()).locale ?? '';
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : String(failure);
  } finally {
    loading.value = false;
  }
});

async function changeLanguage(value: string) {
  const requested = value as 'pt-BR' | 'en' | '';
  saving.value = true;
  error.value = '';
  try {
    const preference = await saveLocalePreference(requested || null);
    selected.value = preference.locale ?? '';
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : String(failure);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="space-y-2">
    <div class="max-w-md">
      <OfxSelectField :label="t('language.title')" :model-value="selected" :options="options" :disabled="saving || loading" @update:model-value="changeLanguage" />
    </div>
    <p v-if="saving" role="status">{{ t('language.saving') }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
  </div>
</template>
