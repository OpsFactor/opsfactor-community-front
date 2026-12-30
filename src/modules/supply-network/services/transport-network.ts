/**
 * Field order also determines tab order. Key fields stay locked while editing.
 */
export const fields = {
  lanes: ['originId', 'destinationId', 'active', 'leadTimeDays'],
  versions: ['versionId', 'includeUnspecified'],
  overrides: ['versionId', 'originId', 'destinationId', 'active'],
};

export type Section = keyof typeof fields;
export type Row = Record<string, string | number | boolean | null | undefined>;
export type Config = Partial<Record<Section, Row[]>>;
export type Option = { id: string; description?: string | null };
export type Catalogs = Partial<Record<'locations' | 'versions', Option[]>>;
export const keySize: Record<Section, number> = { lanes: 2, versions: 1, overrides: 3 };
export const flags = ['active', 'includeUnspecified'];

/** Submit only this register's fields. Preserve explicit zeroes and false flags. */
export function prepareRow(section: Section, draft: Row): Row {

  const row: Row = {};
  for (const field of fields[section]) {
    const value = String(draft[field] ?? '').trim();
    if (field === 'leadTimeDays') {
      const days = value === '' ? null : Number(value.replace(',', '.'));
      if (days !== null && (!Number.isFinite(days) || days < 0)) throw new Error(field);
      row[field] = days;
    } else if (flags.includes(field)) {
      if (!['true', 'false'].includes(value)) throw new Error(field);
      row[field] = value === 'true';
    } else {
      if (!value) throw new Error(field);
      row[field] = value;
    }
  }
  return row;

}
