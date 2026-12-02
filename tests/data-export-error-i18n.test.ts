import assert from 'node:assert/strict';
import test from 'node:test';
import { assertDataExportContentType, DataExportContentTypeError } from '../packages/front-core/src/api/data-export-format.ts';

test('A mismatched content type exposes the requested format for localization', () => {
  assert.throws(() => assertDataExportContentType('text/csv', 'xlsx'), (error: unknown) => {
    assert.ok(error instanceof DataExportContentTypeError);
    assert.equal(error.requestedFormat, 'XLSX');
    assert.match(error.message, /requested XLSX format/);
    return true;
  });
  assert.doesNotThrow(() => assertDataExportContentType('text/csv', 'csvSystemLocale'));
});
