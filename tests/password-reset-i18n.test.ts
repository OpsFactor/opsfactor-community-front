import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createI18n } from 'vue-i18n';

test('Legacy and Enterprise password reset messages remain aligned', async () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const path = '/src/modules/auth/pages/password-reset-messages.ts';
  const legacySource = readFileSync(legacy + path, 'utf8');
  assert.equal(legacySource, readFileSync(enterprise + path, 'utf8'));
  // Import the actual catalog so the test also exercises vue-i18n message compilation.
  const { passwordResetMessages } = await import(pathToFileURL(enterprise + path).href);
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: passwordResetMessages });
  assert.equal(i18n.global.t('invalid'), 'Este link é inválido ou expirou');
  assert.equal(i18n.global.t('mismatch'), 'As senhas não coincidem.');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('submit'), 'Set new password');
  for (const root of [legacy, enterprise]) {
    const page = readFileSync(root + '/src/modules/auth/pages/PasswordResetPage.vue', 'utf8');
    assert.match(page, /error instanceof Error \? error.message/);
    assert.match(page, /:aria-label="t\('validatingAria'\)"/);
    assert.match(page, /passwordMeetsPolicy/);
  }
});

test('Legacy and Enterprise sign-in pages share localized SSO messages', async () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const path = '/src/modules/auth/pages/login-page-messages.ts';
  assert.equal(readFileSync(legacy + path, 'utf8'), readFileSync(enterprise + path, 'utf8'));
  const { loginPageMessages } = await import(pathToFileURL(enterprise + path).href);
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: loginPageMessages });
  assert.equal(i18n.global.t('ssoFailed'), 'Falha no acesso por SSO');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('ssoFailed'), 'SSO login failed');
  for (const root of [legacy, enterprise]) {
    const page = readFileSync(root + '/src/modules/auth/pages/LoginPage.vue', 'utf8');
    assert.match(page, /t\('ssoError'\)/);
    assert.match(page, /loginWithPassword/);
  }
});
