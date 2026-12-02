import { createApp, defineComponent, h } from 'vue';
import { i18n } from '../../src/app/i18n';
import InterfaceLanguageSelector from '../../src/components/InterfaceLanguageSelector.vue';

let resolvePreference: ((response: Response) => void) | undefined;
globalThis.fetch = async (_request, options) => {
  if (options?.method === 'PUT') return Response.json({ locale: 'en', effectiveLocale: 'en' });
  return new Promise<Response>((resolve) => { resolvePreference = resolve; });
};
i18n.global.locale.value = 'pt-BR';
const fixture = defineComponent({ setup: () => () => h('main', [
  h('button', { onClick: () => resolvePreference?.(Response.json({ locale: null, effectiveLocale: 'pt-BR' })) }, 'Finish loading'),
  h(InterfaceLanguageSelector),
]) });
createApp(fixture).use(i18n).mount('#app');
