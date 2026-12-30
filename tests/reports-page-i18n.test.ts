import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createSSRApp, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { createI18n } from 'vue-i18n';
import { createServer } from 'vite';

test('reference pages translate their content and retain navigation targets', async () => {
  const roots = [
    process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front',
    process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front',
  ];
  for (const root of roots) {
    const server = await createServer({
      root, server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom',
      plugins: [{
        name: 'reports-shell-stub', enforce: 'pre',
        resolveId(source) { return source.replaceAll('\\', '/').endsWith('/components/ofx/navigation/OfxLegacyScreenPage.vue') ? '\0reports-shell-stub' : null; },
        load(id) { return id === '\0reports-shell-stub' ? `import { h } from 'vue'; export default { inheritAttrs: false, setup(_, { attrs }) { return () => h('pre', JSON.stringify(attrs)); } };` : null; },
      }],
    });
    try {
      const { default: page } = await server.ssrLoadModule('/src/modules/visibility/pages/ReportsPage.vue');
      const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: { en: {}, 'pt-BR': {} } });
      const render = () => renderToString(createSSRApp({ render: () => h(page) }).use(i18n));
      const portuguese = await render();
      assert.match(portuguese, /Relatórios/);
      assert.match(portuguese, /Exportar e compartilhar/);
      assert.match(portuguese, /\/visibility\/plan-comparison/);
      i18n.global.locale.value = 'en';
      const english = await render();
      assert.match(english, /Report launcher/);
      assert.match(english, /Export and share/);
      assert.match(english, /\/visibility\/plan-comparison/);

      const { default: distributionPage } = await server.ssrLoadModule('/src/modules/distribution/pages/DrpParametrizationPage.vue');
      const renderDistribution = () => renderToString(createSSRApp({ render: () => h(distributionPage) }).use(i18n));
      assert.match(await renderDistribution(), /Replenishment profiles/);
      i18n.global.locale.value = 'pt-BR';
      const distribution = await renderDistribution();
      assert.match(distribution, /Perfis de reposição/);
      assert.match(distribution, /9 perfis/);
      assert.match(distribution, /\/distribution\/deployment/);

      const { default: pricingPage } = await server.ssrLoadModule('/src/modules/pricing/pages/PriceSimulationPage.vue');
      const renderPricing = () => renderToString(createSSRApp({ render: () => h(pricingPage) }).use(i18n));
      const pricingPt = await renderPricing();
      assert.match(pricingPt, /Simulação de preços/);
      assert.match(pricingPt, /Linha do tempo comercial/);
      assert.match(pricingPt, /\/pricing\/elasticity/);
      i18n.global.locale.value = 'en';
      const pricingEn = await renderPricing();
      assert.match(pricingEn, /Price Simulation/);
      assert.match(pricingEn, /Commercial Timeline/);
      assert.match(pricingEn, /\/pricing\/elasticity/);

      for (const [name, englishTitle, portugueseTitle, target] of [
        ['ElasticityPage', 'Regression Quality', 'Qualidade da regressão', '/pricing/assortment'],
        ['AssortmentPage', 'Assortment Matrices', 'Matrizes de sortimento', '/pricing/elasticity'],
      ]) {
        const { default: referencePage } = await server.ssrLoadModule(`/src/modules/pricing/pages/${name}.vue`);
        const renderReference = () => renderToString(createSSRApp({ render: () => h(referencePage) }).use(i18n));
        i18n.global.locale.value = 'pt-BR';
        const pt = await renderReference();
        assert.ok(pt.includes(portugueseTitle));
        assert.ok(pt.includes(target));
        i18n.global.locale.value = 'en';
        const en = await renderReference();
        assert.ok(en.includes(englishTitle));
        assert.ok(en.includes(target));
      }

      for (const [name, englishTitle, portugueseTitle, target] of [
        ['ProductDetailsPage', 'Attribute groups', 'Grupos de atributos', '/configuration/material-filter'],
        ['ProductLocationPage', 'Assignment logic', 'Lógica de atribuição', '/configuration/global-parameters'],
        ['MaterialFilterPage', 'Filter behavior', 'Comportamento dos filtros', '/configuration/product-details'],
        ['SalesCurvesPage', 'Curve structure', 'Estrutura da curva', '/configuration/transportation-line'],
        ['TransportationLinePage', 'Line definition', 'Definição da linha', '/configuration/product-location'],
        ['ConfigurationProductionPage', 'Plant setup', 'Configuração da fábrica', '/configuration/global-parameters'],
      ]) {
        assert.doesNotMatch(readFileSync(`${root}/src/modules/configuration/pages/${name}.vue`, 'utf8'), /t\(t\(/);
        const { default: referencePage } = await server.ssrLoadModule(`/src/modules/configuration/pages/${name}.vue`);
        const renderReference = () => renderToString(createSSRApp({ render: () => h(referencePage) }).use(i18n));
        i18n.global.locale.value = 'pt-BR';
        const pt = await renderReference();
        assert.ok(pt.includes(portugueseTitle));
        assert.ok(pt.includes(target));
        if (name === 'TransportationLinePage') assert.ok(pt.includes('Linha de transporte'));
        i18n.global.locale.value = 'en';
        const en = await renderReference();
        assert.ok(en.includes(englishTitle));
        assert.ok(en.includes(target));
        if (name === 'TransportationLinePage') assert.ok(en.includes('Transportation Lane by Supply Network Version'));
      }
    } finally {
      await server.close();
    }
  }
});
