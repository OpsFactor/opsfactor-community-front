import { createApp, defineComponent, h, ref } from 'vue';
import { createPinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import { i18n } from '../../src/app/i18n';
import MaterialFlowsPage from '../../src/modules/material-flows/MaterialFlowsPage.vue';

const requests = ref<string[]>([]);
globalThis.fetch = async (request) => {
  const path = String(request);
  requests.value = [...requests.value, path];
  if (path.includes('/materialflows/')) return Response.json({
    locationAndColorList: [{ location: 'A', color: '#000000' }, { location: 'B', color: '#ffffff' }],
    flowData: [[0, 1234.5], [9.25, 0]],
  });
  return Response.json([{ supplyPlanId: 42, description: 'Plano teste' }]);
};
i18n.global.locale.value = 'pt-BR';
const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] });
await router.push('/');
await router.isReady();
const fixture = defineComponent({ setup: () => () => h('main', [
  h('button', { onClick: () => { i18n.global.locale.value = i18n.global.locale.value === 'pt-BR' ? 'en' : 'pt-BR'; } }, 'Change language'),
  h('pre', { 'data-testid': 'requests' }, JSON.stringify(requests.value)),
  h(MaterialFlowsPage),
]) });
createApp(fixture).use(createPinia()).use(router).use(i18n).mount('#app');
