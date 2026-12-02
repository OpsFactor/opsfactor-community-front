/** Known backend status values; unrecognized extensions are preserved. */
const materialStatusMessageKeys: Readonly<Record<string, string>> = {
  'Not Launched': 'notLaunched', New: 'new', Regular: 'regular', Discontinued: 'discontinued',
};

/** Resolve a display label without changing the canonical status value. */
export function materialStatusLabel(status: string, translate: (key: string) => string): string {
  const key = materialStatusMessageKeys[status];
  return key ? translate(key) : status;
}
