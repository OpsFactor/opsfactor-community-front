import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createI18n } from 'vue-i18n';
import { demandProfileMessages } from '../src/modules/demand-execution-profiles/demand-profile-messages.ts';

test('demand profile catalogs match and backend enum values remain canonical', () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const source = readFileSync(new URL('../src/modules/demand-execution-profiles/demand-profile-messages.ts', import.meta.url), 'utf8');
  assert.deepEqual(Object.keys(demandProfileMessages.en).sort(), Object.keys(demandProfileMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: demandProfileMessages });
  assert.equal(i18n.global.t('legacyBinaryTree'), 'Árvore binária');
  assert.equal(i18n.global.t('legacyEvaluationLag'), 'Defasagem da avaliação');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('legacyBinaryTree'), 'Binary Tree');
  for (const root of [legacy, enterprise]) {
    const dir = root + '/src/modules/demand-planning/pages/';
    assert.equal(readFileSync(dir + 'demand-profile-messages.ts', 'utf8'), source);
    const page = readFileSync(dir + 'DemandExecutionProfilesPage.vue', 'utf8');
    assert.match(page, /draft.autofitModelType === 'Binary Tree'/);
    assert.match(page, /label: demandLabel\(option.label\)/);
  }
});
