import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createI18n } from 'vue-i18n';

test('supply planning book localizes selection, edits and errors without changing payload fields', async () => {
  const roots = [
    process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front',
    process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front',
  ];
  const editionCatalogs = [];
  for (const root of roots) {
    const directory = root + '/src/modules/supply-network/pages/';
    const { supplyPlanningBookMessages } = await import(pathToFileURL(directory + 'supply-planning-book-messages.ts').href);
    editionCatalogs.push(supplyPlanningBookMessages);
    assert.deepEqual(Object.keys(supplyPlanningBookMessages.en).sort(), Object.keys(supplyPlanningBookMessages['pt-BR']).sort());
    const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: supplyPlanningBookMessages });
    assert.equal(i18n.global.t('title'), 'Área de trabalho do planejador');
    assert.equal(i18n.global.t('saveBatchCount', { count: 2 }), 'Salvar em lote (2)');
    assert.match(i18n.global.t('rollbackDetail', { message: 'Erro.' }), /Erro\. A área de trabalho foi recarregada/);
    i18n.global.locale.value = 'en';
    assert.equal(i18n.global.t('saveBatchCount', { count: 2 }), 'Save in batch (2)');
    const page = readFileSync(directory + 'SupplyPlanningBookPage.vue', 'utf8');
    assert.ok(page.includes('planId: selectedPlanId.value'));
    assert.ok(page.includes('viewName: selectedViewName.value'));
    assert.ok(page.includes('locationId: selectedLocationId.value'));
    assert.ok(page.includes("mode: 'batch'"));
  }
  assert.deepEqual(editionCatalogs[0], editionCatalogs[1]);
});
