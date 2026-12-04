import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { localizePlanningBookDetailHeader, localizePlanningBookDetailSource } from '../packages/front-planning-book/src/planning-book-detail-header-labels.ts';
import { localizePlanningBookKeyFigure, matchesPlanningBookKeyFigureFilter } from '../packages/front-planning-book/src/planning-book-key-figure-labels.ts';
import { userViewValueLabel } from '../src/modules/planning-books/user-view-value-labels.ts';

test('detail grid translates standard headings without altering fields or custom captions', async () => {
  const root = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const legacy = root + '/src/components/ofx/planning/';
  const other = await import(pathToFileURL(legacy + 'planning-book-detail-header-labels.ts').href);
  for (const localize of [localizePlanningBookDetailHeader, other.localizePlanningBookDetailHeader]) {
    assert.equal(localize('Quantity', 'Quantity', 'pt-BR'), 'Quantidade');
    assert.equal(localize('Departure Bucket Start', 'Departure Bucket Start', 'pt-BR'), 'Início do período de expedição');
    assert.equal(localize('Projected Release Date', 'Projected Release Date', 'pt-BR'), 'Data prevista de liberação');
    assert.equal(localize('Release Period', 'Release Period', 'pt-BR'), 'Período de liberação');
    assert.equal(localize('Commitment Release Date', 'Commitment Release Date', 'pt-BR'), 'Data prevista de liberação do empenho');
    assert.equal(localize('Residual Order Quantity', 'Residual Order Quantity', 'pt-BR'), 'Quantidade residual da ordem');
    assert.equal(localize('Shipment Quantity', 'Shipment Quantity', 'pt-BR'), 'Quantidade remessada');
    assert.equal(localize('Quantity', 'Quantity', 'en'), 'Quantity');
    assert.equal(localize('Custom quantity', 'Quantity', 'pt-BR'), 'Custom quantity');
    assert.equal(localize('Customer-defined', 'Customer-defined', 'pt-BR'), 'Customer-defined');
  }
  for (const path of [
    new URL('../packages/front-planning-book/src/components/PlanningBookDetailsDialog.vue', import.meta.url),
    legacy + 'OfxPlanningBookDetailsDialog.vue',
  ]) {
    const component = readFileSync(path, 'utf8');
    assert.ok(component.includes('field: column.field'));
    assert.ok(component.includes('column.field, locale.value'));
    assert.ok(component.includes("emit('submit', editableDetails.value)"));
    assert.ok(component.includes('SUPPLY_PLAN_DETAILS_NOT_PERSISTED'));
  }
  for (const localize of [localizePlanningBookDetailSource, other.localizePlanningBookDetailSource]) {
    assert.equal(localize('Calculated Commitment', 'pt-BR'), 'Empenho calculado');
    assert.equal(localize('Persisted Aggregate', 'en'), 'Persisted Aggregate');
    assert.equal(localize('Customer-defined', 'pt-BR'), 'Customer-defined');
  }
});

test('opening and shipment key figures retain canonical IDs when their labels change', async () => {
  const root = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterpriseRoot = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  const other = await import(pathToFileURL(root + '/src/components/ofx/planning/planning-book-key-figure-labels.ts').href);
  const legacyViews = await import(pathToFileURL(root + '/src/modules/admin/pages/user-view-value-labels.ts').href);
  const enterpriseViews = await import(pathToFileURL(enterpriseRoot + '/src/modules/admin/pages/user-view-value-labels.ts').href);
  const translations = [
    ['Initial Physical Stock', 'Estoque físico inicial'],
    ['Initial Free Stock', 'Estoque livre inicial'],
    ['Initial Blocked Stock', 'Estoque bloqueado inicial'],
    ['Stock Committed to Shipments', 'Estoque empenhado para remessas'],
    ['Projected Shipment Outbound', 'Saída projetada de remessas'],
    ['Outbound Orders', 'Ordens de saída'],
    ['Inbound Orders', 'Ordens de entrada'],
    ['Blocked Stock', 'Estoque bloqueado'],
    ['Blocked Stock Release', 'Liberação de estoque bloqueado'],
  ] as const;
  for (const localize of [localizePlanningBookKeyFigure, other.localizePlanningBookKeyFigure,
    userViewValueLabel, legacyViews.userViewValueLabel, enterpriseViews.userViewValueLabel]) {
    for (const [canonical, translated] of translations) {
      assert.equal(localize(canonical, 'pt-BR'), translated);
      assert.equal(localize(canonical, 'en'), canonical);
    }
  }
  assert.equal(localizePlanningBookKeyFigure('Outbound Orders (Working Plan)', 'pt-BR'), 'Ordens de saída (Plano de trabalho)');
  assert.equal(userViewValueLabel('Outbound Orders-Working Plan', 'pt-BR'), 'Ordens de saída (Plano de trabalho)');
  assert.ok(matchesPlanningBookKeyFigureFilter('Stock Committed to Shipments', 'empenhado', 'contains'));
  assert.ok(other.matchesPlanningBookKeyFigureFilter('Stock Committed to Shipments', 'empenhado', 'contains'));
});
