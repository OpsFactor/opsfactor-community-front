<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n({ useScope: 'local', inheritLocale: true, messages: {
  en: { title: 'Incompatible runtime', description: 'This frontend is not compatible with the connected backend.' },
  'pt-BR': { title: 'Ambiente incompatível', description: 'Esta interface não é compatível com o servidor conectado.' },
} });
</script>

<template>
  <main class="bootstrap-error">
    <p class="eyebrow">OpsFactor</p>
    <h1>{{ t('title') }}</h1>
    <p>{{ t('description') }}</p>
  </main>
</template>
