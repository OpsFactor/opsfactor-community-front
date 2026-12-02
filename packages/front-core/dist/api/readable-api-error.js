import { ApiRequestError } from './http.js';
import { localizePlatformError } from '../i18n/platform-error.js';
import { localizeTransportError } from '../i18n/transport-error.js';
/** Preserva mensagens funcionais e não exibe HTML de gateway como erro de negócio. */
export function readableApiError(error, fallback, locale = typeof document === 'undefined' ? 'en' : document.documentElement.lang) {
    if (error instanceof Error && error.name === 'AbortError')
        return error;
    if (error instanceof ApiRequestError) {
        const body = error.responseText.trim();
        const transport = localizeTransportError(error.status, body, locale, 'general');
        if (transport)
            return new Error(transport, { cause: error });
        if (!body)
            return error;
        try {
            const payload = JSON.parse(body);
            const localized = localizePlatformError(payload, locale);
            if (localized)
                return new Error(localized, { cause: error });
            if (typeof payload === 'string' && payload.trim())
                return new Error(payload.trim(), { cause: error });
            if (payload && typeof payload === 'object' && 'message' in payload
                && typeof payload.message === 'string' && payload.message.trim()) {
                return new Error(payload.message.trim(), { cause: error });
            }
            return new Error(fallback, { cause: error });
        }
        catch (parseError) {
            if (!(parseError instanceof SyntaxError))
                throw parseError;
            return new Error(body, { cause: error });
        }
    }
    const transport = localizeTransportError(undefined, error, locale, 'general');
    if (transport)
        return new Error(transport, { cause: error });
    return error instanceof Error ? error : new Error(fallback, { cause: error });
}
//# sourceMappingURL=readable-api-error.js.map