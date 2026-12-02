import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { localizePlatformError } from '../packages/front-core/src/i18n/platform-error.ts';
import { localizeTransportError } from '../packages/front-core/src/i18n/transport-error.ts';

const source = readFileSync(new URL('../src/modules/data/community-data-upload.service.ts', import.meta.url), 'utf8');
const ast = ts.createSourceFile('service.ts', source, ts.ScriptTarget.Latest, true);
const declaration = ast.statements.find((statement) => ts.isFunctionDeclaration(statement) && statement.name?.text === 'toResponseMessage');
assert.ok(declaration);
const code = ts.transpileModule(`${declaration.getText(ast)}\nreturn toResponseMessage;`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

test('Community data operations display recognized errors in the selected language', () => {
  const fakeDocument = { documentElement: { lang: 'en' } };
  const message = new Function('localizePlatformError', 'document', code)(localizePlatformError, fakeDocument);
  const payload = { code: 'HIERARCHICAL_EXPORT_NOT_SUPPORTED', message: 'original',
    arguments: { format: 'XLSX', field: 'details', alternatives: 'JSON' } };
  assert.match(message(payload, 'fallback'), /Cannot export.*XLSX.*details.*JSON/);
  fakeDocument.documentElement.lang = 'pt-BR';
  assert.match(message(payload, 'fallback'), /Não é possível exportar.*XLSX.*details.*JSON/);
  assert.equal(message({ code: 'UNKNOWN', message: 'Original detail' }, 'fallback'), 'Original detail');
});

test('Community transport failures warn about uncertain imports without changing cancellations', () => {
  assert.match(localizeTransportError(504, '', 'pt-BR')!, /tempo limite.*status do processo/);
  assert.match(localizeTransportError(undefined, new Error('Failed to fetch'), 'en')!, /connection was interrupted.*Process Status/i);
  const cancelled = new Error('Cancelled');
  cancelled.name = 'AbortError';
  assert.equal(localizeTransportError(undefined, cancelled, 'pt-BR'), undefined);
  assert.equal(localizeTransportError(undefined, { name: 'AbortError', message: 'timeout' }, 'pt-BR'), undefined);
  assert.equal(localizeTransportError(400, 'Invalid value for timeout setting.', 'pt-BR'), undefined);
  assert.equal(localizeTransportError(422, 'Invalid request timeout: 5', 'pt-BR'), undefined);
  assert.match(localizeTransportError(502, '<html>Maintenance</html>', 'pt-BR')!, /página inesperada/);
  assert.equal(localizeTransportError(403, '<html>Denied</html>', 'pt-BR'), 'Falha na solicitação (403).');
});

test('the Community download boundary uses the active locale for a timeout', () => {
  const backend = ast.statements.find((statement) => ts.isFunctionDeclaration(statement) && statement.name?.text === 'toBackendError');
  assert.ok(backend);
  const output = ts.transpileModule(`${declaration.getText(ast)}\n${backend.getText(ast)}\nreturn toBackendError;`,
    { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  class ApiRequestError extends Error { constructor(status, responseText) { super('failure'); this.status = status; this.responseText = responseText; } }
  const convert = new Function('localizePlatformError', 'localizeTransportError', 'document', 'ApiRequestError', output)(
    localizePlatformError, localizeTransportError, { documentElement: { lang: 'pt-BR' } }, ApiRequestError,
  );
  assert.match(convert(new ApiRequestError(504, '<html>gateway</html>'), 'fallback').message, /tempo limite.*status do processo/);
  const cancelled = new Error('cancelled');
  cancelled.name = 'AbortError';
  assert.equal(convert(cancelled, 'fallback'), cancelled);
});
