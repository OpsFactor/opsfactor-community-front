import { createApp, defineComponent, h, ref } from 'vue';
import { createPinia } from 'pinia';
import { createI18n } from 'vue-i18n';
import { commonMessages } from '@opsfactor/front-core';
import ClusterScopeInspectorPage from '../../src/modules/cluster-scope/ClusterScopeInspectorPage.vue';

const captured = ref('');
globalThis.fetch = async (request, options) => {
  const path = String(request);
  if (path.endsWith('/save')) {
    captured.value = String(options?.body ?? '');
    return new Response('', { status: 200 });
  }
  return Response.json([]);
};

const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: {
  en: { common: commonMessages.en }, 'pt-BR': { common: commonMessages['pt-BR'] },
} });
const fixture = defineComponent({
  setup() {
    return () => h('main', [
      h('button', { onClick: () => { i18n.global.locale.value = i18n.global.locale.value === 'pt-BR' ? 'en' : 'pt-BR'; } }, 'Change language'),
      h('pre', { 'data-testid': 'captured' }, captured.value),
      h(ClusterScopeInspectorPage),
    ]);
  },
});
createApp(fixture).use(createPinia()).use(i18n).mount('#app');
