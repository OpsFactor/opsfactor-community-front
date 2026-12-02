import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createI18n } from 'vue-i18n';

test('constraint tracker presents causes in both languages with stable codes and selected ids', async () => {
  const roots = [
    process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front',
    process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front',
  ];
  let previous = '';
  for (const root of roots) {
    const directory = root + '/src/modules/supply-network/pages/';
    const source = readFileSync(directory + 'constraint-tracker-messages.ts', 'utf8');
    if (previous) assert.equal(source, previous);
    previous = source;
    const { constraintTrackerMessages } = await import(pathToFileURL(directory + 'constraint-tracker-messages.ts').href);
    assert.deepEqual(Object.keys(constraintTrackerMessages.en).sort(), Object.keys(constraintTrackerMessages['pt-BR']).sort());
    const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: constraintTrackerMessages });
    assert.equal(i18n.global.t('typeProduction'), 'Capacidade de produção');
    assert.equal(i18n.global.t('skuHelp', { sku: 'P1' }), 'Impactos atribuídos ao SKU P1.');
    i18n.global.locale.value = 'en';
    assert.equal(i18n.global.t('typeProduction'), 'Production capacity');
    const page = readFileSync(directory + 'ConstraintTrackerPage.vue', 'utf8');
    assert.ok(page.includes("PRODUCTION_CAPACITY: 'typeProduction'"));
    assert.ok(page.includes("constraint.constraintType === 'LEAD_TIME'"));
    assert.ok(page.includes('selectedConstraintId.value = row?.id'));
    assert.ok(page.includes('new Intl.NumberFormat(locale.value,'));
    assert.ok(page.includes('const constraintColumns = computed<OfxTableColumn[]>'));
  }
});
