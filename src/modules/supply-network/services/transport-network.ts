/** The list order is also the keyboard order in the register. Keys are immutable during edits. */
export const fields = {
  lanes: ['originId', 'destinationId', 'active', 'leadTimeDays'],
  legs: ['legId', 'originId', 'destinationId', 'mode', 'transitDays'],
  alternatives: ['originId', 'destinationId', 'alternativeNumber', 'primaryMode', 'active', 'leadTimeDays', 'capacityPerPeriod', 'tripCapacity'],
  steps: ['originId', 'destinationId', 'alternativeNumber', 'sequence', 'legId', 'transferDays'],
  materials: ['originId', 'destinationId', 'materialId'],
  versions: ['versionId', 'includeUnspecified'],
  overrides: ['versionId', 'originId', 'destinationId', 'active', 'materialPolicy'],
  switches: ['versionId', 'originId', 'destinationId', 'alternativeNumber', 'active'],
  preview: ['versionId', 'originId', 'destinationId', 'alternativeNumber'],
};

export type Section = keyof typeof fields;
export type Row = Record<string, string | number | boolean | null | undefined>;
export type Config = Partial<Record<Exclude<Section, 'preview'>, Row[]>>;
export type Option = { id: string; description?: string | null };
export type Catalogs = Partial<Record<'locations' | 'materials' | 'versions', Option[]>>;
export const quoteFields = ['capacityPerPeriod', 'tripCapacity', 'active', 'alternativeNumber', 'primaryMode', 'leadTimeDays'];
export const keySize: Record<Section, number> = {
  lanes: 2, legs: 1, alternatives: 3, steps: 4, materials: 3,
  versions: 1, overrides: 3, switches: 4, preview: 0,
};
export const modes = ['Road', 'Rail', 'Maritime', 'River', 'Air', 'Pipeline'];
export const policies = ['ALL', 'LANE', 'VERSION'];
export const flags = ['active', 'includeUnspecified'];
const integers = ['alternativeNumber', 'sequence'];
export const numbers = [...integers, 'capacityPerPeriod', 'tripCapacity', 'transitDays', 'transferDays', 'leadTimeDays'];

export function optional(section: Section, field: string): boolean {

  return ['capacityPerPeriod', 'tripCapacity', 'transferDays', 'leadTimeDays'].includes(field)
    || (section === 'preview' && ['alternativeNumber'].includes(field));

}

/** Submit only this editor's fields, preserving explicit zeroes and false flags. */
export function prepareRow(section: Section, draft: Row): Row {

  const row: Row = {};
  for (const field of fields[section]) {
    const value = String(draft[field] ?? '').trim();
    if (value === '') {
      if (!optional(section, field)) throw new Error(field);
      row[field] = null;
    } else if (numbers.includes(field)) {
      const numeric = Number(value.replace(',', '.'));
      if (!Number.isFinite(numeric) || numeric < 0 || (field === 'tripCapacity' && numeric === 0)
        || (integers.includes(field) && (!Number.isSafeInteger(numeric) || numeric < 1))) throw new Error(field);
      row[field] = numeric;
    } else if (flags.includes(field)) {
      if (!['true', 'false'].includes(value)) throw new Error(field);
      row[field] = value === 'true';
    } else {
      row[field] = value;
    }
  }
  return row;

}

/** Build all steps at once so the server can validate the complete directed path. */
export function prepareSteps(route: Row, steps: Row[]): Row[] {

  return steps.map(step => prepareRow('steps', { ...step, originId: route.originId, destinationId: route.destinationId,
    alternativeNumber: route.alternativeNumber }));

}
