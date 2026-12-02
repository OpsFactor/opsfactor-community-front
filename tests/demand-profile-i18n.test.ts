import assert from 'node:assert/strict';
import test from 'node:test';
import { createSSRApp } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { createServer } from 'vite';
import { createI18n } from 'vue-i18n';
import { commonMessages } from '../packages/front-core/src/i18n/common.ts';
import { demandProfileMessages } from '../src/modules/demand-execution-profiles/demand-profile-messages.ts';

test('demand profile editor has matching translations and renders in both languages', async () => {
  assert.deepEqual(Object.keys(demandProfileMessages.en).sort(), Object.keys(demandProfileMessages['pt-BR']).sort());
  const modules: Record<string, string> = {
    'community-authentication.service': 'export const httpClient = {}',
    'community-option-catalog.service': 'export async function loadCommunityUnitOfMeasureIds() { return []; }',
    'demand-execution-profiles.service': 'export class DemandExecutionProfilesInspectorService { constructor() {} }',
    'calendar-profiles.service': 'export async function fetchCalendarProfiles() { return []; } export function requireCalendarProfile() {}',
  };
  const server = await createServer({
    server: { middlewareMode: true }, appType: 'custom',
    plugins: [{
      name: 'demand-profile-test-services', enforce: 'pre',
      resolveId(source) {
        const name = Object.keys(modules).find((key) => source.endsWith(key) || source.endsWith(`${key}.ts`));
        return name ? `\0test:${name}` : null;
      },
      load(id) { return id.startsWith('\0test:') ? modules[id.slice(6)] : null; },
    }],
  });
  try {
    const { default: page } = await server.ssrLoadModule('/src/modules/demand-execution-profiles/DemandExecutionProfilesInspectorPage.vue');
    const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: {
      en: { common: commonMessages.en }, 'pt-BR': { common: commonMessages['pt-BR'] },
    }, missingWarn: false, fallbackWarn: false });
    const render = async () => {
      const app = createSSRApp(page).use(i18n);
      app.component('RouterLink', { template: '<a><slot /></a>' });
      return renderToString(app);
    };
    const portuguese = await render();
    assert.match(portuguese, /Perfis de execução de demanda/);
    assert.match(portuguese, /Novo perfil/);
    i18n.global.locale.value = 'en';
    const english = await render();
    assert.match(english, /Demand Execution Profiles/);
    assert.match(english, /New profile/);
  } finally {
    await server.close();
  }
});
