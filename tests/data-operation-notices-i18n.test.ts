import assert from 'node:assert/strict';
import test from 'node:test';
import { createI18n } from 'vue-i18n';
import { dataOperationsMessages } from '../packages/front-core/src/i18n/data-operations.ts';

test('Data-operation notifications interpolate topic and filename in both languages', () => {
  assert.deepEqual(Object.keys(dataOperationsMessages.en).sort(), Object.keys(dataOperationsMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: dataOperationsMessages });
  assert.equal(i18n.global.t('importFileError', { name: 'dados.csv' }), 'Não foi possível importar dados.csv.');
  assert.equal(i18n.global.t('exportedTopic', { topic: 'Produtos' }), 'Arquivo de Produtos exportado.');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('importFileError', { name: 'data.csv' }), 'Unable to import data.csv.');
  assert.equal(i18n.global.t('exportedTopic', { topic: 'Materials' }), 'Materials file exported.');
});
