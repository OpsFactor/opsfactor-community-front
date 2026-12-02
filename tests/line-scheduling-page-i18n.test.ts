import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { createI18n } from 'vue-i18n';

test('Line scheduling messages match and interpolate in both editions', async () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const dir = '/src/modules/production/pages/';
  const catalog = 'line-scheduling-page-messages.ts';
  assert.equal(readFileSync(legacy + dir + catalog, 'utf8'), readFileSync(enterprise + dir + catalog, 'utf8'));
  const { lineSchedulingPageMessages } = await import(pathToFileURL(enterprise + dir + catalog).href);
  assert.deepEqual(Object.keys(lineSchedulingPageMessages.en).sort(), Object.keys(lineSchedulingPageMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: lineSchedulingPageMessages });
  assert.equal(i18n.global.t('opened', { plan: 'Plano A', location: 'Fábrica B' }), 'Plano A aberto para Fábrica B.');
  assert.equal(i18n.global.t('materialCountMany', { count: 2 }), '2 linhas de materiais');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('removeProduction'), 'Remove planned production');
  for (const root of [legacy, enterprise]) {
    const page = readFileSync(root + dir + 'LineSchedulingPage.vue', 'utf8');
    assert.match(page, /pendingDeleteMode === 'line'/);
    assert.match(page, /collectTasksForLineDelete/);
  }
});

test('Gantt labels change without changing task types or clearing its data', async () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const dir = '/src/components/ofx/planning/';
  const catalog = 'line-scheduling-board-messages.ts';
  assert.equal(readFileSync(legacy + dir + catalog, 'utf8'), readFileSync(enterprise + dir + catalog, 'utf8'));
  const { lineSchedulingBoardMessages } = await import(pathToFileURL(enterprise + dir + catalog).href);
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: lineSchedulingBoardMessages });
  assert.equal(i18n.global.t('planned'), 'Produção planejada');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('planned'), 'Planned Production');
  for (const root of [legacy, enterprise]) {
    const page = readFileSync(root + dir + 'OfxLineSchedulingBoard.vue', 'utf8');
    assert.match(page, /task.type === 'Planned Production'/);
    const localeWatch = page.match(/watch\(locale, \(\) => \{([\s\S]*?)\}\);/)?.[1] ?? '';
    assert.match(localeWatch, /configureColumns\(gantt\)/);
    assert.doesNotMatch(localeWatch, /clearAll|parse\(/);
  }
});
