import { ApiRequestError, localizeTransportError, readableApiError } from '@opsfactor/front-core';

/** Check the raw response before parsing a successful process confirmation. */
export async function assertProcessExecutionResponse(response: Response, locale: string): Promise<void> {
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    const fallback = locale === 'pt-BR' ? 'Não foi possível concluir o processo.' : 'Unable to complete the process.';
    throw readableApiError(new ApiRequestError(response.status, body, locale), fallback, locale);
  }
  if ((response.headers.get('content-type') ?? '').toLowerCase().includes('text/html')) {
    const body = await response.text().catch(() => '');
    const message = localizeTransportError(response.status, body, locale, 'general')
      ?? (locale === 'pt-BR' ? 'O servidor retornou uma página inesperada.' : 'The server returned an unexpected page.');
    throw new Error(message);
  }
}

/** Normalize transport failures without hiding cancellation or functional errors. */
export function processExecutionRequestError(error: unknown, locale: string): Error {
  const fallback = locale === 'pt-BR' ? 'Não foi possível concluir o processo.' : 'Unable to complete the process.';
  return readableApiError(error, fallback, locale);
}

/** Empty successful responses have no server-provided message to display. */
export function processExecutionCompletedMessage(path: string, locale: string): string {
  return locale === 'pt-BR' ? `Solicitação concluída para ${path}` : `Request finished for ${path}`;
}
