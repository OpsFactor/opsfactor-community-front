/** Traduz apenas as oito colunas fixas; os IDs de indicadores adicionais são preservados. */
export function localizeDemandPlanTemplate(rows, locale) {
    if (locale !== 'pt-BR')
        return rows;
    const english = ['Location Id', 'Product Id', 'Date (represents the end of each period : month/week/day)',
        'Unit of Measure Id', 'Baseline Quantity', 'New Products Quantity', 'Uplift Quantity', 'Adjustment Quantity'];
    const portuguese = ['Código da localidade', 'Código do material', 'Data (fim de cada período: mês/semana/dia)',
        'Código da unidade de medida', 'Quantidade de base', 'Quantidade de novos materiais', 'Quantidade de incremento', 'Quantidade de ajuste'];
    if (rows.length !== 1 || english.some((header, index) => rows[0]?.[index] !== header)) {
        throw new Error('Demand Plan template header does not match its canonical layout.');
    }
    return [[...portuguese, ...rows[0].slice(english.length)]];
}
//# sourceMappingURL=demand-plan-template.js.map