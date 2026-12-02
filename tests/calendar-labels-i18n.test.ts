import assert from 'node:assert/strict';
import test from 'node:test';
import { createI18n } from 'vue-i18n';
import { useI18n } from 'vue-i18n';
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { commonMessages } from '../packages/front-core/src/i18n/common.ts';
import { calendarBucketLabel, calendarTypeLabel } from '../packages/front-core/src/i18n/calendar-labels.ts';
import { calendarProfilesMessages } from '../packages/front-core/src/i18n/calendar-profiles.ts';

test('calendar enum labels change language without changing canonical values', () => {
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: {
    en: { common: commonMessages.en }, 'pt-BR': { common: commonMessages['pt-BR'] },
  } });
  const bucket = 'Monthly';
  const type = 'COMPOSTO';
  assert.equal(calendarBucketLabel(bucket, i18n.global.t), 'Mensal');
  assert.equal(calendarTypeLabel(type, i18n.global.t), 'Composto');
  assert.equal(calendarBucketLabel('CUSTOM', i18n.global.t), 'CUSTOM');
  i18n.global.locale.value = 'en';
  assert.equal(calendarBucketLabel(bucket, i18n.global.t), 'Monthly');
  assert.equal(calendarTypeLabel(type, i18n.global.t), 'Composite');
  assert.equal(bucket, 'Monthly');
  assert.equal(type, 'COMPOSTO');
});

test('calendar profile screens have matching messages in both languages', () => {
  assert.deepEqual(Object.keys(calendarProfilesMessages.en).sort(), Object.keys(calendarProfilesMessages['pt-BR']).sort());
  assert.equal(calendarProfilesMessages['pt-BR'].title, 'Perfis de calendário');
  assert.equal(calendarProfilesMessages.en.title, 'Calendar profiles');
});

test('calendar screen translations and shared enum labels follow the same locale', async () => {
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: {
    en: { common: commonMessages.en }, 'pt-BR': { common: commonMessages['pt-BR'] },
  }, missingWarn: false, fallbackWarn: false });
  const view = defineComponent({
    setup() {
      const { t } = useI18n({ useScope: 'local', messages: calendarProfilesMessages });
      return () => h('p', `${t('title')} — ${calendarBucketLabel('Monthly', t)}`);
    },
  });
  assert.match(await renderToString(createSSRApp(view).use(i18n)), /Perfis de calendário — Mensal/);
  i18n.global.locale.value = 'en';
  assert.match(await renderToString(createSSRApp(view).use(i18n)), /Calendar profiles — Monthly/);
});
