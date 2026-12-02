/** Preserve each Perspective filter while adapting operators and operands for new display values. */
export function remapPivotFilters(
  filters: unknown,
  mapFilter: (field: string, operator: string, value: unknown) => { field?: string; operator: string; value: unknown },
): unknown {
  if (!Array.isArray(filters)) return filters;
  return filters.map((filter) => {
    if (!Array.isArray(filter) || filter.length < 2 || typeof filter[0] !== 'string' || typeof filter[1] !== 'string') return filter;
    const copy = [...filter];
    const mapped = mapFilter(filter[0], filter[1], filter[2]);
    copy[0] = mapped.field ?? copy[0];
    copy[1] = mapped.operator;
    if (filter.length >= 3) copy[2] = mapped.value;
    return copy;
  });
}
