/**
 * Resolve fixed key figures and their optional plan suffix for presentation.
 * Unrecognized strings remain unchanged, including customer-defined figures.
 */
export declare function localizePlanningBookKeyFigure(value: string, locale: string): string;
/**
 * Match canonical and Portuguese labels so a saved text filter remains valid
 * when the interface language changes. Unknown customer labels remain literal.
 */
export declare function matchesPlanningBookKeyFigureFilter(value: string, filterText: string, option: string): boolean;
//# sourceMappingURL=planning-book-key-figure-labels.d.ts.map