import { defineComponent as sn, computed as r, ref as y, watch as N, reactive as dn, nextTick as O, onMounted as un, onBeforeUnmount as cn, openBlock as S, createElementBlock as P, withModifiers as fn, normalizeStyle as se, normalizeClass as g, toDisplayString as F, unref as f, createCommentVNode as V, createElementVNode as c, renderSlot as de, withDirectives as gn, Fragment as pn, renderList as hn, vModelSelect as mn, createBlock as bn } from "vue";
import { useI18n as vn } from "vue-i18n";
import { useLocalizedGrid as yn } from "./index26.js";
import { planningBookColumnMessageKeys as ue, planningBookViewMessageKeys as ce } from "./index27.js";
import { localizePlanningBookKeyFigure as fe, matchesPlanningBookKeyFigureFilter as Cn } from "./index15.js";
import { parseLocalizedNumber as xn } from "@opsfactor/front-core";
import { AgGridVue as kn } from "ag-grid-vue3";
import { ModuleRegistry as wn, AllCommunityModule as Sn } from "ag-grid-community";
import Fn from "./index4.js";
import { applyPendingPlanningBookEdits as Pn, createDemandPlanningBookConflictFinder as En } from "./index14.js";
import { buildPlanningBookSelectedCellDto as _n, isPlanningBookReadOnlyColumn as ge, collectPlanningBookGroupMaterialIds as pe } from "./index13.js";
import { normalizePlanningBook as Bn, selectPlanningBookSubtotalContributors as Dn, aggregatePlanningBookSubtotalField as Rn } from "./index9.js";
const Mn = {
  key: 0,
  role: "alert",
  class: "px-3 py-2 text-sm text-red-600"
}, In = { class: "flex flex-wrap items-center justify-between gap-3" }, Kn = { key: 1 }, Nn = { class: "flex flex-wrap items-center justify-end gap-2" }, On = ["value"], Vn = { class: "ofx-ag-grid ag-theme-quartz ofx-planning-book-grid min-h-0 flex-1" }, Ln = 30, Tn = 32, L = "__comparisonPlanId__", Qn = /* @__PURE__ */ sn({
  __name: "LegacyPlanningBookGrid",
  props: {
    planningBook: {},
    height: {},
    mode: { default: "generic" },
    pendingEditCount: { default: 0 },
    isSaving: { type: Boolean, default: !1 },
    orderedFields: { default: () => [] },
    pinnedFields: { default: () => [] },
    planIdColumn: {},
    pendingEdits: { default: () => [] },
    detailsEnabled: { type: Boolean, default: !1 },
    themeMode: { default: "light" },
    isCellEditable: {}
  },
  emits: ["edit", "unavailable-edit", "request-details", "request-edit"],
  setup(he, { emit: me }) {
    wn.registerModules([Sn]);
    const a = he, R = me, s = r(() => a.themeMode === "light"), { locale: B, t: C } = vn(), T = y(!1), d = y(null), { gridLocale: X, localeText: be, initialState: ve, restoringState: ye, editingStopped: Ce, restored: xe } = yn(d, B);
    N(B, () => {
      var e, n;
      (e = d.value) != null && e.getEditingCells().length || (n = d.value) == null || n.refreshCells({ force: !0 });
    });
    function ke() {
      O(() => {
        var e;
        return (e = d.value) == null ? void 0 : e.refreshCells({ force: !0 });
      }), Ce();
    }
    const M = y(null), U = y(null), b = dn({}), v = y(""), D = y([]), x = y(null), Y = y(!1), I = y(!1), we = ["Constrained Plan", "Unconstrained Plan", "Working Plan"], Se = /* @__PURE__ */ new Set([
      "Planned Inbound",
      "Planned Production",
      "Production Orders"
    ]), Fe = /* @__PURE__ */ new Set([
      "Indirect Demand"
    ]), z = /* @__PURE__ */ new Set([
      "Initial Physical Stock",
      "Initial Free Stock",
      "Initial Blocked Stock"
    ]), A = /* @__PURE__ */ new Set([
      "Projected Physical Stock",
      "Stock Committed to Shipments",
      "Blocked Stock"
    ]), W = /* @__PURE__ */ new Set([
      "Committed Stock Outbound",
      "Blocked Stock Release",
      "In Transit Inbound",
      "Shipments in Picking to Receive",
      "Projected Shipment Outbound",
      "Outbound Orders",
      "Inbound Orders"
    ]), p = r(() => {
      const e = Bn(a.planningBook);
      return a.mode === "demand" && Pn(a.planningBook, e.rows, a.pendingEdits), e;
    }), Pe = r(() => En(
      a.planningBook,
      a.pendingEdits,
      p.value.rows
    )), J = r(() => {
      const e = new Map(a.planningBook.columnDefs.map((i) => [i.field, i])), n = a.orderedFields.map((i) => e.get(i)).filter((i) => !!i), t = new Set(n.map((i) => i.field)), l = [
        ...n,
        ...a.planningBook.columnDefs.filter((i) => !t.has(i.field))
      ], o = l.findIndex((i) => i.field === "keyFigure");
      return a.planIdColumn && o !== -1 && l.splice(o, 0, {
        field: L,
        name: a.planIdColumn.label,
        enableCellEdit: !1
      }), l;
    }), Q = r(() => /* @__PURE__ */ new Set([
      ...a.planningBook.columnDefs.filter((e) => e.pinnedLeft).map((e) => e.field),
      ...a.pinnedFields
    ]));
    N(
      p,
      (e) => {
        const n = new Set(e.rows.map((t) => t.rowKey));
        if (Object.keys(b).forEach((t) => {
          n.has(t) || delete b[t];
        }), !Y.value) {
          e.rows.forEach((t) => {
            t.hasChildren && t.isPrimaryKeyFigureRow && (b[t.rowKey] = !1);
          }), Y.value = !0;
          return;
        }
        e.rows.forEach((t) => {
          t.hasChildren && t.isPrimaryKeyFigureRow && b[t.rowKey] == null && (b[t.rowKey] = !1);
        });
      },
      { immediate: !0 }
    ), N(
      () => a.planningBook.keyFigures,
      (e) => {
        if (!e.length) {
          v.value = "";
          return;
        }
        e.includes(v.value) || (v.value = e[0]);
      },
      { immediate: !0, deep: !0 }
    );
    const Ee = r(
      () => p.value.rows.filter((e) => e.ancestorKeys.every((n) => b[n] !== !1))
    ), $ = r(() => I.value ? p.value.rows : Ee.value);
    N(
      $,
      async (e) => {
        if (!d.value) {
          D.value = e;
          return;
        }
        await O(), _();
      },
      { immediate: !0 }
    );
    function H(e) {
      var n;
      return !!(e.dataColumn || (n = e.cellFilter) != null && n.includes("customFormatNumber"));
    }
    function E(e) {
      return e.cellClass === "pastPeriods" || e.field === "Average Historical Sales";
    }
    function G(e) {
      const n = typeof e == "number" ? e : Number(e ?? Number.NaN);
      return Number.isFinite(n) ? n.toLocaleString(B.value, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }) : "";
    }
    function _e(e, n, t) {
      var l;
      return (l = e == null ? void 0 : e.unavailableReasons) != null && l[n] ? "N/A" : G(t);
    }
    function Be(e, n) {
      return xn(e, X.value, n);
    }
    function j(e, n, t) {
      var h, m, w, K;
      if (a.mode === "supply") {
        const re = String(e.keyFigure ?? "");
        if (!/^(Planned Inbound|Planned Production)(-Working Plan| \(Working Plan\))?$/.test(re) && !(a.isCellEditable && re === "Stock-Working Plan")) return !1;
      }
      if ((h = e.unavailableReasons) != null && h[n]) return !1;
      const l = (m = e.lockedCells) == null ? void 0 : m[n], i = (((w = e.additionalClasses) == null ? void 0 : w[n]) ?? []).includes("crosshatch"), u = String(e.editMode ?? "noEdit");
      return a.isSaving || l || i || ge(t) || u !== "cellEdit" && u !== "detailOrCellEdit" ? !1 : ((K = a.isCellEditable) == null ? void 0 : K.call(a, e, n, t)) ?? !0;
    }
    function De(e, n, t) {
      var i, u, h, m;
      const l = {}, o = ((i = e.additionalClasses) == null ? void 0 : i[n]) ?? [];
      return t.dataColumn && (l.justifyContent = "flex-end", l.textAlign = "right", l.fontVariantNumeric = "tabular-nums"), (u = e.unavailableReasons) != null && u[n] && (l.background = s.value ? "linear-gradient(180deg, rgba(227, 102, 102, 0.16), rgba(255, 239, 239, 0.9))" : "linear-gradient(180deg, rgba(227, 102, 102, 0.18), rgba(102, 35, 45, 0.2))", l.color = s.value ? "rgba(132, 38, 50, 0.96)" : "rgba(255, 213, 219, 0.94)", l.fontWeight = "600"), o.includes("crosshatch") && (l.background = s.value ? "repeating-linear-gradient(135deg, rgba(148,163,184,0.18), rgba(148,163,184,0.18) 7px, rgba(226,232,240,0.55) 7px, rgba(226,232,240,0.55) 14px)" : "repeating-linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.06) 7px, rgba(255,255,255,0.02) 7px, rgba(255,255,255,0.02) 14px)", l.color = s.value ? "rgba(82,97,121,0.92)" : "rgba(206,216,238,0.72)"), (h = e.updatedCells) != null && h[n] && (l.background = s.value ? "linear-gradient(180deg, rgba(31, 135, 93, 0.14), rgba(226, 247, 239, 0.82))" : "linear-gradient(180deg, rgba(68, 204, 153, 0.18), rgba(27, 76, 61, 0.18))", l.boxShadow = s.value ? "inset 0 0 0 1px rgba(31, 135, 93, 0.22)" : "inset 0 0 0 1px rgba(68, 204, 153, 0.28)"), (m = e.lockedCells) != null && m[n] && (l.background = s.value ? "linear-gradient(180deg, rgba(211, 155, 42, 0.15), rgba(255, 248, 230, 0.9))" : "linear-gradient(180deg, rgba(238, 173, 68, 0.15), rgba(122, 82, 23, 0.16))", l.color = s.value ? "rgba(95, 67, 18, 0.96)" : "rgba(255, 235, 204, 0.9)"), Object.keys(l).length > 0 ? l : void 0;
    }
    function Re(e, n) {
      var t, l, o, i;
      return ((t = e.unavailableReasons) == null ? void 0 : t[n]) ?? ((l = e.lockedCells) == null ? void 0 : l[n]) ?? ((o = e.updatedCells) == null ? void 0 : o[n]) ?? ((i = e.toolTips) == null ? void 0 : i[n]) ?? void 0;
    }
    function Me(e, n) {
      var l, o, i;
      const t = [
        "ofx-ag-grid-body-cell",
        e.dataColumn ? "is-right" : "is-left"
      ];
      return e.field === "keyFigure" && t.push("ofx-planning-book-key-figure-column"), (l = n.data) != null && l.isPrimaryKeyFigureRow && !e.dataColumn && t.push("ofx-planning-book-primary-row"), !((o = n.data) != null && o.isPrimaryKeyFigureRow) && e.field === "keyFigure" && t.push("ofx-planning-book-secondary-key-figure"), E(e) && t.push("ofx-planning-book-past-period"), (i = n.data) != null && i.isDetailedRow && t.push("ofx-planning-book-detailed-row"), n.node.rowPinned === "bottom" && t.push("ofx-planning-book-subtotal-row"), t;
    }
    function Ie(e) {
      var t;
      const n = ["ofx-ag-grid-body-cell", "is-center", "ofx-planning-book-hierarchy-column"];
      return (t = e.data) != null && t.isDetailedRow && n.push("ofx-planning-book-detailed-row"), e.node.rowPinned === "bottom" && n.push("ofx-planning-book-subtotal-row"), n;
    }
    function Ke() {
      const e = {
        rowKey: "__subtotal__",
        ancestorKeys: [],
        level: 0,
        treeDepth: 0,
        rowOrder: -1,
        hasChildren: !1,
        keyFigure: v.value,
        groupLabel: "Subtotal",
        isPrimaryKeyFigureRow: !0,
        isDetailedRow: !1,
        hierarchyVariant: "group-total",
        uom: a.planningBook.uom,
        editMode: "noEdit"
      };
      p.value.descriptorFields.forEach((t) => {
        e[t] = "";
      });
      const n = Dn(
        p.value.rows,
        D.value,
        v.value,
        !I.value
      );
      return p.value.periodFields.forEach((t) => {
        const l = Rn(
          a.planningBook,
          v.value,
          n,
          t
        );
        e[t] = l.value, l.unavailableReason && (e.unavailableReasons ?? (e.unavailableReasons = {}), e.unavailableReasons[t] = l.unavailableReason);
      }), e;
    }
    const Ne = r(() => v.value ? [Ke()] : []), Oe = r(() => a.height == null ? "100%" : typeof a.height == "number" ? `${a.height}px` : a.height), Ve = r(() => s.value ? "bg-[color:var(--ofx-surface)]" : "bg-[linear-gradient(180deg,rgb(17_24_40_/_0.98),rgb(9_13_23_/_0.99))]"), Le = r(() => s.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-elevated)]" : "border-white/6"), Te = r(() => s.value ? "text-[color:var(--ofx-text-subtle)]" : "text-white/42"), q = r(() => s.value ? "bg-[color:var(--ofx-border-strong)]" : "bg-white/18"), ze = r(() => s.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface)] text-[color:var(--ofx-text-muted)]" : "border-white/10 bg-white/[0.04] text-white/74"), Ae = r(() => s.value ? "text-[color:var(--ofx-text-subtle)]" : "text-white/48"), We = r(() => s.value ? "bg-transparent text-xs font-medium text-[color:var(--ofx-text)] outline-none" : "bg-transparent text-xs font-medium text-white outline-none"), $e = r(() => s.value ? "bg-white" : "bg-[rgb(11_17_29)]"), He = r(() => s.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-overlay)]" : "border-white/12 bg-[rgb(10_16_29_/_0.98)]"), Ge = r(() => s.value ? "text-[color:var(--ofx-text)] hover:bg-[color:var(--ofx-surface-elevated)]" : "text-white/88 hover:bg-white/[0.06]");
    function je(e) {
      b[e] = !b[e], O().then(() => {
        _(), Z();
      });
    }
    function _() {
      if (!d.value) {
        D.value = $.value;
        return;
      }
      const e = [];
      d.value.forEachNodeAfterFilterAndSort((n) => {
        n.rowPinned || !n.data || e.push(n.data);
      }), D.value = e;
    }
    function Z() {
      if (!d.value) return;
      const e = J.value.filter((n) => !n.dataColumn).map((n) => n.field);
      if (e.length)
        try {
          d.value.autoSizeColumns(["__hierarchy__", ...e], !0);
        } catch {
        }
    }
    function ee(e) {
      return e.dataColumn ? E(e) ? 112 : 124 : e.field === "uom" ? 58 : e.field === L ? 96 : e.field === "keyFigure" ? 156 : e.field.endsWith("Description") ? 164 : e.field.endsWith("Id") ? 138 : Q.value.has(e.field) ? 78 : 104;
    }
    const qe = r(() => [
      {
        colId: "__hierarchy__",
        field: "hierarchyVariant",
        headerName: "",
        width: 46,
        minWidth: 46,
        maxWidth: 46,
        pinned: "left",
        sortable: !1,
        filter: !1,
        resizable: !1,
        lockPinned: !0,
        editable: !1,
        cellRenderer: "planningBookTreeCellRenderer",
        headerClass: ["ofx-ag-grid-header-cell", "ofx-planning-book-hierarchy-header"],
        cellClass: Ie
      },
      ...J.value.map((e) => ({
        colId: e.field,
        field: e.field,
        valueGetter: e.field === L ? ({ data: n }) => {
          var t;
          return n ? (t = a.planIdColumn) == null ? void 0 : t.getPlanId(n.keyFigure) : void 0;
        } : void 0,
        headerName: ue[`${e.field}\0${e.name}`] ? C(ue[`${e.field}\0${e.name}`]) : e.name,
        minWidth: ee(e),
        width: ee(e),
        pinned: Q.value.has(e.field === L ? "keyFigure" : e.field) ? "left" : void 0,
        sortable: e.enableSorting !== !1,
        filter: e.enableFiltering === !1 ? !1 : H(e) ? "agNumberColumnFilter" : "agTextColumnFilter",
        // Match both stable backend identifiers and translated text after a locale change.
        filterParams: e.field === "keyFigure" ? {
          textMatcher: ({ value: n, filterText: t, filterOption: l }) => t !== null && l != null && Cn(String(n ?? ""), t, l)
        } : void 0,
        cellDataType: H(e) ? !1 : void 0,
        resizable: !0,
        lockPinned: !1,
        editable: (n) => n.node.rowPinned || !n.data ? !1 : j(n.data, e.field, e) && !le(n.data, e.field),
        valueFormatter: H(e) ? (n) => _e(
          n.data,
          e.field,
          n.value
        ) : e.field === "keyFigure" ? (n) => fe(String(n.value ?? ""), B.value) : void 0,
        cellStyle: (n) => n.node.rowPinned || !n.data ? void 0 : De(n.data, e.field, e),
        tooltipValueGetter: (n) => {
          var t;
          return (t = n.node) != null && t.rowPinned ? void 0 : Re(n.data, e.field);
        },
        headerClass: e.dataColumn ? ["ofx-ag-grid-header-cell", "is-right"] : ["ofx-ag-grid-header-cell"],
        cellClass: (n) => Me(e, n)
      }))
    ]), Xe = r(() => ({
      initialState: ve.value,
      rowHeight: Ln,
      headerHeight: Tn,
      enableCellTextSelection: !0,
      suppressRowClickSelection: !0,
      suppressContextMenu: !0,
      suppressCellFocus: !1,
      animateRows: !1,
      tooltipShowDelay: 150,
      tooltipMouseTrack: !0,
      stopEditingWhenCellsLoseFocus: !0,
      alwaysShowHorizontalScroll: !0,
      columnMenu: "new",
      defaultColDef: {
        suppressMovable: !1
      },
      context: {
        toggleRow: je,
        isRowExpanded: (e) => e ? b[e] !== !1 : !0
      }
    }));
    function Ue(e) {
      d.value = e.api, I.value = e.api.isAnyFilterPresent(), _();
    }
    function Ye(e) {
      ye.value || Z(), xe(), _();
    }
    function Je(e) {
      var n;
      I.value = ((n = d.value) == null ? void 0 : n.isAnyFilterPresent()) ?? !1, _();
    }
    function Qe(e) {
      _();
    }
    function k() {
      x.value = null;
    }
    function ne(e) {
      const n = String(e.editMode ?? "noEdit");
      return (n === "detailOrCellEdit" || n === "detailDisaggregatedOnly") && !!e.materialId || n === "detailAggregatedDisaggregated";
    }
    function te(e) {
      return we.reduce((n, t) => n.endsWith(`-${t}`) ? n.slice(0, -t.length - 1) : n.endsWith(` (${t})`) ? n.slice(0, -t.length - 3) : n, e);
    }
    function Ze(e, n) {
      var l;
      const t = te(String(e.keyFigure ?? ""));
      if ((z.has(t) || A.has(t) || W.has(t)) && !e.materialId && !pe(p.value.rows, e).length)
        return !1;
      if (z.has(t)) {
        const o = a.planningBook.columnDefs.find((i) => i.dataColumn && !E(i));
        return (o == null ? void 0 : o.field) === n.field;
      }
      if (A.has(t)) {
        const o = a.planningBook.columnDefs.filter((u) => u.dataColumn), i = o.findIndex((u) => !E(u));
        return !E(n) || i > 0 && ((l = o[i - 1]) == null ? void 0 : l.field) === n.field;
      }
      return W.has(t) ? !E(n) : Fe.has(t) ? !0 : Se.has(t) ? !!e.materialId : ne(e);
    }
    function en(e, n) {
      if (!a.detailsEnabled || e.rowKey === "__subtotal__" || a.mode === "supply" && String(e.keyFigure ?? "").endsWith(" (Reference Plan)") || !p.value.periodFields.includes(n)) return !1;
      const t = a.planningBook.columnDefs.find((l) => l.field === n);
      return a.mode === "demand" && (!t || ge(t)) ? !1 : a.mode === "supply" ? !!(t && Ze(e, t)) : ne(e);
    }
    function nn(e) {
      var w;
      const n = String(e.colDef.field ?? ""), t = e.data, l = e.event instanceof MouseEvent ? e.event : null;
      if (l == null || l.preventDefault(), l == null || l.stopPropagation(), !t || !en(t, n)) {
        k();
        return;
      }
      const o = (w = M.value) == null ? void 0 : w.getBoundingClientRect();
      if (!o || !l) return;
      const i = 172, u = 52, h = Math.min(Math.max(l.clientX - o.left, 12), Math.max(o.width - i - 12, 12)), m = Math.min(Math.max(l.clientY - o.top, 12), Math.max(o.height - u - 12, 12));
      x.value = {
        x: h,
        y: m,
        row: t,
        field: n
      };
    }
    function tn(e) {
      var o;
      const n = e.data, t = String(e.colDef.field ?? ""), l = (o = n == null ? void 0 : n.unavailableReasons) == null ? void 0 : o[t];
      l && R("unavailable-edit", { reason: l });
    }
    function le(e, n) {
      if (a.mode !== "demand" || !a.pendingEdits.length) return !1;
      const t = Number(e[n] ?? 0), l = _n(
        a.planningBook,
        e,
        n,
        t,
        t,
        { planId: "", viewName: a.planningBook.viewName }
      );
      return Pe.value(l).length > 0;
    }
    function ae(e, n, t) {
      const l = a.planningBook.columnDefs.find((o) => o.field === n);
      !e || !(l != null && l.dataColumn) || !j(e, n, l) || !le(e, n) || R("request-edit", {
        row: e,
        field: n,
        resumeEditing: async () => {
          var i, u;
          await O();
          const o = (i = d.value) == null ? void 0 : i.getRowNode(e.rowKey);
          (o == null ? void 0 : o.rowIndex) != null && ((u = d.value) == null || u.startEditingCell({ rowIndex: o.rowIndex, colKey: n, key: t }));
        }
      });
    }
    function ln(e) {
      e.node.rowPinned || ae(e.data, String(e.colDef.field ?? ""));
    }
    function an(e) {
      const n = e.event;
      !(n instanceof KeyboardEvent) || e.node.rowPinned || n.ctrlKey || n.metaKey || n.altKey || n.target instanceof Element && n.target.closest('input, textarea, [contenteditable="true"]') || (n.key === "Enter" || n.key === "F2" || n.key === "Backspace" || n.key === "Delete" || n.key.length === 1) && ae(e.data, String(e.colDef.field ?? ""), n.key);
    }
    function on() {
      if (!x.value) return;
      const { row: e, field: n } = x.value, t = te(e.keyFigure), o = a.mode === "supply" && (z.has(t) || A.has(t) || W.has(t)) && !e.materialId ? pe(p.value.rows, e) : void 0;
      R("request-details", { row: e, field: n, detailMaterialIds: o }), k();
    }
    function rn(e) {
      var i, u, h, m, w;
      const n = String(e.colDef.field ?? ""), t = typeof e.oldValue == "number" ? e.oldValue : typeof e.oldValue == "string" && e.oldValue.trim() ? Number(e.oldValue.replace(/,/g, "")) : Number.NaN, l = Be(e.newValue, t), o = a.planningBook.columnDefs.find((K) => K.field === n);
      if (!o || !j(e.data, n, o)) {
        e.data[n] = e.oldValue, (i = d.value) == null || i.refreshCells({ columns: [n], force: !0 });
        return;
      }
      if (Number.isNaN(l)) {
        T.value = !0, e.data[n] = t, (u = d.value) == null || u.refreshCells({ columns: [n], force: !0 });
        return;
      }
      if (T.value = !1, n.length !== 0) {
        if (t === l) {
          e.data[n] = t, (h = d.value) == null || h.refreshCells({ columns: [n], force: !0 });
          return;
        }
        a.mode === "demand" ? e.data[n] = t : (e.data[n] = l, (m = e.data).updatedCells ?? (m.updatedCells = {}), e.data.updatedCells[n] = `Modified cell: from ${G(t)} to ${G(l)}`), R("edit", {
          row: e.data,
          field: n,
          oldValue: t,
          newValue: l
        }), (w = d.value) == null || w.refreshCells({
          columns: [n],
          force: !0
        });
      }
    }
    function oe(e) {
      var t;
      if (!x.value) return;
      const n = e.target;
      if (!(n instanceof Node)) {
        k();
        return;
      }
      (t = U.value) != null && t.contains(n) || k();
    }
    function ie(e) {
      e.preventDefault();
    }
    return un(() => {
      var e;
      (e = M.value) == null || e.addEventListener("contextmenu", ie, !0), window.addEventListener("pointerdown", oe, !0), window.addEventListener("resize", k), window.addEventListener("scroll", k, !0);
    }), cn(() => {
      var e;
      (e = M.value) == null || e.removeEventListener("contextmenu", ie, !0), window.removeEventListener("pointerdown", oe, !0), window.removeEventListener("resize", k), window.removeEventListener("scroll", k, !0);
    }), (e, n) => (S(), P("div", {
      ref_key: "rootElement",
      ref: M,
      class: g(["relative flex min-h-0 flex-col overflow-hidden", Ve.value]),
      style: se({ height: Oe.value }),
      onContextmenu: n[1] || (n[1] = fn(() => {
      }, ["prevent"]))
    }, [
      T.value ? (S(), P("p", Mn, F(f(C)("common.invalidNumber")), 1)) : V("", !0),
      c("div", {
        class: g(["shrink-0 border-b px-3 py-2", Le.value])
      }, [
        c("div", In, [
          c("div", {
            class: g(["flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em]", Te.value])
          }, [
            de(e.$slots, "header-leading"),
            c("span", null, F(f(ce)[a.planningBook.viewType] ? f(C)(f(ce)[a.planningBook.viewType]) : a.planningBook.viewType), 1),
            c("span", {
              class: g(["h-1 w-1 rounded-full", q.value])
            }, null, 2),
            c("span", null, F(f(C)("common.rowsInView", { count: D.value.length })), 1),
            c("span", {
              class: g(["h-1 w-1 rounded-full", q.value])
            }, null, 2),
            c("span", null, F(f(C)(a.planningBook.autoSubmitChanges ? "common.automaticSave" : "common.saveInBatch")), 1),
            a.pendingEditCount ? (S(), P("span", {
              key: 0,
              class: g(["h-1 w-1 rounded-full", q.value])
            }, null, 2)) : V("", !0),
            a.pendingEditCount ? (S(), P("span", Kn, F(f(C)("common.pendingEdits", { count: a.pendingEditCount })), 1)) : V("", !0)
          ], 2),
          c("div", Nn, [
            de(e.$slots, "header-actions"),
            c("label", {
              class: g(["inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs", ze.value])
            }, [
              c("span", {
                class: g(Ae.value)
              }, F(f(C)("common.subtotal")), 3),
              gn(c("select", {
                "onUpdate:modelValue": n[0] || (n[0] = (t) => v.value = t),
                class: g(We.value)
              }, [
                (S(!0), P(pn, null, hn(a.planningBook.keyFigures, (t) => (S(), P("option", {
                  key: t,
                  value: t,
                  class: g($e.value)
                }, F(f(fe)(t, f(B))), 11, On))), 128))
              ], 2), [
                [mn, v.value]
              ])
            ], 2)
          ])
        ])
      ], 2),
      c("div", Vn, [
        (S(), bn(f(kn), {
          key: f(X),
          "locale-text": f(be),
          class: "h-full min-h-0 w-full",
          "row-data": $.value,
          "column-defs": qe.value,
          "grid-options": Xe.value,
          components: { planningBookTreeCellRenderer: Fn },
          "pinned-bottom-row-data": Ne.value,
          "get-row-id": (t) => {
            var l;
            return String(((l = t.data) == null ? void 0 : l.rowKey) ?? "");
          },
          theme: "legacy",
          onGridReady: Ue,
          onFirstDataRendered: Ye,
          onFilterChanged: Je,
          onSortChanged: Qe,
          onCellClicked: tn,
          onCellDoubleClicked: ln,
          onCellKeyDown: an,
          onCellContextMenu: nn,
          onCellValueChanged: rn,
          onCellEditingStopped: ke
        }, null, 8, ["locale-text", "row-data", "column-defs", "grid-options", "components", "pinned-bottom-row-data", "get-row-id"]))
      ]),
      x.value ? (S(), P("div", {
        key: 1,
        ref_key: "contextMenuElement",
        ref: U,
        class: g(["absolute z-20 min-w-[10.75rem] overflow-hidden rounded-[12px] border shadow-[var(--ofx-shadow-lg)] backdrop-blur-xl", He.value]),
        style: se({ left: `${x.value.x}px`, top: `${x.value.y}px` })
      }, [
        c("button", {
          type: "button",
          class: g(["flex w-full items-center px-3 py-2.5 text-left text-sm font-medium transition", Ge.value]),
          onClick: on
        }, [
          c("span", null, F(f(C)("common.showDetails")), 1)
        ], 2)
      ], 6)) : V("", !0)
    ], 38));
  }
});
export {
  Qn as default
};
