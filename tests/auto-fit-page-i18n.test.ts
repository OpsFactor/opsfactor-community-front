import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createI18n } from 'vue-i18n';

test('Auto-fit page presents common workspace messages in the selected language', async () => {
  const roots = [
    process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front',
    process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front',
  ];
  for (const root of roots) {
    const directory = root + '/src/modules/demand-planning/pages/';
    const { autoFitMessages } = await import(pathToFileURL(directory + 'auto-fit-messages.ts').href);
    assert.deepEqual(Object.keys(autoFitMessages.en).sort(), Object.keys(autoFitMessages['pt-BR']).sort());
    const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: autoFitMessages });
    assert.equal(i18n.global.t('autoFitConfiguration'), 'Configuração de Auto-fit');
    assert.equal(i18n.global.t('noSales'), 'Sem vendas');
    assert.equal(i18n.global.t('modelCount', { count: 3 }), '3 modelos');
    assert.equal(i18n.global.t('statisticalModel'), 'Modelo estatístico');
    assert.equal(i18n.global.t('nodeOption', { role: 'Folha ativa', id: 4, size: ' · 20 DFUs', count: 3 }), 'Folha ativa #4 · 20 DFUs · 3 modelos avaliados');
    assert.equal(i18n.global.t('seriesUnavailable', { id: 'x' }), 'x · indisponível no catálogo atual');
    i18n.global.locale.value = 'en';
    assert.equal(i18n.global.t('autoFitConfiguration'), 'Auto-fit Configuration');
    assert.equal(i18n.global.t('noSales'), 'No Sales');
    assert.equal(i18n.global.t('modelCount', { count: 3 }), '3 models');
    assert.equal(i18n.global.t('nodeOption', { role: 'Active leaf', id: 4, size: ' · 20 DFUs', count: 3 }), 'Active leaf #4 · 20 DFUs · 3 evaluated models');
    const page = readFileSync(directory + 'AutoFitConfigurationPage.vue', 'utf8');
    assert.ok(page.includes("t('autoFitConfiguration')"));
    assert.ok(page.includes('Intl.NumberFormat(locale.value,'));
    assert.ok(page.includes('Intl.DateTimeFormat(locale.value,'));
    assert.ok(page.includes("field: 'statisticalModel'"));
    assert.ok(page.includes("field: 'forecast'"));
    assert.ok(page.includes("header: t('statisticalModel')"));
    assert.ok(page.includes('const metricOptions = computed<'));
  }
});

test('Auto-fit tree labels change with locale without changing graph discriminator values', async () => {
  const roots = [
    process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front',
    process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front',
  ];
  for (const root of roots) {
    const directory = root + '/src/modules/demand-planning/components/';
    const { autoFitTreeMessages } = await import(pathToFileURL(directory + 'auto-fit-tree-messages.ts').href);
    assert.deepEqual(Object.keys(autoFitTreeMessages.en).sort(), Object.keys(autoFitTreeMessages['pt-BR']).sort());
    const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: autoFitTreeMessages });
    assert.equal(i18n.global.t('leafSelected', { number: 8 }), 'Folha 8 selecionada');
    assert.equal(i18n.global.t('rootNode'), 'Nó raiz');
    i18n.global.locale.value = 'en';
    assert.equal(i18n.global.t('leafSelected', { number: 8 }), 'Leaf 8 selected');
    assert.equal(i18n.global.t('rootNode'), 'Root Node');
    const panel = readFileSync(directory + 'AutoFitBinaryTreePanel.vue', 'utf8');
    assert.ok(panel.includes("_type: 'Leaf Node'"));
    assert.ok(panel.includes("_type: 'Root Node'"));
    assert.ok(panel.includes("params.name?.startsWith(t('rootNode'))"));
    assert.ok(panel.includes("emit('selectNode', node.nodeId)"));
    assert.ok(panel.includes("new Intl.NumberFormat(locale.value,"));
  }
});
