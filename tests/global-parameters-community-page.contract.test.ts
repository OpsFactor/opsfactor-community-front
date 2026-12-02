import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const pagePath = new URL('../src/modules/configuration/GlobalParametersCommunityPage.vue', import.meta.url);

async function readPageSource(): Promise<string> {

  return readFile(pagePath, 'utf8');
}

test('Community Global Parameters preserves the legacy dashboard composition', async () => {

  const pageSource = await readPageSource();

  assert.match(pageSource, /DashboardPageLayout/);
  for (const section of ['general', 'transactional', 'demand', 'supply', 'clustering']) {
    assert.ok(pageSource.includes(`:title="t('${section}')"`), `missing ${section} section`);
  }
  assert.match(pageSource, /general: 'Parâmetros gerais'/);
  assert.match(pageSource, /general: 'General Parameters'/);
});

test('Community Global Parameters marks unavailable controls instead of removing their visual place', async () => {

  const pageSource = await readPageSource();

  assert.match(pageSource, /Stockout Normalization Model/);
  assert.match(pageSource, /Fleet Capacity Weight Standard Unit/);
  assert.match(pageSource, /required-edition="Pro \/ Enterprise"/);
  assert.doesNotMatch(pageSource, /description="Enterprise"/);
  assert.doesNotMatch(pageSource, /help-text="Enterprise"/);
  assert.doesNotMatch(pageSource, /placeholder="Enterprise"/);
  assert.match(pageSource, /:label="t\('salesDocument'\)"[^>]*disabled[^>]*required-edition="Pro \/ Enterprise"/);
  assert.match(pageSource, /:label="t\('roundForecast'\)"[^>]*disabled[^>]*required-edition="Pro \/ Enterprise"/);
  assert.doesNotMatch(pageSource, /v-model="parameters\.dpArredondaParaUnidadeVenda"/);
});

test('Community Global Parameters continues posting only its bounded controller payload', async () => {

  const pageSource = await readPageSource();

  assert.match(pageSource, /function toCommunityParameters/);
  assert.match(pageSource, /tipoDocumentoVenda: 'SELLOUT'/);
  assert.match(pageSource, /dpArredondaParaUnidadeVenda: false/);
  assert.match(pageSource, /body: JSON\.stringify\(toCommunityParameters\(parameters\.value\)\)/);
  assert.doesNotMatch(pageSource, /unidadeMedidaPadraoCapacidadeLogisticaPeso:/);
  assert.doesNotMatch(pageSource, /quantidadesEmPedidosRepresentamSaldoRestante:/);
});
