import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiRequestError, localizeTransportError, readableApiError } from '@opsfactor/front-core';

test('HTTP failures use the active language without losing status or backend details', () => {
  const empty = new ApiRequestError(503, '', 'pt-BR');
  assert.equal(empty.status, 503);
  assert.equal(empty.message, 'A solicitação à API falhou (HTTP 503).');
  assert.equal(readableApiError(empty, 'fallback', 'pt-BR'), empty);
  assert.equal(readableApiError(new ApiRequestError(400, '{"message":"Regra específica"}', 'pt-BR'), 'fallback', 'pt-BR').message, 'Regra específica');
  assert.equal(readableApiError(new ApiRequestError(400, '"Regra em texto"', 'pt-BR'), 'fallback', 'pt-BR').message, 'Regra em texto');
  const structured = JSON.stringify({ code: 'HIERARCHICAL_EXPORT_NOT_SUPPORTED', arguments: {
    format: 'CSV', field: 'details', alternatives: 'JSON',
  } });
  assert.match(readableApiError(new ApiRequestError(400, structured, 'pt-BR'), 'fallback', 'pt-BR').message, /Não é possível exportar para CSV/);
  assert.equal(readableApiError(new ApiRequestError(502, '<html><body>Bad gateway</body></html>', 'pt-BR'), 'fallback', 'pt-BR').message, 'O servidor retornou uma página inesperada.');
  assert.match(readableApiError(new ApiRequestError(504, '', 'pt-BR'), 'fallback', 'pt-BR').message, /tempo limite/i);
  assert.equal(new ApiRequestError(503, '', 'en').message, 'The API request failed with status 503.');
  assert.match(localizeTransportError(504, '', 'pt-BR') ?? '', /Para importações/);
});

test('Functional errors and user cancellation are preserved', () => {
  const functional = new Error('Specific validation');
  assert.equal(readableApiError(functional, 'fallback', 'pt-BR'), functional);
  const aborted = new DOMException('cancelled', 'AbortError');
  assert.equal(readableApiError(aborted, 'fallback', 'pt-BR'), aborted);
  assert.match(readableApiError(new TypeError('Failed to fetch'), 'fallback', 'pt-BR').message, /conexão foi interrompida/i);
});

test('The default locale follows the active document language', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { documentElement: { lang: 'pt-BR' } } });
  try {
    assert.equal(new ApiRequestError(503, '').message, 'A solicitação à API falhou (HTTP 503).');
    assert.equal(readableApiError(new ApiRequestError(502, '<html></html>'), 'fallback').message, 'O servidor retornou uma página inesperada.');
  } finally {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else Reflect.deleteProperty(globalThis, 'document');
  }
});
