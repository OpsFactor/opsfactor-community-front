/**
 * Lê uma entrada numérica conforme a convenção exibida ao usuário.
 * Um valor inválido retorna NaN; nunca é convertido silenciosamente em zero.
 * O valor anterior preserva o texto canônico que o editor da grade já exibe.
 */
export function parseLocalizedNumber(value, locale, previousValue) {
    if (typeof value === 'number')
        return Number.isFinite(value) ? value : Number.NaN;
    if (typeof value !== 'string')
        return Number.NaN;
    const input = value.trim();
    if (!input)
        return Number.NaN;
    if (typeof previousValue === 'number' && input === String(previousValue))
        return previousValue;
    if (locale === 'pt-BR') {
        if (!/^[+-]?(?:(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?|,\d+)$/.test(input))
            return Number.NaN;
        const parsed = Number(input.replace(/\./g, '').replace(',', '.'));
        return Number.isFinite(parsed) ? parsed : Number.NaN;
    }
    if (!/^[+-]?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?|\.\d+)$/.test(input))
        return Number.NaN;
    const parsed = Number(input.replace(/,/g, ''));
    return Number.isFinite(parsed) ? parsed : Number.NaN;
}
//# sourceMappingURL=number-input.js.map