import { createApp, defineComponent, h, ref } from 'vue';
import { createI18n } from 'vue-i18n';
import TextField from '../../packages/front-shell/src/OfxTextField.vue';
const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: { en: {}, 'pt-BR': {} } });
const app = defineComponent({
  setup() {
    const value = ref<string | number>('0.125');
    return () => h('main', [
      h('button', { onClick: () => { i18n.global.locale.value = i18n.global.locale.value === 'pt-BR' ? 'en' : 'pt-BR'; } }, 'Change language'),
      h('p', `Stored: ${value.value}`),
      h(TextField, { label: 'Percent', format: 'fraction-percent', modelValue: value.value,
        'onUpdate:modelValue': (next: string) => { value.value = next; } }),
    ]);
  },
});
createApp(app).use(i18n).mount('#app');
