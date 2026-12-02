import assert from 'node:assert/strict';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { matchBooleanFilterText as sharedMatcher } from '../packages/front-shell/src/data-table.formatters.ts';

const legacyRoot = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
const legacyModule = await import(pathToFileURL(resolve(legacyRoot, 'src/lib/data-table/formatters.ts')).href);

for (const [edition, match] of [['shared', sharedMatcher], ['legacy', legacyModule.matchBooleanFilterText]] as const) {
  test(`${edition} boolean filters accept Portuguese and existing English terms`, () => {
    assert.equal(match({ filterOption: 'equals', value: 'Checked', filterText: 'Marcado' }), true);
    assert.equal(match({ filterOption: 'equals', value: 'Unchecked', filterText: 'Desmarcado' }), true);
    assert.equal(match({ filterOption: 'equals', value: 'Empty', filterText: 'vázio' }), true);
    assert.equal(match({ filterOption: 'equals', value: 'Checked', filterText: 'checked' }), true);
    assert.equal(match({ filterOption: 'equals', value: 'Unchecked', filterText: 'marcado' }), false);
    assert.equal(match({ filterOption: 'contains', value: 'Unchecked', filterText: 'desmar' }), true);
    assert.equal(match({ filterOption: 'contains', value: 'Empty', filterText: 'empt' }), true);
    assert.equal(match({ filterOption: 'equals', value: null, filterText: 'vazio' }), false);
  });
}
