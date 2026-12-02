import { createApp, defineComponent, h, ref } from 'vue';
import { createPinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import { i18n } from '../../src/app/i18n';
import CommunityUserAdministrationPage from '../../src/modules/user-administration/CommunityUserAdministrationPage.vue';
import { useNotificationsStore } from '../../src/stores/app/notifications.store';

const captured = ref('');
globalThis.fetch = async (request, options) => {
  const path = String(request);
  if (new URLSearchParams(window.location.search).has('gateway')) {
    return new Response('<html><body>Bad gateway</body></html>', { status: 502, headers: { 'content-type': 'text/html' } });
  }
  if (new URLSearchParams(window.location.search).has('functional')) {
    return Response.json({ message: 'Regra específica do servidor' }, { status: 400 });
  }
  if (path.includes('/rolelist')) return Response.json(['ROLE_ADMIN']);
  if (options?.method === 'POST') {
    captured.value = String(options.body);
    return Response.json('ok');
  }
  return Response.json([{ id: 'admin', firstName: 'Ana', lastName: '', email: '', active: false, userRoles: ['ROLE_ADMIN'] }]);
};
const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] });
await router.push('/');
await router.isReady();
i18n.global.locale.value = 'pt-BR';
document.documentElement.lang = 'pt-BR';
const fixture = defineComponent({
  setup() {
    const notifications = useNotificationsStore();
    return () => h('main', [
      h('button', { id: 'change-locale', onClick: () => {
        i18n.global.locale.value = i18n.global.locale.value === 'en' ? 'pt-BR' : 'en';
        document.documentElement.lang = i18n.global.locale.value;
      } }, 'change'),
      h('pre', { 'data-testid': 'captured' }, captured.value),
      h('pre', { 'data-testid': 'notifications' }, JSON.stringify(notifications.$state)),
      h(CommunityUserAdministrationPage),
    ]);
  },
});
createApp(fixture).use(createPinia()).use(router).use(i18n).mount('#app');
