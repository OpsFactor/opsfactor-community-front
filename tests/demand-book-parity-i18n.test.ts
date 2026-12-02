import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createI18n } from 'vue-i18n';
import { demandPlanningBookMessages } from '../src/modules/demand-planning/demand-planning-book-messages.ts';
import { localizePlanningBookKeyFigure } from '../packages/front-planning-book/src/planning-book-key-figure-labels.ts';

test('Demand book messages align and conflicting key figures are presented in the chosen language', () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const source = readFileSync(new URL('../src/modules/demand-planning/demand-planning-book-messages.ts', import.meta.url), 'utf8');
  assert.deepEqual(Object.keys(demandPlanningBookMessages.en).sort(), Object.keys(demandPlanningBookMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: demandPlanningBookMessages });
  const keyFigures = localizePlanningBookKeyFigure('Direct Demand', 'pt-BR');
  assert.match(i18n.global.t('conflictOne', { keyFigures }), /Demanda direta/);
  assert.equal(i18n.global.t('legacySaveBatchCount', { count: 3 }), 'Salvar em lote (3)');
  i18n.global.locale.value = 'en';
  assert.match(i18n.global.t('conflictOne', { keyFigures: 'Direct Demand' }), /Direct Demand/);
  for (const root of [legacy, enterprise]) {
    const dir = root + '/src/modules/demand-planning/pages/';
    assert.equal(readFileSync(dir + 'demand-planning-book-messages.ts', 'utf8'), source);
    const page = readFileSync(dir + 'PlanningBookPage.vue', 'utf8');
    assert.match(page, /localizePlanningBookKeyFigure\(edit.keyFigure, locale.value\)/);
    assert.match(page, /value="HIERARCHICAL"/);
    assert.match(page, /value="DETAIL_ONLY"/);
  }
});
