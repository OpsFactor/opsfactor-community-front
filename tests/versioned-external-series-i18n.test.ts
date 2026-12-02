import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createI18n } from 'vue-i18n';

test('external-series coverage displays translated labels and preserves API values', async () => {
  const root = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const directory = root + '/src/modules/demand-planning/pages/';
  const { versionedExternalSeriesMessages } = await import(pathToFileURL(directory + 'versioned-external-series-messages.ts').href);
  assert.deepEqual(Object.keys(versionedExternalSeriesMessages.en).sort(), Object.keys(versionedExternalSeriesMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: versionedExternalSeriesMessages });
  assert.equal(i18n.global.t('title'), 'Cobertura de séries externas');
  assert.match(i18n.global.t('invalidValue'), /Observações ausentes não são zero/);
  i18n.global.locale.value = 'en';
  assert.equal(i18n.global.t('title'), 'External Series Coverage');
  const page = readFileSync(directory + 'VersionedExternalSeriesPage.vue', 'utf8');
  for (const code of ['HISTORY_ONLY', 'HISTORY_AND_FUTURE', 'TIME_WEIGHTED_MEAN', 'SUM', 'historicalValues', 'futureValues']) {
    assert.ok(page.includes("'" + code + "'"));
  }
  assert.ok(page.includes('const columns = computed<OfxTableColumn[]>'));
});
