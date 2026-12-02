import { createApp, defineComponent, h, ref } from 'vue';
import { createPinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import { i18n } from '../../src/app/i18n';
import NetworkDiagnosticsPage from '../../src/modules/network-diagnostics/NetworkDiagnosticsPage.vue';

const requests = ref<string[]>([]);
globalThis.fetch = async (request) => {
  const path = String(request);
  requests.value = [...requests.value, path];
  if (path.includes('/circularnetwork/') && new URLSearchParams(window.location.search).has('gateway')) {
    return new Response('<html><body>Bad gateway</body></html>', { status: 502, headers: { 'content-type': 'text/html' } });
  }
  if (path.includes('/circularnetwork/') && new URLSearchParams(window.location.search).has('empty')) {
    return new Response('', { status: 503 });
  }
  if (path.includes('/circularnetwork/')) return Response.json([
    { masterData: 'Transportation Line', masterDataId: 'A-B', lowLevelCode: 2, circularNetworkId: 1, materialId: 'MAT-1' },
    { masterData: 'Custom Type', masterDataId: 'CUSTOM', lowLevelCode: 2, circularNetworkId: 1, materialId: 'MAT-1' },
  ]);
  return Response.json([{ id: 'V1', description: 'Rede teste' }]);
};
i18n.global.locale.value = 'pt-BR';
document.documentElement.lang = 'pt-BR';
const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] });
await router.push('/');
await router.isReady();
const fixture = defineComponent({ setup: () => () => h('main', [
  h('button', { onClick: () => {
    i18n.global.locale.value = i18n.global.locale.value === 'pt-BR' ? 'en' : 'pt-BR';
    document.documentElement.lang = i18n.global.locale.value;
  } }, 'Change language'),
  h('pre', { 'data-testid': 'requests' }, JSON.stringify(requests.value)),
  h(NetworkDiagnosticsPage),
]) });
createApp(fixture).use(createPinia()).use(router).use(i18n).mount('#app');
