import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { createI18n } from 'vue-i18n';

test('forecast workflow translations match and leave strategy codes intact', async () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const dir = '/src/modules/demand-planning/pages/';
  const file = 'forecast-workflow-labels.ts';
  assert.equal(readFileSync(legacy + dir + file, 'utf8'), readFileSync(enterprise + dir + file, 'utf8'));
  const { forecastWorkflowLabels } = await import(pathToFileURL(enterprise + dir + file).href);
  assert.deepEqual(Object.keys(forecastWorkflowLabels.en).sort(), Object.keys(forecastWorkflowLabels['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: forecastWorkflowLabels });
  assert.equal(i18n.global.t('summaryStep', { number: 2 }), 'Etapa 2');
  assert.equal(i18n.global.t('splitByMaterial', { name: 'Família' }), 'Divisão por material: Família');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('summaryStep', { number: 2 }), 'Step 2');
  for (const root of [legacy, enterprise]) {
    const page = readFileSync(root + dir + 'ForecastWorkflowsPage.vue', 'utf8');
    assert.match(page, /value: 'TOP_DOWN_HISTORICO'/);
    assert.match(page, /value: 'BOTTOM_UP'/);
  }
});

test('workflow validation preserves English contract and translates when requested', async () => {
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const dir = '/src/modules/demand-planning/';
  const { forecastWorkflowLabels } = await import(pathToFileURL(enterprise + dir + 'pages/forecast-workflow-labels.ts').href);
  const model = await import(pathToFileURL(enterprise + dir + 'services/forecast-workflow-model.ts').href);
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: forecastWorkflowLabels });
  const translate = (key: string, values: Record<string, string>) => i18n.global.t(key, values);
  const invalid = { id: '', description: '', stages: [] };
  assert.equal(model.validateForecastWorkflow(invalid), 'Workflow id and description are required.');
  assert.equal(model.validateForecastWorkflow(invalid, translate), 'ID e descrição do fluxo são obrigatórios.');
  const stage = { stageName: 'Etapa A', childForecastParameters: { statisticalModel: 'Custom' } };
  assert.match(model.validateConfiguredForecastWorkflowStage(stage, translate), /Etapa A.*Custom/);
  assert.match(model.validateConfiguredForecastWorkflowStage(stage), /unsupported model Custom/);
});
