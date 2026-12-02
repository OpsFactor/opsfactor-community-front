import { resolvePlanningBookPeriodFromField as m } from "./index9.js";
function p(e) {
  var i;
  return !e.dataColumn || e.enableCellEdit === !1 || ((i = e.cellClass) == null ? void 0 : i.split(/\s+/).includes("pastPeriods")) === !0 || e.field === "Average Historical Sales";
}
function y(e, i) {
  const o = e.columnDefs.find((t) => t.field === i || t.name === i);
  if (!o || p(o))
    throw new Error("This Planning Book column is read-only.");
  const n = m(e, i);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(n))
    throw new Error("A Planning Book update requires a calendar date.");
  return n;
}
function P(e) {
  if (e == null) return;
  const i = String(e).trim();
  return i.length > 0 ? i : void 0;
}
function a(e, i, o) {
  return i.reduce((n, t) => {
    if (t.dimension !== o) return n;
    const r = P(e[t.field]);
    return r && (n[t.field] = r), n;
  }, {});
}
function f(e) {
  return Object.keys(e).sort().map((i) => `${i}:${e[i]}`).join("|");
}
function v(e, i, o, n, t, r) {
  var c;
  const l = r.forDetails ? m(e, o) : y(e, o);
  if (r.forDetails && !/^\d{4}-\d{2}-\d{2}$/.test(l))
    throw new Error("Planning Book details require a calendar date.");
  const d = e.columnDefs.filter((u) => !u.dataColumn && u.field !== "keyFigure"), s = a(i, d, "location"), I = a(i, d, "material");
  return {
    planId: r.planId,
    ...(c = r.detailMaterialIds) != null && c.length ? { detailMaterialIds: r.detailMaterialIds } : {},
    referencePlanId: r.referencePlanId ?? void 0,
    viewType: e.viewType,
    viewName: r.viewName,
    locationId: r.locationId ?? s.locationId ?? i.locationId ?? void 0,
    locationDescriptionCols: s,
    materialDescriptionCols: I,
    keyFigure: i.keyFigure,
    period: l,
    uom: e.uom,
    oldValue: t,
    newValue: n
  };
}
function C(e, i) {
  const o = i.isPrimaryKeyFigureRow ? i.rowKey : i.parentRowKey;
  if (!o) return [];
  const n = /* @__PURE__ */ new Set();
  for (const t of e)
    t.materialId && t.ancestorKeys.includes(o) && (!i.locationId || t.locationId === i.locationId) && n.add(t.materialId);
  return [...n];
}
function k(e, i) {
  const o = a(i, e.columnDefs, "location");
  return D({
    viewName: e.viewName,
    locationId: o.locationId ?? i.locationId,
    locationDescriptionCols: o,
    materialDescriptionCols: a(i, e.columnDefs, "material"),
    keyFigure: i.keyFigure,
    period: ""
  });
}
function D(e) {
  return [
    e.viewName,
    e.locationId ?? "",
    e.keyFigure,
    e.period,
    f(e.locationDescriptionCols),
    f(e.materialDescriptionCols)
  ].join("::");
}
export {
  k as buildPlanningBookRowScopeKey,
  v as buildPlanningBookSelectedCellDto,
  D as buildPlanningBookSelectedCellKey,
  C as collectPlanningBookGroupMaterialIds,
  p as isPlanningBookReadOnlyColumn,
  y as resolvePlanningBookEditablePeriod
};
