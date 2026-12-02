import { createApp, defineComponent, h, ref } from 'vue';
import { createPinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import { i18n } from '../../src/app/i18n';
import UserViewsCommunityPage from '../../src/modules/planning-books/UserViewsCommunityPage.vue';

const calls = ref<string[]>([]);
globalThis.fetch = async (request, options) => {
  calls.value = [...calls.value, String(request) + (options?.body ? ' ' + String(options.body) : '')];
  if (String(request).includes('/configuration/user/view/list')) return Response.json([{
    userId: 'admin', viewName: 'Mensal', viewType: 'Demand Planning Book', unitOfMeasure: 'KG',
    autoSubmitChanges: false, materialIdFilterList: [], locationIdFilterList: [],
    materialCharacteristicDetailList: [], locationCharacteristicDetailList: [],
  }]);
  if (String(request).endsWith('/configuration/user/view') && options?.method === 'POST') return Response.json('ok');
  if (String(request).includes('/configuredview/')) return Response.json([{ id: 'admin', firstName: 'Ana' }]);
  if (String(request).includes('/findids')) return Response.json(['KG']);
  return Response.json([]);
};
i18n.global.locale.value = 'pt-BR';
const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] });
await router.push('/');
await router.isReady();
const fixture = defineComponent({ setup: () => () => h('main', [
  h('button', { onClick: () => { i18n.global.locale.value = i18n.global.locale.value === 'pt-BR' ? 'en' : 'pt-BR'; } }, 'Change language'),
  h('pre', { 'data-testid': 'calls' }, JSON.stringify(calls.value)),
  h(UserViewsCommunityPage),
]) });
createApp(fixture).use(createPinia()).use(router).use(i18n).mount('#app');
