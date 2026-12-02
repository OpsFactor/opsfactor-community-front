import assert from 'node:assert/strict';
import test from 'node:test';
import { createI18n } from 'vue-i18n';
import { dataOperationsMessages } from '../packages/front-core/src/i18n/data-operations.ts';

test('data operation controls follow the selected language', () => {
  assert.deepEqual(Object.keys(dataOperationsMessages.en).sort(), Object.keys(dataOperationsMessages['pt-BR']).sort());
  const i18n = createI18n({
    legacy: false,
    locale: 'pt-BR',
    messages: { en: { dataOpsShared: dataOperationsMessages.en }, 'pt-BR': { dataOpsShared: dataOperationsMessages['pt-BR'] } },
  });
  assert.equal(i18n.global.t('dataOpsShared.importBackground'), 'Importar em segundo plano');
  assert.equal(i18n.global.t('dataOpsShared.requiredFilters'), 'Preencha os filtros obrigatórios antes de executar esta ação.');
  assert.equal(i18n.global.t('dataOpsShared.exportScope'), 'Escopo da exportação');
  assert.equal(i18n.global.t('dataOpsShared.waiting'), 'Aguardando execução');
  assert.equal(i18n.global.t('dataOpsShared.retryStatus'), 'Verificar status novamente');
  assert.equal(i18n.global.t('dataOpsShared.targetDeliveryDate'), 'Data prevista de entrega');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('dataOpsShared.importBackground'), 'Import in background');
  assert.equal(i18n.global.t('dataOpsShared.planPeriod'), 'Plan period');
});
