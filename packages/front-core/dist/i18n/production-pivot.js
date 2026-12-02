/** Labels only for the fixed Production Overview pivot dimensions. */
const portugueseLabels = {
    'Constrained': 'Restrito',
    'Unconstrained': 'Irrestrito',
    'Gap vs Unconstrained': 'Diferença em relação ao irrestrito',
    'Stock': 'Estoque',
    'Production': 'Produção',
    'Inbound': 'Recebimentos',
    'Direct Demand': 'Demanda direta',
    'Indirect Demand': 'Demanda indireta',
    'Direct demand': 'Demanda direta',
    'Indirect demand': 'Demanda indireta',
    'Quantity': 'Quantidade',
};
/** Unknown values are preserved because they may be customer-defined data. */
export function localizeProductionPivotLabel(value, locale) {
    return locale === 'pt-BR' ? portugueseLabels[value] ?? value : value;
}
/** Produce display rows without mutating source dimensions or numerical values. */
export function localizeProductionPivotRows(rows, locale) {
    return rows.map((row) => ({
        ...row,
        planVersion: localizeProductionPivotLabel(row.planVersion, locale),
        series: localizeProductionPivotLabel(row.series, locale),
    }));
}
const dimensionLabels = {
    planVersion: ['Constrained', 'Unconstrained', 'Gap vs Unconstrained'],
    series: ['Stock', 'Production', 'Inbound', 'Direct Demand', 'Indirect Demand', 'Direct demand', 'Indirect demand'],
};
/** Remap saved display filters after a locale change while retaining canonical field IDs. */
export function remapProductionPivotFilter(field, operator, value, locale, rows, previousLocale = locale) {
    const normalized = (input) => input.toLocaleLowerCase('en');
    const labels = dimensionLabels[field];
    const translateExact = (input) => {
        if (typeof input !== 'string')
            return input;
        if (labels) {
            const key = labels.find((label) => normalized(localizeProductionPivotLabel(label, previousLocale)) === normalized(input));
            if (!key)
                return input;
            const localized = localizeProductionPivotLabel(key, locale);
            // Respect the capitalization actually used by each edition's current rows.
            return rows.map((row) => row[field]).find((candidate) => typeof candidate === 'string'
                && normalized(candidate) === normalized(localized)) ?? localized;
        }
        if (field === 'period' && /^\d{4}-\d{2}-\d{2} · /.test(input)) {
            const prefix = input.slice(0, 13);
            return rows.map((row) => row[field]).find((candidate) => typeof candidate === 'string'
                && candidate.startsWith(prefix)) ?? input;
        }
        return input;
    };
    if ((operator === 'in' || operator === 'not in') && Array.isArray(value)) {
        return { operator, value: value.map(translateExact) };
    }
    if ((operator === '==' || operator === '!=') && typeof value === 'string') {
        return { operator, value: translateExact(value) };
    }
    const textOperator = operator.startsWith('not ') ? operator.slice(4) : operator;
    if (labels && ['contains', 'begins with', 'ends with'].includes(textOperator) && typeof value === 'string') {
        const query = normalized(value);
        const matches = labels.filter((label) => {
            const sourceLabel = normalized(localizeProductionPivotLabel(label, previousLocale));
            if (textOperator === 'begins with')
                return sourceLabel.startsWith(query);
            if (textOperator === 'ends with')
                return sourceLabel.endsWith(query);
            return sourceLabel.includes(query);
        });
        const translatedMatches = [...new Set(matches.map((label) => {
                const target = localizeProductionPivotLabel(label, locale);
                return rows.map((row) => row[field]).find((candidate) => typeof candidate === 'string'
                    && normalized(candidate) === normalized(target)) ?? target;
            }))];
        // Fixed dimensions can never contain this sentinel; it preserves a zero-match filter.
        return { operator: operator.startsWith('not ') ? 'not in' : 'in',
            value: translatedMatches.length ? translatedMatches : ['__OPSFACTOR_NO_MATCHING_PIVOT_VALUE__'] };
    }
    return { operator, value };
}
//# sourceMappingURL=production-pivot.js.map