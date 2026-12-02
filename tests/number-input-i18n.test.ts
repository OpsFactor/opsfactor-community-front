import assert from 'node:assert/strict';
import test from 'node:test';
import { parseLocalizedNumber } from '../packages/front-core/src/i18n/number-input.ts';

test('localized number entry interprets decimal and grouping separators without changing scale', () => {
  assert.equal(parseLocalizedNumber('1,5', 'pt-BR'), 1.5);
  assert.equal(parseLocalizedNumber('1.234,56', 'pt-BR'), 1234.56);
  assert.equal(parseLocalizedNumber('1,234.56', 'en'), 1234.56);
  assert.equal(parseLocalizedNumber('1.5', 'en'), 1.5);
  assert.equal(parseLocalizedNumber('-0,5', 'pt-BR'), -0.5);
  assert.equal(parseLocalizedNumber('1.5', 'pt-BR', 1.5), 1.5);
  assert.equal(parseLocalizedNumber('1.234', 'pt-BR', 1.234), 1.234);
});

test('invalid, ambiguous and overflowing entries do not silently become a different number', () => {
  for (const value of ['', '1.5', '1,2,3', '12.34,5', '9'.repeat(400)]) {
    assert.ok(Number.isNaN(parseLocalizedNumber(value, 'pt-BR')), value);
  }
  assert.ok(Number.isNaN(parseLocalizedNumber('1,5', 'en')));
  assert.ok(Number.isNaN(parseLocalizedNumber(null, 'pt-BR')));
});
