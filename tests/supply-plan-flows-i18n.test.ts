import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { createI18n } from 'vue-i18n';

test('Supply flow labels and interpolation match across Legacy and Enterprise', async () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const dir = '/src/modules/visibility/pages/';
  const catalog = 'supply-plan-flows-messages.ts';
  assert.equal(readFileSync(legacy + dir + catalog, 'utf8'), readFileSync(enterprise + dir + catalog, 'utf8'));
  const { supplyPlanFlowsMessages } = await import(pathToFileURL(enterprise + dir + catalog).href);
  assert.deepEqual(Object.keys(supplyPlanFlowsMessages.en).sort(), Object.keys(supplyPlanFlowsMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: supplyPlanFlowsMessages });
  assert.equal(i18n.global.t('regionTitle', { name: 'Sul' }), 'Região Sul');
  assert.equal(i18n.global.t('materialsOne', { count: 1 }), '1 material selecionado');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('regionTitle', { name: 'South' }), 'Region South');
  for (const root of [legacy, enterprise]) {
    const page = readFileSync(root + dir + 'SupplyPlanFlowsPage.vue', 'utf8');
    assert.match(page, /new Intl\.NumberFormat\(locale.value/);
    assert.match(page, /currency: 'BRL'/);
    assert.match(page, /new Set\(\['End Client', 'Commercial Region'\]\)/);
    assert.match(page, /keys\[value\] \? t\(keys\[value\]\) : value/);
  }
});
