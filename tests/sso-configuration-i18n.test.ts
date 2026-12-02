import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { createI18n } from 'vue-i18n';

test('SSO diagnostic labels and known server messages match across editions', async () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const dir = '/src/modules/admin/pages/';
  const name = 'sso-configuration-messages.ts';
  assert.equal(readFileSync(legacy + dir + name, 'utf8'), readFileSync(enterprise + dir + name, 'utf8'));
  const { ssoConfigurationMessages } = await import(pathToFileURL(enterprise + dir + name).href);
  assert.deepEqual(Object.keys(ssoConfigurationMessages.en).sort(), Object.keys(ssoConfigurationMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: ssoConfigurationMessages });
  assert.equal(i18n.global.t('metadataUnreachable'), 'O endpoint de metadados está inacessível.');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('metadataUnreachable'), 'Metadata endpoint is not reachable.');
  for (const root of [legacy, enterprise]) {
    const source = readFileSync(root + dir + 'SsoConfigurationPage.vue', 'utf8');
    assert.match(source, /return key \? t\(key\) : value/);
    assert.match(source, /provider.status === 'HEALTHY'/);
    assert.match(source, /provider.configurationProperties/);
  }
});
