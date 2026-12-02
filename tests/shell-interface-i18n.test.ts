import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createI18n } from 'vue-i18n';
import { shellInterfaceMessages } from '../packages/front-shell/src/shell-interface-messages.ts';

test('shell and file picker messages follow the current language', () => {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: shellInterfaceMessages, warnHtmlMessage: false });
  assert.match(i18n.global.t('dropFiles'), /browse/);
  i18n.global.locale.value = 'pt-BR';
  assert.match(i18n.global.t('dropFiles'), /selecione/);
  assert.equal(i18n.global.t('invalidType'), 'Tipo de arquivo não permitido');
  assert.equal(i18n.global.t('quickActions'), 'Ações rápidas');
  assert.equal(i18n.global.t('openingApi'), 'Abrindo documentação da API');
});

test('shell interface messages remain identical in the Legacy frontend', () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  assert.equal(
    readFileSync(new URL('../packages/front-shell/src/shell-interface-messages.ts', import.meta.url), 'utf8'),
    readFileSync(legacy + '/src/app/messages/shell-interface-messages.ts', 'utf8'),
  );
});
