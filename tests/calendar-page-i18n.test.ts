import assert from 'node:assert/strict';
import test from 'node:test';
import { createSSRApp } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { createServer } from 'vite';
import { createI18n } from 'vue-i18n';
import { commonMessages } from '../packages/front-core/src/i18n/common.ts';

test('Community calendar screen renders in both languages', async () => {
  const server = await createServer({
    server: { middlewareMode: true }, appType: 'custom',
    plugins: [{
      name: 'calendar-test-service',
      enforce: 'pre',
      resolveId(source) { return source === './calendar-profiles.service' ? '\0calendar-test-service' : null; },
      load(id) {
        return id === '\0calendar-test-service'
          ? 'export async function fetchCalendarProfiles() { return []; } export async function saveCalendarProfile(value) { return value; }'
          : null;
      },
    }],
  });
  try {
    const { default: page } = await server.ssrLoadModule('/src/modules/calendar-profiles/CalendarProfilesPage.vue');
    const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: {
      en: { common: commonMessages.en }, 'pt-BR': { common: commonMessages['pt-BR'] },
    }, missingWarn: false, fallbackWarn: false });
    i18n.global.locale.value = 'pt-BR';
    const portuguese = await renderToString(createSSRApp(page).use(i18n));
    assert.match(portuguese, /Perfis de calendário/);
    assert.match(portuguese, /Novo calendário/);
    assert.match(portuguese, /Periodicidade/);
    i18n.global.locale.value = 'en';
    const english = await renderToString(createSSRApp(page).use(i18n));
    assert.match(english, /Calendar profiles/);
    assert.match(english, /New calendar/);
    assert.match(english, /Bucket size/);
  } finally {
    await server.close();
  }
});
