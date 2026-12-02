import { createApp, defineComponent, h, ref } from 'vue';
import { createPinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import { i18n } from '../../src/app/i18n';
import LowLevelCodeInspectorPage from '../../src/modules/low-level-code/LowLevelCodeInspectorPage.vue';

const requests = ref<string[]>([]);
globalThis.fetch = async (request) => {
  const path = String(request);
  requests.value = [...requests.value, path];
  if (path.includes('/lowlevelcode/material')) return Response.json({
    nodeDTOSet: [{ tipo: 'Material', id: 'MAT-1', label: 'Customer name', level: 2 }, { tipo: 'Custom Type', id: 'X', label: 'Other', level: 1 }],
    edgeDTOSet: [{ from: 'MAT-1', to: 'X', label: 'flow' }],
  });
  if (path.includes('/supplynetwork/version')) return Response.json([{ id: 'V1', description: 'Rede' }]);
  if (path.includes('/material')) return Response.json([{ id: 'MAT-1', description: 'Produto' }]);
  return Response.json([]);
};
i18n.global.locale.value = 'pt-BR';
const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] });
await router.push('/');
await router.isReady();
const fixture = defineComponent({ setup: () => () => h('main', [
  h('button', { onClick: () => { i18n.global.locale.value = i18n.global.locale.value === 'pt-BR' ? 'en' : 'pt-BR'; } }, 'Change language'),
  h('pre', { 'data-testid': 'requests' }, JSON.stringify(requests.value)),
  h(LowLevelCodeInspectorPage),
]) });
createApp(fixture).use(createPinia()).use(router).use(i18n).mount('#app');
