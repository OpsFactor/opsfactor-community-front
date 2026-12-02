/** Localiza códigos reconhecidos e preserva a mensagem original dos demais erros. */
export function localizePlatformError(payload, locale) {
    if (!payload || typeof payload !== 'object')
        return undefined;
    const { code, arguments: values } = payload;
    if (typeof code !== 'string' || !values || typeof values !== 'object')
        return undefined;
    const args = values;
    if (typeof args.format !== 'string' || typeof args.field !== 'string' || typeof args.alternatives !== 'string')
        return undefined;
    const messages = {
        en: {
            HIERARCHICAL_EXPORT_NOT_SUPPORTED: ({ format, field, alternatives }) => `Cannot export to ${format}: field '${field}' contains hierarchical data, while this format accepts only flat tables. Use ${alternatives} to preserve the hierarchy.`,
        },
        'pt-BR': {
            HIERARCHICAL_EXPORT_NOT_SUPPORTED: ({ format, field, alternatives }) => `Não é possível exportar para ${format}: o campo '${field}' contém dados hierárquicos, mas esse formato aceita apenas tabelas planas. Use ${alternatives} para preservar a hierarquia.`,
        },
    };
    if (!Object.prototype.hasOwnProperty.call(messages, locale))
        return undefined;
    const catalog = messages[locale];
    return Object.prototype.hasOwnProperty.call(catalog, code) ? catalog[code](args) : undefined;
}
//# sourceMappingURL=platform-error.js.map