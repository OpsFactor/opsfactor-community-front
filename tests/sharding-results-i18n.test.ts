import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createI18n } from 'vue-i18n';

test('sharding diagnostics localize chart and audit labels without changing reason codes', async () => {
  const root = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const directory = root + '/src/modules/demand-planning/components/';
  const { shardingResultsMessages } = await import(pathToFileURL(directory + 'sharding-results-messages.ts').href);
  const { shardingStatusLabel } = await import(pathToFileURL(root + '/src/modules/demand-planning/services/sharding-status.ts').href);
  assert.deepEqual(Object.keys(shardingResultsMessages.en).sort(), Object.keys(shardingResultsMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: shardingResultsMessages });
  assert.equal(i18n.global.t('expansion'), 'Expansão');
  assert.equal(shardingStatusLabel('EM_GERACAO', i18n.global.t), 'Em geração');
  assert.equal(shardingStatusLabel('CONCLUIDO', i18n.global.t), 'Concluído');
  assert.equal(shardingStatusLabel('FALHOU', i18n.global.t), 'Falhou');
  assert.equal(shardingStatusLabel('FUTURE_STATUS', i18n.global.t), 'FUTURE_STATUS');
  assert.equal(i18n.global.t('stageSummary', { selected: 2, total: 4 }), 'Fronteira selecionada: 2 divisões confirmadas de 4 confirmadas durante a expansão.');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('expansion'), 'Expansion');
  assert.equal(shardingStatusLabel('CONCLUIDO', i18n.global.t), 'Completed');
  const panel = readFileSync(directory + 'ShardingResultsInspector.vue', 'utf8');
  assert.ok(panel.includes('LOOK_AHEAD_EVALUATION_LIMIT:'));
  assert.ok(panel.includes("value: 'full'"));
  assert.ok(panel.includes("value: 'selected'"));
  assert.ok(panel.includes("name: t('expansion')"));
  assert.ok(panel.includes("t('frontierCapped')"));
});
