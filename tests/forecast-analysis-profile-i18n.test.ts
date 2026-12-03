import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createI18n } from 'vue-i18n';

test('forecast analysis profile messages preserve configurable model values', async () => {
  const root = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const directory = root + '/src/modules/demand-planning/pages/';
  const { forecastAnalysisProfileMessages } = await import(pathToFileURL(directory + 'forecast-analysis-profile-messages.ts').href);
  assert.deepEqual(Object.keys(forecastAnalysisProfileMessages.en).sort(), Object.keys(forecastAnalysisProfileMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: forecastAnalysisProfileMessages });
  assert.equal(i18n.global.t('title'), 'Perfis de análise de previsão');
  assert.equal(i18n.global.t('leafLimit', { count: 64 }), 'Máximo de folhas por par de agrupamentos de material e localidade: 64.');
  assert.equal(i18n.global.t('removeSeries', { id: 's1' }), 'Remover série externa s1');
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('title'), 'Forecast Analysis Profiles');
  const page = readFileSync(directory + 'ForecastAnalysisProfilesPage.vue', 'utf8');
  assert.ok(page.includes("value: 'MELHOR_REGRESSAO_CHRONOS'"));
  assert.ok(page.includes("value: 'REGRESSAO_COMPARTILHADA'"));
  assert.ok(page.includes("kind.value === 'mape'"));
  assert.ok(page.includes('const kindOptions = computed('));
});

test('profile validation uses the selected language without changing existing English consumers', async () => {
  const root = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const base = root + '/src/modules/demand-planning/';
  const { forecastAnalysisProfileMessages } = await import(pathToFileURL(base + 'pages/forecast-analysis-profile-messages.ts').href);
  const { createAnalysisProfile, analysisProfilePayload, validateShardingMape } = await import(pathToFileURL(base + 'services/forecast-analysis-model.ts').href);
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: forecastAnalysisProfileMessages });
  const translate = (key: string, parameters?: Record<string, string>) => parameters ? i18n.global.t(key, parameters) : i18n.global.t(key);
  const profile = createAnalysisProfile('sharding');
  assert.throws(() => analysisProfilePayload(profile, 'sharding', translate), /Selecione a versão do perfil de agrupamento/);
  assert.throws(() => analysisProfilePayload(profile, 'sharding'), /Select the clustering profile version/);
  profile.clusteringProfileId = 'A'; profile.id = 'P'; profile.calendarProfileId = 'C'; profile.salesDocumentType = 'SELLIN';
  profile.historicalPeriods = 0;
  assert.throws(() => analysisProfilePayload(profile, 'sharding', translate), /Períodos de treinamento está fora do intervalo permitido/);
  assert.throws(() => validateShardingMape(undefined, [], [], translate), /A segmentação exige um nível de MAPE/);
  assert.throws(() => validateShardingMape(undefined, [], []), /Sharding requires a MAPE level/);
});

test('revision inheritance reports missing and incompatible revisions in the requested language', async () => {
  const root = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const base = root + '/src/modules/demand-planning/';
  const { forecastInheritanceMessages } = await import(pathToFileURL(base + 'components/forecast-inheritance-messages.ts').href);
  const { autoFitClusteringProfile, executionClusteringProfile } = await import(pathToFileURL(base + 'services/forecast-profile-inheritance.ts').href);
  assert.deepEqual(Object.keys(forecastInheritanceMessages.en).sort(), Object.keys(forecastInheritanceMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: forecastInheritanceMessages });
  const translate = (key: string, parameters?: Record<string, string>) => parameters ? i18n.global.t(key, parameters) : i18n.global.t(key);
  assert.throws(() => autoFitClusteringProfile('', 42, [], translate), /revisão de segmentação nº 42 não está disponível/);
  assert.throws(() => autoFitClusteringProfile('', 42, []), /Sharding revision #42 is not available/);
  const selection = { clusteringProfileId: '', version: null, shardingModelId: null, autoFitModelId: 3 };
  const fits = [{ id: 3, description: '', profileId: null, shardingModelId: 42, legacyExecutionProfileId: null }];
  assert.throws(() => executionClusteringProfile(selection, [], fits, translate), /exatamente a revisão de segmentação/);
  i18n.global.locale.value = 'en';
  assert.throws(() => executionClusteringProfile(selection, [], fits, translate), /exact sharding revision/);
});
