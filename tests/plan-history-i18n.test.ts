import assert from 'node:assert/strict';
import test from 'node:test';
import { createI18n } from 'vue-i18n';
import { planHistoryMessages } from '../packages/front-core/src/i18n/plan-history.ts';

test('plan history headers, counts and warnings change with the selected language', () => {
  const i18n = createI18n({
    legacy: false,
    locale: 'pt-BR',
    messages: { en: { planHistory: planHistoryMessages.en }, 'pt-BR': { planHistory: planHistoryMessages['pt-BR'] } },
  });
  assert.equal(i18n.global.t('planHistory.columns.supplyPlanId'), 'Código do plano de suprimento');
  assert.equal(i18n.global.t('planHistory.demand.count', 2), '2 planos de demanda');
  assert.match(i18n.global.t('planHistory.supply.warning'), /definitiva/);
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('planHistory.columns.supplyPlanId'), 'Supply Plan Id');
  assert.equal(i18n.global.t('planHistory.demand.count', 1), '1 demand plan');
  assert.match(i18n.global.t('planHistory.supply.warning'), /definitive/);
});

test('both languages provide the same plan-history message keys', () => {
  function keys(value: Record<string, unknown>, prefix = ''): string[] {
    return Object.entries(value).flatMap(([key, child]) => {
      const path = prefix ? `${prefix}.${key}` : key;
      return child && typeof child === 'object' ? keys(child as Record<string, unknown>, path) : [path];
    }).sort();
  }
  assert.deepEqual(keys(planHistoryMessages.en), keys(planHistoryMessages['pt-BR']));
});
