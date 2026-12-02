import { createApp, defineComponent, h, ref } from 'vue';
import { createI18n } from 'vue-i18n';
import { commonMessages } from '../../packages/front-core/src/i18n/common';
import OfxAgGridTableAdapter from '../../packages/front-shell/src/OfxAgGridTableAdapter.vue';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-quartz.css';

const i18n = createI18n({ legacy: false, locale: 'en', messages: {
  en: { common: commonMessages.en }, 'pt-BR': { common: commonMessages['pt-BR'] },
} });
const app = defineComponent({
  setup() {
    const selected = ref<string[]>([]);
    const rows = [
      { id: 'a', name: 'Alpha', quantity: 12.5 },
      { id: 'b', name: 'Beta', quantity: 24.5 },
      { id: 'c', name: 'Gamma', quantity: 36.5 },
    ];
    const columns = [
      { field: 'name', header: 'Name', agGridColDef: { editable: true } },
      { field: 'quantity', header: 'Quantity', dataType: 'number-1' as const },
    ];
    const toggleLanguage = () => {
      i18n.global.locale.value = i18n.global.locale.value === 'en' ? 'pt-BR' : 'en';
    };
    return () => h('main', { style: 'padding: 24px; max-width: 900px;' }, [
      h('h1', 'Grid locale fixture'),
      h('button', { id: 'toggle-language', onMousedown: (event: MouseEvent) => event.preventDefault(), onClick: toggleLanguage }, 'Toggle language'),
      h('p', { id: 'selected' }, `Selected: ${selected.value.join(',')}`),
      h(OfxAgGridTableAdapter, {
        rows, columns, rowKey: 'id', selectionMode: 'multiple', selectionCheckboxes: true,
        autoSizeColumns: true, pagination: true, pageSize: 2, autoPageSize: false, height: 300,
        onSelectionChange: (items: Array<{ id: string }>) => { selected.value = items.map((item) => item.id); },
      }),
    ]);
  },
});
createApp(app).use(i18n).mount('#app');
