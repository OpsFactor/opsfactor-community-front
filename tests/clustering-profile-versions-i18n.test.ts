import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createI18n } from 'vue-i18n';

test('clustering profile versions translate status and retain mutation codes', async () => {
  const root = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const directory = root + '/src/modules/demand-planning/components/';
  const { clusteringProfilesMessages } = await import(pathToFileURL(directory + 'clustering-profiles-messages.ts').href);
  assert.deepEqual(Object.keys(clusteringProfilesMessages.en).sort(), Object.keys(clusteringProfilesMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: clusteringProfilesMessages });
  assert.equal(i18n.global.t('counts', { materials: 2, locations: 3 }), '2 agrupamentos de materiais · 3 agrupamentos de localidades.');
  assert.equal(i18n.global.t('readOnlyHelp'), 'Somente leitura: clone antes de editar.');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('readOnlyHelp'), 'Read only: clone before editing.');
  const component = readFileSync(directory + 'ClusteringProfilesManager.vue', 'utf8');
  for (const action of ['CREATE_SINGLE', 'CREATE_EMPTY', 'CLONE', 'UPDATE', 'DELETE']) assert.ok(component.includes("apply('" + action + "')"));
  assert.ok(component.includes('selected.value.readOnly'));
});
