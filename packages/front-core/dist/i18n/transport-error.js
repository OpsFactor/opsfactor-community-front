const messages = {
    en: {
        timeout: 'The request timed out before the server returned a result. For imports, check Process Status before submitting the file again.',
        connection: 'The connection was interrupted before a result was received. For imports, check Process Status before submitting the file again.',
        unexpected: 'The server returned an unexpected page. For imports, check Process Status before submitting the file again.',
    },
    'pt-BR': {
        timeout: 'A solicitação excedeu o tempo limite antes de o servidor responder. Para importações, confira o status do processo antes de enviar o arquivo novamente.',
        connection: 'A conexão foi interrompida antes de receber o resultado. Para importações, confira o status do processo antes de enviar o arquivo novamente.',
        unexpected: 'O servidor retornou uma página inesperada. Para importações, confira o status do processo antes de enviar o arquivo novamente.',
    },
};
const generalMessages = {
    en: {
        timeout: 'The request timed out before the server returned a result.',
        connection: 'The connection was interrupted before a result was received.',
        unexpected: 'The server returned an unexpected page.',
    },
    'pt-BR': {
        timeout: 'A solicitação excedeu o tempo limite antes de o servidor responder.',
        connection: 'A conexão foi interrompida antes de receber o resultado.',
        unexpected: 'O servidor retornou uma página inesperada.',
    },
};
/** Só reconhece falhas de transporte; erros funcionais e cancelamentos permanecem intactos. */
export function localizeTransportError(status, error, locale, context = 'import') {
    if (error && typeof error === 'object' && 'name' in error && error.name === 'AbortError')
        return undefined;
    const text = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? '');
    const catalog = (context === 'general' ? generalMessages : messages)[locale === 'pt-BR' ? 'pt-BR' : 'en'];
    const functionalClientError = status !== undefined && status >= 400 && status < 500 && status !== 408;
    if (status === 408 || status === 504 || (!functionalClientError && /timed?\s+out|(?:gateway|request|connection|network|upstream|fetch|socket)[ _-]*timeout|\btimeout(?:error|:|$)|ETIMEDOUT/i.test(text)))
        return catalog.timeout;
    if (!functionalClientError && /failed to fetch|fetch failed|networkerror|network request failed|load failed|network connection.*lost/i.test(text))
        return catalog.connection;
    if (/<!doctype\s+html|<\/?(?:html|head|body|title|script|style|h[1-6]|div|p|pre|table)\b[^>]*>/i.test(text)) {
        if (status === 401 || status === 403)
            return locale === 'pt-BR' ? `Falha na solicitação (${status}).` : `Request failed (${status}).`;
        return catalog.unexpected;
    }
    return undefined;
}
//# sourceMappingURL=transport-error.js.map