import assert from 'node:assert/strict';
import test from 'node:test';
import { formatDisplayValue } from '../packages/front-shell/src/data-table.formatters.ts';

test('table values follow the locale without changing the underlying value or calendar date', () => {
  const value = 1234.5;
  assert.equal(formatDisplayValue('number-2', value, undefined, 'pt-BR'), '1.234,50');
  assert.equal(formatDisplayValue('number-2', value, undefined, 'en'), '1,234.50');
  assert.equal(value, 1234.5);
  assert.equal(formatDisplayValue('fraction-percent-1', 0.125, undefined, 'pt-BR'), '12,5%');
  assert.match(formatDisplayValue('date', '2026-01-01', undefined, 'pt-BR'), /01.*jan.*2026/i);
  assert.equal(formatDisplayValue('date', '2026-01-01', undefined, 'en'), '01 Jan 2026');
});
