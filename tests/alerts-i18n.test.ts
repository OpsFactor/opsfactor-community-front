import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { createI18n } from 'vue-i18n';

test('Alert labels match across editions and retain canonical values', async () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const dir = '/src/modules/visibility/pages/';
  const file = 'alerts-messages.ts';
  assert.equal(readFileSync(legacy + dir + file, 'utf8'), readFileSync(enterprise + dir + file, 'utf8'));
  const { alertsMessages, alertsTextKeys } = await import(pathToFileURL(enterprise + dir + file).href);
  assert.deepEqual(Object.keys(alertsMessages.en).sort(), Object.keys(alertsMessages['pt-BR']).sort());
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: alertsMessages });
  assert.equal(i18n.global.t(alertsTextKeys['Root Cause']), 'Causa raiz');
  assert.equal(i18n.global.t('rows', { count: 3 }), '3 linhas');
  assert.equal(i18n.global.t('scopePlan', { id: 'P1' }), 'Plano de demanda P1');
  assert.match(i18n.global.t('scopeDescription', { scope: 'Plano de demanda P1' }), /somente demandas bloqueadas/);
  assert.match(i18n.global.t('pageDescription', { page: 2, rows: 20 }), /somente esta página/);
  for (const root of [legacy, enterprise]) {
    const page = readFileSync(root + dir + 'AlertsPage.vue', 'utf8');
    assert.match(page, /value: 'SALES_ORDERS'/);
    assert.match(page, /value: 'DEMAND_PLAN'/);
    assert.match(page, /return key \? t\(key\) : value/);
    assert.match(page, /header: alertText\(column.header\)/);
  }
});

test('localized incomplete analysis retains pagination and limit warnings', async () => {
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const { alertsMessages } = await import(pathToFileURL(enterprise + '/src/modules/visibility/pages/alerts-messages.ts').href);
  const { replenishmentReportNotice } = await import(pathToFileURL(enterprise + '/src/modules/visibility/services/supply-network-alerts.contract.ts').href);
  const i18n = createI18n({ legacy: false, locale: 'pt-BR', messages: alertsMessages });
  const report = { analysisStatus: 'PARTIAL', unknownRootCount: 2, viableRootCount: 0, blockedRootCount: 0, outputTruncated: true, nextCursor: 'next', outputCutReason: 'OUTPUT_TIME_LIMIT', unknownRootsTruncated: true, cutReason: 'NODE_LIMIT' };
  const text = replenishmentReportNotice(report, (key: string, values: Record<string, string | number>) => i18n.global.t(key, values));
  assert.match(text, /Análise incompleta: 2 demandas/);
  assert.match(text, /NODE_LIMIT/);
  assert.match(text, /próxima página/);
  assert.match(text, /tempo limite/);
  assert.match(text, /também está limitada/);
  assert.match(replenishmentReportNotice(report), /Analysis incomplete/);
});
