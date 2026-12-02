import assert from 'node:assert/strict';
import test from 'node:test';
import { createI18n } from 'vue-i18n';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localizeProcessHierarchyText, localizeProcessOptions, processHierarchyPortuguese } from '../src/modules/processes/pages/process-hierarchy-messages.ts';
import { processExecutionFormMessages } from '../src/modules/processes/pages/process-execution-form-messages.ts';

test('execution forms and destructive warnings follow the selected locale', () => {
  assert.deepEqual(Object.keys(processExecutionFormMessages.en).sort(), Object.keys(processExecutionFormMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: processExecutionFormMessages });
  assert.equal(i18n.global.t('demandPlan'), 'Plano de demanda');
  assert.match(i18n.global.t('deleteAllWarning'), /todos os tipos de localidade/);
  assert.equal(i18n.global.t('submitted', { job: 'Plano' }), 'Plano enviado');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('demandPlan'), 'Demand plan');
});


test('each edition translates every process selector title and description', () => {
  const roots = [
    process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front',
    fileURLToPath(new URL('../', import.meta.url)),
    process.env.OPSFACTOR_ENTERPRISE_FRONT ?? fileURLToPath(new URL('../../opsfactor-enterprise-front/', import.meta.url)),
  ];
  for (const root of roots) {
    const source = readFileSync(resolve(root, 'src/modules/processes/pages/ProcessExecutionPage.vue'), 'utf8');
    const start = source.indexOf('const referenceProcessHierarchy:') >= 0
      ? source.indexOf('const referenceProcessHierarchy:') : source.indexOf('const processHierarchy:');
    const end = source.indexOf('function createReferenceFieldsState()', start);
    assert.ok(start >= 0 && end > start);
    for (const match of source.slice(start, end).matchAll(/(?:title|description): '([^']+)'/g)) {
      assert.ok(Object.hasOwn(processHierarchyPortuguese, match[1]), `Missing translation: ${match[1]}`);
    }
    for (const match of source.slice(start, end).matchAll(/\? '([^']+)'/g)) {
      assert.ok(Object.hasOwn(processHierarchyPortuguese, match[1]), `Missing edition-specific translation: ${match[1]}`);
    }
  }
  assert.equal(localizeProcessHierarchyText('Execute Demand Plan', 'pt-BR'), 'Executar plano de demanda');
  assert.equal(localizeProcessHierarchyText('Execute Demand Plan', 'en'), 'Execute Demand Plan');
});


test('option labels change language without changing enum values', () => {
  const options = [{ value: 'Daily', label: 'Daily' }, { value: 'End Client', label: 'End Client' }];
  assert.deepEqual(localizeProcessOptions(options, 'pt-BR'), [
    { value: 'Daily', label: 'Diário' }, { value: 'End Client', label: 'Cliente final' },
  ]);
  assert.deepEqual(localizeProcessOptions(options, 'en'), options);
});


test('static process options have translations in each edition', () => {
  const roots = [
    process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front',
    fileURLToPath(new URL('../', import.meta.url)),
    process.env.OPSFACTOR_ENTERPRISE_FRONT ?? fileURLToPath(new URL('../../opsfactor-enterprise-front/', import.meta.url)),
  ];
  for (const root of roots) {
    const source = readFileSync(resolve(root, 'src/modules/processes/pages/ProcessExecutionPage.vue'), 'utf8');
    for (const group of source.matchAll(/const \w+Options\s*(?::[^=\n]+)?\s*=\s*\[([\s\S]*?)\];/g)) {
      for (const match of group[1].matchAll(/label:\s*'([^']+)'/g)) {
        assert.ok(Object.hasOwn(processHierarchyPortuguese, match[1]), `Missing option translation: ${match[1]}`);
      }
    }
  }
});


test('process validation messages translate field names and retain backend errors', () => {
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: processExecutionFormMessages });
  assert.equal(i18n.global.t('requiredField', { label: localizeProcessHierarchyText('Reference demand plan', 'pt-BR') }), 'Campo obrigatório: plano de demanda de referência.');
  assert.equal(i18n.global.t('positiveInteger', { label: localizeProcessHierarchyText('Number of periods', 'pt-BR') }), 'Valor inteiro positivo obrigatório: número de períodos.');
  assert.equal(i18n.global.t('selectInputFile'), 'Selecione um arquivo antes de enviar.');
  const source = readFileSync(new URL('../src/modules/processes/pages/ProcessExecutionPage.vue', import.meta.url), 'utf8');
  assert.match(source, /error instanceof Error && error\.message \? error\.message : t\('processError'\)/);
});


test('validation field labels are available in Portuguese across the editions', () => {
  const roots = [
    process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front',
    fileURLToPath(new URL('../', import.meta.url)),
    process.env.OPSFACTOR_ENTERPRISE_FRONT ?? fileURLToPath(new URL('../../opsfactor-enterprise-front/', import.meta.url)),
  ];
  for (const root of roots) {
    const source = readFileSync(resolve(root, 'src/modules/processes/pages/ProcessExecutionPage.vue'), 'utf8');
    for (const match of source.matchAll(/ensure(?:Text|PositiveInteger)\([^\n]+?, '([^']+)'\)/g)) {
      assert.ok(Object.hasOwn(processHierarchyPortuguese, match[1]), `Missing validation label: ${match[1]}`);
    }
  }
});
