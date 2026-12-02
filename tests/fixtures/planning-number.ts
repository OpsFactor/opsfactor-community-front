import { createApp, defineComponent, h, ref } from 'vue';
import { createI18n } from 'vue-i18n';
import { commonMessages } from '../../packages/front-core/src/i18n/common';
import LegacyPlanningBookGrid from '../../packages/front-planning-book/src/components/LegacyPlanningBookGrid.vue';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-quartz.css';

const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: {
  en: { common: commonMessages.en }, 'pt-BR': { common: commonMessages['pt-BR'] },
} });
const book = {
  viewName: 'Number test', viewType: 'Demand', bucketSize: 'MENSAL', uom: 'UN',
  keyFigures: ['Demand'], periodList: ['2026-01-01T00:00'],
  columnDefs: [
    { field: 'materialId', name: 'Material', dimension: 'material' },
    { field: 'keyFigure', name: 'Indicator' },
    { field: '2026-01-01', name: 'Jan', dataColumn: true, enableCellEdit: true },
  ],
  groups: [{ materialDescriptionCols: { materialId: 'SKU-1' }, keyFigures: [
    { keyFigure: 'Demand', values: { '2026-01-01T00:00': 10 }, editMode: 'cellEdit' },
  ] }],
};
const app = defineComponent({
  setup() {
    const emitted = ref('none');
    return () => h('main', { style: 'padding: 24px;' }, [
      h('h1', 'Planning number fixture'),
      h('button', { onClick: () => { i18n.global.locale.value = i18n.global.locale.value === 'pt-BR' ? 'en' : 'pt-BR'; } }, 'Change language'),
      h('p', { id: 'emitted' }, `Emitted: ${emitted.value}`),
      h(LegacyPlanningBookGrid, {
        planningBook: book, mode: 'generic', height: 350,
        onEdit: (payload: { newValue: number }) => { emitted.value = String(payload.newValue); },
      }),
    ]);
  },
});
createApp(app).use(i18n).mount('#app');
