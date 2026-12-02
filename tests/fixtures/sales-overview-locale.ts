import { createApp, defineComponent, h, ref } from 'vue';
import { createPinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import { i18n } from '../../src/app/i18n';
import SalesDemandOverviewPage from '../../src/modules/demand-planning/pages/SalesDemandOverviewPage.vue';

const captured = ref('');
globalThis.fetch = async (request, options) => {
  const path = String(request);
  if (path.includes('/unitofmeasure/findids')) return Response.json(['KG']);
  if (path.endsWith('/planning/demand/versions')) return Response.json([{ id: 1, descricao: 'Plano teste', bucketSize: 'Monthly' }]);
  if (path.includes('/planning/demand/1/periods')) return Response.json([]);
  if (path.endsWith('/planning/demand/overview')) {
    captured.value = String(options?.body ?? '');
    return Response.json({ periods: ['2026-01-01T00:00:00'], data: [{ materialId: 'SKU', locationId: 'LOC', referenceDate: '2026-01-01T00:00:00', historicalSales: 4, unconstrainedPlan: 6, valuesByMaterialCharacteristicId: { Cor: 'Azul' } }] });
  }
  return Response.json([]);
};
const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] });
await router.push('/');
await router.isReady();
i18n.global.locale.value = 'pt-BR';
const fixture = defineComponent({ setup: () => () => h('main', [
  h('button', { onClick: () => { i18n.global.locale.value = i18n.global.locale.value === 'pt-BR' ? 'en' : 'pt-BR'; } }, 'Change language'),
  h('pre', { 'data-testid': 'captured' }, captured.value), h(SalesDemandOverviewPage),
]) });
createApp(fixture).use(createPinia()).use(router).use(i18n).mount('#app');
