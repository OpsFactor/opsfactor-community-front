<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { workspacePagesMessages } from './workspace-pages-messages';
import ReportPageLayout from './ReportPageLayout.vue';
import OfxPageHeader from './OfxPageHeader.vue';
import OfxSectionCard from './OfxSectionCard.vue';

const { t } = useI18n({ useScope: 'local', messages: workspacePagesMessages });

const props = defineProps<{
  title: string;
  description: string;
  moduleName: string;
}>();
</script>

<template>
  <ReportPageLayout>
    <OfxPageHeader :eyebrow="props.moduleName" :title="props.title" :description="props.description" />
    <OfxSectionCard
      :title="t('overview')"
      :description="t('overviewHelp')"
    >
      <p class="text-sm text-[color:var(--ofx-text-muted)]">{{ t('choosePage') }}</p>
    </OfxSectionCard>
  </ReportPageLayout>
</template>
