import assert from 'node:assert/strict';
import test from 'node:test';
import { createSSRApp } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { createServer } from 'vite';
import { createI18n } from 'vue-i18n';
import { commonMessages } from '../packages/front-core/src/i18n/common.ts';
import { clusterScopeMessages } from '../src/modules/cluster-scope/cluster-scope-messages.ts';

test('clustering workspace renders in Portuguese and English without changing selector values', async () => {
  assert.deepEqual(Object.keys(clusterScopeMessages.en).sort(), Object.keys(clusterScopeMessages['pt-BR']).sort());
  const server = await createServer({
    server: { middlewareMode: true }, appType: 'custom',
    plugins: [{
      name: 'cluster-test-services', enforce: 'pre',
      resolveId(source) {
        if (source.endsWith('community-authentication.service') || source.endsWith('community-authentication.service.ts')) return '\0cluster-auth';
        if (source.endsWith('cluster-scope.service') || source.endsWith('cluster-scope.service.ts')) return '\0cluster-service';
        if (source.endsWith('/DashboardPageLayout.vue') || source.endsWith('\\DashboardPageLayout.vue')) return '\0cluster-layout';
        if (source.endsWith('/OfxSelectField.vue') || source.endsWith('\\OfxSelectField.vue')) return '\0cluster-select';
        return null;
      },
      load(id) {
        if (id === '\0cluster-auth') return 'export const httpClient = {}';
        if (id === '\0cluster-service') return 'export class ClusterScopeInspectorService { constructor() {} }';
        if (id === '\0cluster-layout') return 'import { h } from "vue"; export default { render() { return h("main", this.$slots.default?.()); } }';
        if (id === '\0cluster-select') return 'import { h } from "vue"; export default { props: ["options"], render() { return h("select", (this.options ?? []).map(o => h("option", { value: o.value }, o.label))); } }';
        return null;
      },
    }],
  });
  try {
    const { default: page } = await server.ssrLoadModule('/src/modules/cluster-scope/ClusterScopeInspectorPage.vue');
    const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: {
      en: { common: commonMessages.en }, 'pt-BR': { common: commonMessages['pt-BR'] },
    }, missingWarn: false, fallbackWarn: false });
    const render = () => renderToString(createSSRApp(page).use(i18n));
    const portuguese = await render();
    assert.match(portuguese, /Clusters de materiais/);
    assert.match(portuguese, /Clusters de localidades/);
    assert.match(portuguese, /value="material"/);
    assert.match(portuguese, /value="location"/);
    i18n.global.locale.value = 'en';
    const english = await render();
    assert.match(english, /Material clusters/);
    assert.match(english, /Location clusters/);
    assert.match(english, /value="material"/);
    assert.match(english, /value="location"/);
  } finally {
    await server.close();
  }
});
