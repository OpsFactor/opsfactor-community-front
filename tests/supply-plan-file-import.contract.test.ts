import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSupplyPlanImportFormData,
  createSupplyPlanImportDraft,
  formatSupplyPlanImportResult,
  supplyPlanImportFileSlots,
  type SupplyPlanImportDraft,
} from '../packages/front-processes/src/supply-plan-file-import.ts';

function createDraft(): SupplyPlanImportDraft {
  return {
    ...createSupplyPlanImportDraft('2026-07-01'),
    description: ' July plan ',
    timeBucket: 'Monthly',
    supplyNetworkVersionId: 'NETWORK',
  };
}

function workbook(name: string) {
  return new File(['spreadsheet'], name);
}

test('serializes only supplied XLSX files and optional selectors using their multipart names', () => {
  const draft = createDraft();
  draft.demandPlanId = '42';
  draft.executionProfileId = 'PROFILE';
  for (const { type, field } of supplyPlanImportFileSlots) {
    draft.files[field] = workbook(`${type}.xlsx`);
  }

  const form = buildSupplyPlanImportFormData(draft, true);
  assert.equal(form.get('description'), 'July plan');
  assert.equal(form.get('referencePeriod'), '2026-07-01');
  assert.equal(form.get('timeBucket'), 'Monthly');
  assert.equal(form.get('supplyNetworkVersionId'), 'NETWORK');
  assert.equal(form.get('demandPlanId'), '42');
  assert.equal(form.get('executionProfileId'), 'PROFILE');
  for (const { type, field } of supplyPlanImportFileSlots) {
    assert.equal((form.get(field) as File).name, `${type}.xlsx`);
  }

  const inventoryOnly = createDraft();
  inventoryOnly.files.inventoryFile = workbook('stock.xlsx');
  const communityForm = buildSupplyPlanImportFormData(inventoryOnly, false);
  assert.deepEqual([...communityForm.keys()], ['description', 'referencePeriod', 'timeBucket', 'supplyNetworkVersionId', 'inventoryFile']);
});

test('rejects missing files, invalid workbook types and freight without distribution', () => {
  const draft = createDraft();
  assert.throws(() => buildSupplyPlanImportFormData(draft, true), /at least one XLSX/);

  draft.files.freightFile = workbook('freight.xlsx');
  assert.throws(() => buildSupplyPlanImportFormData(draft, true), /Distribution Plan file/);
  assert.throws(() => buildSupplyPlanImportFormData(draft, false), /unavailable in this edition/);

  draft.files.distributionFile = workbook('distribution.csv');
  assert.throws(() => buildSupplyPlanImportFormData(draft, true), /non-empty XLSX file for Distribution Plan/);
});

test('surfaces the imported Supply Plan identifier', () => {
  assert.equal(formatSupplyPlanImportResult({ supplyPlanId: 48 }), 'Imported plan ID: 48');
  assert.throws(() => formatSupplyPlanImportResult({ supplyPlanId: 0 }), /did not return the ID/);
});


test('localizes validation and result while keeping multipart values canonical', () => {
  const draft = createDraft();
  assert.throws(() => buildSupplyPlanImportFormData(draft, false, 'pt-BR'), /Selecione pelo menos um arquivo XLSX/);
  draft.files.inventoryFile = workbook('stock.csv');
  assert.throws(() => buildSupplyPlanImportFormData(draft, false, 'pt-BR'), /Plano de estoque/);
  draft.files.inventoryFile = workbook('stock.xlsx');
  const form = buildSupplyPlanImportFormData(draft, false, 'pt-BR');
  assert.equal(form.get('timeBucket'), 'Monthly');
  assert.equal((form.get('inventoryFile') as File).name, 'stock.xlsx');
  assert.equal(formatSupplyPlanImportResult({ supplyPlanId: 48 }, 'pt-BR'), 'ID do plano importado: 48');
});


test('Enterprise derives the bucket from a required execution profile', () => {
  const draft = createDraft();
  draft.files.inventoryFile = workbook('stock.xlsx');
  assert.throws(() => buildSupplyPlanImportFormData(draft, true, 'pt-BR', true), /perfil de execução é obrigatório/);
  draft.executionProfileId = 'PROFILE';
  const form = buildSupplyPlanImportFormData(draft, true, 'pt-BR', true);
  assert.equal(form.get('executionProfileId'), 'PROFILE');
  assert.equal(form.has('timeBucket'), false);
  const community = buildSupplyPlanImportFormData(draft, false, 'pt-BR');
  assert.equal(community.get('timeBucket'), 'Monthly');
});
