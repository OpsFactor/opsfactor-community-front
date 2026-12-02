import assert from 'node:assert/strict';
import test from 'node:test';
import { localizePlatformError } from '../packages/front-core/src/i18n/platform-error.ts';
const payload = { code: 'HIERARCHICAL_EXPORT_NOT_SUPPORTED', message: 'original', arguments: { format: 'XLSX', field: 'details', alternatives: 'JSON' } };

test('known API errors retain their structured details in both interface languages', () => {
  assert.match(localizePlatformError(payload, 'pt-BR'), /XLSX.*details.*JSON/);
  assert.match(localizePlatformError(payload, 'en'), /Cannot export.*XLSX.*details.*JSON/);
});

test('unknown codes and incomplete arguments leave the original message available', () => {
  assert.equal(localizePlatformError({ ...payload, code: 'OTHER' }, 'pt-BR'), undefined);
  assert.equal(localizePlatformError({ ...payload, code: 'constructor' }, 'pt-BR'), undefined);
  assert.equal(localizePlatformError({ ...payload, arguments: {} }, 'pt-BR'), undefined);
  assert.equal(localizePlatformError(payload, 'fr'), undefined);
});
