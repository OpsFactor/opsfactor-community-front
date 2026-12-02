import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createI18n } from 'vue-i18n';

test('freight curves localize labels and retain regression and cost-basis codes', async () => {
  const roots = [
    process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front',
    process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front',
  ];
  let previous = '';
  for (const root of roots) {
    const directory = root + '/src/modules/distribution/pages/';
    const source = readFileSync(directory + 'freight-cost-messages.ts', 'utf8');
    if (previous) assert.equal(source, previous);
    previous = source;
    const { freightCostMessages } = await import(pathToFileURL(directory + 'freight-cost-messages.ts').href);
    assert.deepEqual(Object.keys(freightCostMessages.en).sort(), Object.keys(freightCostMessages['pt-BR']).sort());
    const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: freightCostMessages });
    assert.equal(i18n.global.t('costUnit', { unit: 'kg' }), 'Custo / kg');
    assert.equal(i18n.global.t('logarithmic'), 'Logarítmica');
    i18n.global.locale.value = 'en';
    assert.equal(i18n.global.t('costUnit', { unit: 'kg' }), 'Cost / kg');
    const page = readFileSync(directory + 'FreightCostPage.vue', 'utf8');
    for (const code of ['LINEAR', 'LOGARITHMIC', 'NONNEGATIVE_LINEAR', 'UNIT', 'SHIPMENT']) assert.ok(page.includes("'" + code + "'"));
    assert.ok(page.includes('new Intl.NumberFormat(locale.value,'));
  }
});
