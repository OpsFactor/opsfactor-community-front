import type { OpsFactorEdition } from './runtime-info.types.js';
/** Startup can fail before Vue mounts or the backend supplies its locale. */
export declare function bootstrapFailureMessages(locale: string | null | undefined, edition: OpsFactorEdition): {
    heading: string;
    description: string;
    generic: string;
};
/**
 * Renders a readable startup boundary when the host cannot validate its
 * backend before Vue mounts. Keeping this in the Community-owned core gives
 * both editions the same safe failure mode instead of a blank application.
 */
export declare function renderBootstrapFailure(error: unknown, edition: OpsFactorEdition): void;
//# sourceMappingURL=render-bootstrap-failure.d.ts.map