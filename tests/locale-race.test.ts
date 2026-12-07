import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import { build } from 'esbuild';

test('late preference responses cannot override a newer choice or logout', async () => {
  const root = resolve(import.meta.dirname, '..');
  const compiled = await build({
    entryPoints: [resolve(root, 'src/app/i18n.ts')], bundle: true, write: false,
    platform: 'node', format: 'esm', logLevel: 'silent',
    plugins: [{ name: 'locale-request-test', setup(builder) {
      builder.onResolve({ filter: /^vue-i18n$/ }, () => ({ path: 'i18n', namespace: 'locale-test' }));
      builder.onResolve({ filter: /^@\/services\/api\/request$/ }, () => ({ path: 'request', namespace: 'locale-test' }));
      builder.onResolve({ filter: /^@opsfactor\/front-core$/ }, () => ({ path: 'core', namespace: 'locale-test' }));
      builder.onLoad({ filter: /.*/, namespace: 'locale-test' }, ({ path }) => ({
        contents: path === 'i18n' ? 'export const createI18n = ({ locale }) => ({ global: { locale: { value: locale } } });' : path === 'request'
          ? 'export const requestJson = (...args) => globalThis.__localeRequest(...args);'
          : "const messages = { en: {}, 'pt-BR': {} }; export const navigationPt = {}, processStatusMessages = messages, planHistoryMessages = messages, dataOperationsMessages = messages, periodPickerMessages = messages, commonMessages = messages;",
      }));
    } }],
  });
  const oldDocument = globalThis.document;
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const pending: Array<{ resolve: (value: unknown) => void; options: RequestInit | undefined }> = [];
  try {
    globalThis.document = { documentElement: { lang: '' } } as Document;
    globalThis.__localeRequest = (_path: string, options?: RequestInit) => new Promise((resolve) => pending.push({ resolve, options }));
    const language = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
    const boot = language.bootstrapLocale();
    pending.shift()!.resolve({ defaultLocale: 'en' });
    await boot;
    assert.equal(language.i18n.global.locale.value, 'en');

    const beforeLogout = language.loadLocalePreference();
    language.resetLocalePreference();
    pending.shift()!.resolve({ locale: 'pt-BR', effectiveLocale: 'pt-BR' });
    await beforeLogout;
    assert.equal(language.i18n.global.locale.value, 'en');
    assert.equal(globalThis.document.documentElement.lang, 'en');

    const oldRead = language.loadLocalePreference();
    const newChoice = language.saveLocalePreference('pt-BR');
    const readRequest = pending.shift()!;
    const saveRequest = pending.shift()!;
    assert.deepEqual(JSON.parse(String(saveRequest.options?.body)), { locale: 'pt-BR' });
    saveRequest.resolve({ locale: 'pt-BR', effectiveLocale: 'pt-BR' });
    await newChoice;
    readRequest.resolve({ locale: 'en', effectiveLocale: 'en' });
    await oldRead;
    assert.equal(language.i18n.global.locale.value, 'pt-BR');

    const pendingSave = language.saveLocalePreference('pt-BR');
    language.resetLocalePreference();
    pending.shift()!.resolve({ locale: 'pt-BR', effectiveLocale: 'pt-BR' });
    await pendingSave;
    assert.equal(language.i18n.global.locale.value, 'en');

    // A new global default applies to users without a personal override.
    const refreshDefault = language.refreshLocaleAfterGlobalChange();
    pending.shift()!.resolve({ defaultLocale: 'pt-BR' });
    pending.shift()!.resolve({ locale: null, effectiveLocale: 'pt-BR' });
    await refreshDefault;
    assert.equal(language.i18n.global.locale.value, 'pt-BR');

    // An explicit preference takes precedence over the updated default.
    const refreshWithOverride = language.refreshLocaleAfterGlobalChange();
    pending.shift()!.resolve({ defaultLocale: 'pt-BR' });
    pending.shift()!.resolve({ locale: 'en', effectiveLocale: 'en' });
    await refreshWithOverride;
    assert.equal(language.i18n.global.locale.value, 'en');
    language.resetLocalePreference();
    assert.equal(language.i18n.global.locale.value, 'pt-BR');

    // A personal choice made during refresh wins, but logout uses the new default.
    const concurrentRefresh = language.refreshLocaleAfterGlobalChange();
    const settingsRequest = pending.shift()!;
    const preferenceRequest = pending.shift()!;
    const concurrentChoice = language.saveLocalePreference('en');
    pending.shift()!.resolve({ locale: 'en', effectiveLocale: 'en' });
    await concurrentChoice;
    settingsRequest.resolve({ defaultLocale: 'pt-BR' });
    preferenceRequest.resolve({ locale: null, effectiveLocale: 'pt-BR' });
    await concurrentRefresh;
    assert.equal(language.i18n.global.locale.value, 'en');
    language.resetLocalePreference();
    assert.equal(language.i18n.global.locale.value, 'pt-BR');

    // Logout during refresh must never restore the previous user's preference.
    const refreshAtLogout = language.refreshLocaleAfterGlobalChange();
    language.resetLocalePreference();
    pending.shift()!.resolve({ defaultLocale: 'en' });
    pending.shift()!.resolve({ locale: 'pt-BR', effectiveLocale: 'pt-BR' });
    await refreshAtLogout;
    assert.equal(language.i18n.global.locale.value, 'en');

    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { navigator: { languages: ['fr-FR', 'pt-PT', 'en-US'] } },
    });
    language.resetLocalePreference();
    assert.equal(globalThis.document.documentElement.lang, 'pt-BR');
    const signedIn = language.loadLocalePreference();
    pending.shift()!.resolve({ locale: 'en', effectiveLocale: 'en' });
    await signedIn;
    assert.equal(globalThis.document.documentElement.lang, 'en');
    language.resetLocalePreference();
    assert.equal(globalThis.document.documentElement.lang, 'pt-BR');
  } finally {
    if (oldWindow) Object.defineProperty(globalThis, 'window', oldWindow);
    else Reflect.deleteProperty(globalThis, 'window');
    globalThis.document = oldDocument;
    delete globalThis.__localeRequest;
  }
});
