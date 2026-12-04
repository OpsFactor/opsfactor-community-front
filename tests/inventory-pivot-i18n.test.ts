import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { remapPivotFilters } from '../packages/front-perspective/src/pivot-filter-state.ts';

test('inventory pivot remaps fixed dimension filters across locales and preserves custom values', async () => {
  const roots = [
    process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front',
    process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front',
  ];
  let source = '';
  for (const root of roots) {
    const directory = root + '/src/modules/visibility/pages/';
    const content = readFileSync(directory + 'inventory-pivot-localization.ts', 'utf8').replace(/\r\n/g, '\n');
    if (source) assert.equal(content, source);
    source = content;
    const { localizeInventoryPivotValue, remapInventoryPivotFilter } = await import(pathToFileURL(directory + 'inventory-pivot-localization.ts').href);
    assert.equal(localizeInventoryPivotValue('plan', 'Constrained', 'pt-BR'), 'Com restrição');
    assert.equal(localizeInventoryPivotValue('metric', 'Write-off', 'pt-BR'), 'Baixas (write-offs)');
    assert.deepEqual(remapInventoryPivotFilter('plan', '==', 'Constrained', 'en', 'pt-BR'), { field: 'Plano', operator: '==', value: 'Com restrição' });
    assert.deepEqual(remapInventoryPivotFilter('Métrica', 'in', ['Estoque', 'Baixas (write-offs)', 'Estoque livre (dias)'], 'pt-BR', 'en'), { field: 'metric', operator: 'in', value: ['Stock', 'Write-off', 'Free stock (days)'] });
    assert.deepEqual(remapInventoryPivotFilter('plan', 'contains', 'constrained', 'en', 'pt-BR'), { field: 'Plano', operator: 'in', value: ['Com restrição', 'Sem restrição'] });
    assert.deepEqual(remapInventoryPivotFilter('metric', 'not contains', 'excess', 'en', 'pt-BR'), { field: 'Métrica', operator: 'not in', value: ['Estoque em excesso'] });
    assert.deepEqual(remapInventoryPivotFilter('Location: Region', '==', 'Customer A', 'en', 'pt-BR'), { field: 'Localidade: Region', operator: '==', value: 'Customer A' });
    assert.deepEqual(remapPivotFilters([['plan', '==', 'Constrained'], ['Location: Region', '==', 'South']],
      (field, operator, value) => remapInventoryPivotFilter(field, operator, value, 'en', 'pt-BR')),
    [['Plano', '==', 'Com restrição'], ['Localidade: Region', '==', 'South']]);
    assert.deepEqual(remapPivotFilters([['plan', 'is null'], ['metric', 'is not null']],
      (field, operator, value) => remapInventoryPivotFilter(field, operator, value, 'en', 'pt-BR')),
    [['Plano', 'is null'], ['Métrica', 'is not null']]);
    const page = readFileSync(directory + 'InventoryOverviewPage.vue', 'utf8');
    assert.ok(page.includes(':map-filter-value="remapInventoryPivotFilter"'));
    assert.ok(page.includes(':filter-locale-token="locale"'));
  }
});
