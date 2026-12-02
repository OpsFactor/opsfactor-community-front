import assert from 'node:assert/strict';
import test from 'node:test';
import { salesOverviewMessages } from '../src/modules/demand-planning/pages/sales-overview-messages.ts';
import { createSSRApp, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { createI18n } from 'vue-i18n';
import { createServer } from 'vite';
import { commonMessages } from '../packages/front-core/src/i18n/common.ts';

test('sales overview labels are available in both supported languages', () => {
  assert.deepEqual(Object.keys(salesOverviewMessages.en).sort(), Object.keys(salesOverviewMessages['pt-BR']).sort());
  assert.equal(salesOverviewMessages['pt-BR'].sales, 'Vendas');
  assert.equal(salesOverviewMessages.en.sales, 'Sales');
  assert.match(salesOverviewMessages['pt-BR'].periods, /\{count\}/);
});

test('material and location scope defaults follow the selected language', async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom',
    plugins: [{
      name: 'scope-catalog-test', enforce: 'pre',
      resolveId(source) { return source.includes('community-option-catalog.service') ? '\0scope-catalog-test' : null; },
      load(id) { return id === '\0scope-catalog-test' ? 'export const communityNamedOptionLabel = value => value.id;' : null; },
    }],
  });
  try {
    const { default: filters } = await server.ssrLoadModule('/src/features/material-location-scope/MaterialLocationScopeFilters.vue');
    const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: {
      en: { common: commonMessages.en }, 'pt-BR': { common: commonMessages['pt-BR'] },
    } });
    const render = () => renderToString(createSSRApp({ render: () => h(filters, {
      catalog: { materials: [], locations: [], materialCharacteristics: [], locationCharacteristics: [] },
      modelValue: { materialIds: [], locationIds: [], valuesByMaterialCharacteristicId: {}, valuesByLocationCharacteristicId: {} },
    }) }).use(i18n));
    assert.match(await render(), /Todos os produtos ativos/);
    i18n.global.locale.value = 'en';
    assert.match(await render(), /All active materials/);
  } finally {
    await server.close();
  }
});
