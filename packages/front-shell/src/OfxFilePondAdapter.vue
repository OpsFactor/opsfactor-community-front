<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { shellInterfaceMessages } from './shell-interface-messages';
import vueFilePond from 'vue-filepond';
import FilePondPluginFileValidateType from 'filepond-plugin-file-validate-type';

/*
 * The shared adapter owns only the file-picker presentation and its browser
 * event normalization. Each edition keeps validation, upload endpoints, and
 * post-upload commands in its feature module.
 */
const { t } = useI18n({ useScope: 'local', messages: shellInterfaceMessages, warnHtmlMessage: false });
const FilePond = vueFilePond(FilePondPluginFileValidateType);

defineProps<{
  files?: File[];
  allowMultiple?: boolean;
  acceptedFileTypes?: string[];
  labelIdle?: string;
}>();

const emit = defineEmits<{
  updatefiles: [files: File[]];
}>();

function handleUpdateFiles(items: Array<{ file: File }>) {

  emit('updatefiles', items.map((item) => item.file));

}
</script>

<template>
  <FilePond
    name="opsfactor-file-upload"
    class-name="ofx-filepond"
    :allow-multiple="allowMultiple ?? false"
    :accepted-file-types="acceptedFileTypes"
    :label-idle="labelIdle ?? t('dropFiles')"
    :label-file-type-not-allowed="t('invalidType')"
    :file-validate-type-label-expected-types="t('expectedTypes')"
    :label-file-loading="t('loading')"
    :label-file-load-error="t('loadError')"
    :label-file-processing="t('processing')"
    :label-file-processing-complete="t('processed')"
    :label-file-processing-error="t('processError')"
    :label-button-remove-item="t('remove')"
    :label-button-retry-item-load="t('retry')"
    :label-button-retry-item-processing="t('retry')"
    :label-button-abort-item-load="t('cancel')"
    :label-button-abort-item-processing="t('cancel')"
    :label-button-undo-item-processing="t('undo')"
    @updatefiles="handleUpdateFiles"
  />
</template>
