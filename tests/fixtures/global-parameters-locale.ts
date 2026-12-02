import { createApp, defineComponent, h, ref } from 'vue';
import { createPinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import { i18n } from '../../src/app/i18n';
import GlobalParametersCommunityPage from '../../src/modules/configuration/GlobalParametersCommunityPage.vue';

const captured = ref('');
let storedLocale: string | null = 'pt-BR';
const personalLocale = new URLSearchParams(window.location.search).get('preference');
const parameters = { id: 1, defaultLocale: 'pt-BR', timeZone: 'America/Sao_Paulo', tipoDocumentoVenda: 'SELLOUT', horizonteForecastDias: 365, diasHistoricosForecastEstatistico: 365 };
globalThis.fetch = async (request, options) => {
  const path = String(request);
  if (path.includes('/findids')) return Response.json(['KG']);
  if (path.includes('/interface-settings')) {
    if (new URLSearchParams(window.location.search).has('failRefresh')) return new Response('', { status: 503 });
    return Response.json({ defaultLocale: storedLocale || 'pt-BR' });
  }
  if (path.includes('/user/interface/locale')) return Response.json({ locale: personalLocale, effectiveLocale: personalLocale || storedLocale || 'pt-BR' });
  if (options?.method === 'POST') {
    captured.value = String(options.body);
    const saved = JSON.parse(captured.value);
    storedLocale = saved.defaultLocale;
    return Response.json(saved);
  }
  return Response.json(parameters);
};
const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] });
await router.push('/'); await router.isReady(); i18n.global.locale.value = 'pt-BR';
const fixture = defineComponent({ setup: () => () => h('main', [
  h('pre', { 'data-testid': 'captured' }, captured.value), h(GlobalParametersCommunityPage),
]) });
createApp(fixture).use(createPinia()).use(router).use(i18n).mount('#app');
