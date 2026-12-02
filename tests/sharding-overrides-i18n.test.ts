import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createI18n } from 'vue-i18n';

test('sharding overrides translate inherited values and retain canonical mode codes', async () => {
  const root = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const directory = root + '/src/modules/demand-planning/components/';
  const { shardingClusterOverridesMessages } = await import(pathToFileURL(directory + 'sharding-cluster-overrides-messages.ts').href);
  assert.deepEqual(Object.keys(shardingClusterOverridesMessages.en).sort(), Object.keys(shardingClusterOverridesMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: shardingClusterOverridesMessages });
  assert.equal(i18n.global.t('inherit', { value: 4 }), 'Herdar 4');
  assert.equal(i18n.global.t('maximumLeaves', { count: 5 }), 'Máximo de folhas para este par de agrupamentos: 5.');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('inherit', { value: 4 }), 'Inherit 4');
  const component = readFileSync(directory + 'ShardingClusterOverrides.vue', 'utf8');
  assert.ok(component.includes("value: 'ARVORE_REGRESSAO'"));
  assert.ok(component.includes("value: 'NONE'"));
  assert.ok(component.includes('payload.mode ||= null'));
  assert.ok(component.includes("const modeOptions = computed("));
});
