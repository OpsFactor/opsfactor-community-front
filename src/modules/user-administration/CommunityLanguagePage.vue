<script setup lang="ts">
import { TaskPageLayout, OfxPageHeader, OfxSectionCard } from '@opsfactor/front-shell';
import InterfaceLanguageSelector from '@/components/InterfaceLanguageSelector.vue';
</script>

<template>
  <TaskPageLayout>
    <OfxPageHeader :title="$t('language.title')" />
    <OfxSectionCard :title="$t('language.title')">
      <InterfaceLanguageSelector />
    </OfxSectionCard>
  </TaskPageLayout>
</template>
