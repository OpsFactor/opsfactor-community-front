import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createI18n } from 'vue-i18n';

test('baricenter labels and exported columns are localized without changing origin identity', async () => {
  const roots = [
    process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front',
    process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front',
  ];
  let source = '';
  for (const root of roots) {
    const directory = root + '/src/modules/distribution/';
    const catalog = readFileSync(directory + 'pages/sales-baricenter-messages.ts', 'utf8');
    if (source) assert.equal(catalog, source);
    source = catalog;
    const { salesBaricenterMessages } = await import(pathToFileURL(directory + 'pages/sales-baricenter-messages.ts').href);
    assert.deepEqual(Object.keys(salesBaricenterMessages.en).sort(), Object.keys(salesBaricenterMessages['pt-BR']).sort());
    const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: salesBaricenterMessages });
    assert.equal(i18n.global.t('transfer', { unit: 'kg' }), 'Volume total transferido (kg)');
    assert.equal(i18n.global.t('simulatedLocation', { id: 4 }), 'Localidade simulada nº 4');
    i18n.global.locale.value = 'en';
    assert.equal(i18n.global.t('transfer', { unit: 'kg' }), 'Total Transfer Volume (kg)');
    const page = readFileSync(directory + 'pages/SalesBaricenterPage.vue', 'utf8');
    assert.ok(page.includes('columns: originDestinationColumns.value'));
    assert.ok(page.includes('columns: consolidatedColumns.value'));
    assert.ok(page.includes("field: 'originLocationId'"));
    const map = readFileSync(directory + 'components/SalesBaricenterMap.vue', 'utf8');
    assert.ok(map.includes('row.originLocationId === selectedOriginLabel.value'));
    assert.ok(map.includes('selectedOriginLabel.value = originLabel'));
    assert.ok(map.includes("t('simulatedLocation'"));
  }
});
