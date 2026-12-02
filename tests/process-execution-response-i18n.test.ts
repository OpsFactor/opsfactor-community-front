import assert from 'node:assert/strict';
import test from 'node:test';
import { assertProcessExecutionResponse, processExecutionCompletedMessage, processExecutionRequestError } from '../src/modules/processes/services/process-execution-response.ts';

test('process responses preserve functional failures and reject empty or gateway failures', async () => {
  await assert.rejects(assertProcessExecutionResponse(new Response(JSON.stringify({ message: 'Plano indisponível' }), {
    status: 400, headers: { 'Content-Type': 'application/json' },
  }), 'pt-BR'), /Plano indisponível/);
  await assert.rejects(assertProcessExecutionResponse(new Response(JSON.stringify('Erro específico'), { status: 400, headers: { 'Content-Type': 'application/json' } }), 'pt-BR'), /Erro específico/);
  await assert.rejects(assertProcessExecutionResponse(new Response('', { status: 500 }), 'pt-BR'), /falhou|falha/i);
  await assert.rejects(assertProcessExecutionResponse(new Response('<html><body>gateway</body></html>', {
    status: 504, headers: { 'Content-Type': 'text/html' },
  }), 'pt-BR'), /tempo limite/);
  await assert.rejects(assertProcessExecutionResponse(new Response('<html></html>', {
    status: 200, headers: { 'Content-Type': 'text/html' },
  }), 'pt-BR'), /página inesperada/);
});

test('successful process responses stay available for the caller and empty result fallback is localized', async () => {
  const response = new Response('{"message":"ok"}', { status: 200, headers: { 'Content-Type': 'application/json' } });
  await assertProcessExecutionResponse(response, 'pt-BR');
  assert.equal((await response.json()).message, 'ok');
  assert.equal(processExecutionCompletedMessage('/example', 'pt-BR'), 'Solicitação concluída para /example');
  assert.equal(processExecutionCompletedMessage('/example', 'en'), 'Request finished for /example');
});


test('transport errors are localized and cancellation remains unchanged', () => {
  assert.match(processExecutionRequestError(new TypeError('Failed to fetch'), 'pt-BR').message, /conexão/i);
  const cancelled = new DOMException('Cancelled', 'AbortError');
  assert.equal(processExecutionRequestError(cancelled, 'pt-BR'), cancelled);
  const functional = new Error('Produto inválido');
  assert.equal(processExecutionRequestError(functional, 'pt-BR'), functional);
});
