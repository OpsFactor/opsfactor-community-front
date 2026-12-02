/** Unknown values are preserved because they may be customer-defined data. */
export declare function localizeProductionPivotLabel(value: string, locale: string): string;
/** Produce display rows without mutating source dimensions or numerical values. */
export declare function localizeProductionPivotRows<T extends {
    planVersion: string;
    series: string;
}>(rows: readonly T[], locale: string): T[];
/** Remap saved display filters after a locale change while retaining canonical field IDs. */
export declare function remapProductionPivotFilter(field: string, operator: string, value: unknown, locale: string, rows: readonly Record<string, unknown>[], previousLocale?: string): {
    operator: string;
    value: unknown;
};
//# sourceMappingURL=production-pivot.d.ts.map