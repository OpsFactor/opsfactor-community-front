import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createI18n } from 'vue-i18n';
import { clusterConfigurationMessages } from '../src/modules/demand-planning/cluster-configuration-messages.ts';

test('cluster configuration messages align across editions and preserve enum values', () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const source = readFileSync(new URL('../src/modules/demand-planning/cluster-configuration-messages.ts', import.meta.url), 'utf8');
  assert.deepEqual(Object.keys(clusterConfigurationMessages.en).sort(), Object.keys(clusterConfigurationMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: clusterConfigurationMessages });
  assert.equal(i18n.global.t('legacyPercentile'), 'Percentil');
  assert.equal(i18n.global.t('legacySelectBudget'), 'Selecione uma versão de orçamento');
  assert.equal(i18n.global.t('legacyCatalogMissing', { items: 'perfis de execução' }), 'O servidor não retornou: perfis de execução.');
  assert.equal(i18n.global.t('legacyPreviewRowsOne', { count: 1 }), '1 linha de material e localidade disponível para análise.');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('legacyPercentile'), 'Percentile');
  for (const root of [legacy, enterprise]) {
    const dir = root + '/src/modules/demand-planning/pages/';
    assert.equal(readFileSync(dir + 'cluster-configuration-messages.ts', 'utf8'), source);
    const page = readFileSync(dir + 'ClusterLevelConfigurationPage.vue', 'utf8');
    assert.match(page, /value: 'Percentile'/);
    assert.match(page, /label: translateClusterLabel\(option.label\)/);
  }
});
