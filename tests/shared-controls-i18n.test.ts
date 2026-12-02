import assert from 'node:assert/strict';
import test from 'node:test';
import { createI18n } from 'vue-i18n';
import { commonMessages } from '../packages/front-core/src/i18n/common.ts';
import { periodPickerMessages } from '../packages/front-core/src/i18n/period-picker.ts';

test('shared controls and period labels have matching keys and switch language', () => {
  assert.deepEqual(Object.keys(commonMessages.en).sort(), Object.keys(commonMessages['pt-BR']).sort());
  assert.deepEqual(Object.keys(periodPickerMessages.en).sort(), Object.keys(periodPickerMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: {
    en: { common: commonMessages.en, periodPicker: periodPickerMessages.en },
    'pt-BR': { common: commonMessages['pt-BR'], periodPicker: periodPickerMessages['pt-BR'] },
  } });
  assert.equal(i18n.global.t('common.selectValue'), 'Selecione um valor');
  assert.equal(i18n.global.t('common.days', 1), '1 dia');
  assert.equal(i18n.global.t('common.days', 3), '3 dias');
  assert.equal(i18n.global.t('periodPicker.weekStart', { week: '01', date: '01/01/2026' }), 'S01 - início em 01/01/2026');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('common.selectValue'), 'Select value');
  assert.equal(i18n.global.t('common.days', 1), '1 day');
  assert.equal(i18n.global.t('common.days', 3), '3 days');
  assert.equal(i18n.global.t('periodPicker.weekStart', { week: '01', date: '1/1/26' }), 'W01 - starts 1/1/26');
});
