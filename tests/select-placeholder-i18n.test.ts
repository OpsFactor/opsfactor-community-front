import assert from 'node:assert/strict';
import test from 'node:test';
import { createSSRApp, h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { createServer } from 'vite';
import { createI18n } from 'vue-i18n';
import { commonMessages } from '../packages/front-core/src/i18n/common.ts';

test('shared select placeholder follows the interface language', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
  try {
    const { default: field } = await server.ssrLoadModule('/packages/front-shell/src/OfxSelectField.vue');
    const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: {
      en: { common: commonMessages.en }, 'pt-BR': { common: commonMessages['pt-BR'] },
    } });
    const render = () => renderToString(createSSRApp({ render: () => h(field, {
      label: 'Test', modelValue: '', options: [{ value: '', label: 'Choose' }, { value: 'a', label: 'A' }],
    }) }).use(i18n));
    assert.match(await render(), /Não selecionado/);
    i18n.global.locale.value = 'en';
    assert.match(await render(), /Not selected/);
  } finally {
    await server.close();
  }
});

test('edition availability describes the required edition in the active language', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom' });
  try {
    const { default: mark } = await server.ssrLoadModule('/packages/front-shell/src/OfxEditionAvailabilityMark.vue');
    const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: { en: {}, 'pt-BR': {} } });
    const render = (editionLabel: string) => renderToString(createSSRApp({ render: () => h(mark, { editionLabel }) }).use(i18n));
    assert.match(await render('Enterprise'), /Disponível no ENTERPRISE/);
    assert.match(await render('Pro \/ Enterprise'), /Disponível no PRO/);
    i18n.global.locale.value = 'en';
    assert.match(await render('Enterprise'), /Available in ENTERPRISE/);
    assert.match(await render('Pro \/ Enterprise'), /Available in PRO/);
  } finally {
    await server.close();
  }
});
