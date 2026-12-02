import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { createI18n } from 'vue-i18n';

test('Planning Agent interface messages match across Legacy and Enterprise', async () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const suffix = '/src/modules/planning-agent/pages/';
  const catalog = 'planning-agent-messages.ts';
  assert.equal(readFileSync(legacy + suffix + catalog, 'utf8'), readFileSync(enterprise + suffix + catalog, 'utf8'));
  const { planningAgentMessages } = await import(pathToFileURL(enterprise + suffix + catalog).href);
  assert.deepEqual(Object.keys(planningAgentMessages.en).sort(), Object.keys(planningAgentMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: planningAgentMessages });
  assert.equal(i18n.global.t('fileAvailable', { name: 'report.xlsx' }), 'report.xlsx está disponível nesta sessão.');
  assert.equal(i18n.global.t('activeStatus'), 'Ativa');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('fileAvailable', { name: 'report.xlsx' }), 'report.xlsx is available in this session.');
  for (const root of [legacy, enterprise]) {
    const page = readFileSync(root + suffix + 'PlanningAgentChatPage.vue', 'utf8');
    assert.match(page, /message\.content/);
    assert.match(page, /new Intl\.DateTimeFormat\(locale\.value/);
    assert.match(page, /: session\.status/);
    assert.match(page, /: artifact\.source/);
  }
});
