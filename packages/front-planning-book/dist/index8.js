import { defineComponent as it, computed as r, ref as y, watch as N, reactive as rt, nextTick as O, onMounted as st, onBeforeUnmount as dt, openBlock as S, createElementBlock as _, withModifiers as ut, normalizeStyle as re, normalizeClass as g, toDisplayString as F, unref as f, createCommentVNode as V, createElementVNode as c, renderSlot as se, withDirectives as ct, Fragment as ft, renderList as gt, vModelSelect as pt, createBlock as ht } from "vue";
import { useI18n as mt } from "vue-i18n";
import { useLocalizedGrid as vt } from "./index26.js";
import { planningBookColumnMessageKeys as de, planningBookViewMessageKeys as ue } from "./index27.js";
import { localizePlanningBookKeyFigure as ce, matchesPlanningBookKeyFigureFilter as bt } from "./index15.js";
import { parseLocalizedNumber as yt } from "@opsfactor/front-core";
import { AgGridVue as Ct } from "ag-grid-vue3";
import { ModuleRegistry as xt, AllCommunityModule as kt } from "ag-grid-community";
import wt from "./index4.js";
import { applyPendingPlanningBookEdits as St, createDemandPlanningBookConflictFinder as Ft } from "./index14.js";
import { buildPlanningBookSelectedCellDto as _t, isPlanningBookReadOnlyColumn as fe, collectPlanningBookGroupMaterialIds as ge } from "./index13.js";
import { normalizePlanningBook as Bt, selectPlanningBookSubtotalContributors as Et, aggregatePlanningBookSubtotalField as Pt } from "./index9.js";
const Dt = {
  key: 0,
  role: "alert",
  class: "px-3 py-2 text-sm text-red-600"
}, Rt = { class: "flex flex-wrap items-center justify-between gap-3" }, Mt = { key: 1 }, It = { class: "flex flex-wrap items-center justify-end gap-2" }, Kt = ["value"], Nt = { class: "ofx-ag-grid ag-theme-quartz ofx-planning-book-grid min-h-0 flex-1" }, Ot = 30, Vt = 32, L = "__comparisonPlanId__", Yt = /* @__PURE__ */ it({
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
  setup(pe, { emit: he }) {
    xt.registerModules([kt]);
    const a = pe, R = he, s = r(() => a.themeMode === "light"), { locale: P, t: C } = mt(), T = y(!1), d = y(null), { gridLocale: X, localeText: me, initialState: ve, restoringState: be, editingStopped: ye, restored: Ce } = vt(d, P);
    N(P, () => {
      var e, t;
      (e = d.value) != null && e.getEditingCells().length || (t = d.value) == null || t.refreshCells({ force: !0 });
    });
    function xe() {
      O(() => {
        var e;
        return (e = d.value) == null ? void 0 : e.refreshCells({ force: !0 });
      }), ye();
    }
    const M = y(null), U = y(null), v = rt({}), b = y(""), D = y([]), x = y(null), Y = y(!1), I = y(!1), ke = ["Constrained Plan", "Unconstrained Plan", "Working Plan"], we = /* @__PURE__ */ new Set([
      "Planned Inbound",
      "Planned Production",
      "Production Orders"
    ]), Se = /* @__PURE__ */ new Set([
      "Indirect Demand"
    ]), z = /* @__PURE__ */ new Set([
      "Initial Physical Stock",
      "Initial Free Stock",
      "Initial Blocked Stock"
    ]), A = /* @__PURE__ */ new Set([
      "Projected Physical Stock",
      "Stock Committed to Shipments",
      "Blocked Stock"
    ]), $ = /* @__PURE__ */ new Set([
      "Committed Stock Outbound",
      "Blocked Stock Release",
      "In Transit Inbound",
      "Shipments in Picking to Receive",
      "Projected Shipment Outbound",
      "Outbound Orders",
      "Inbound Orders"
    ]), p = r(() => {
      const e = Bt(a.planningBook);
      return a.mode === "demand" && St(a.planningBook, e.rows, a.pendingEdits), e;
    }), Fe = r(() => Ft(
      a.planningBook,
      a.pendingEdits,
      p.value.rows
    )), J = r(() => {
      const e = new Map(a.planningBook.columnDefs.map((i) => [i.field, i])), t = a.orderedFields.map((i) => e.get(i)).filter((i) => !!i), n = new Set(t.map((i) => i.field)), l = [
        ...t,
        ...a.planningBook.columnDefs.filter((i) => !n.has(i.field))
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
        const t = new Set(e.rows.map((n) => n.rowKey));
        if (Object.keys(v).forEach((n) => {
          t.has(n) || delete v[n];
        }), !Y.value) {
          e.rows.forEach((n) => {
            n.hasChildren && n.isPrimaryKeyFigureRow && (v[n.rowKey] = !1);
          }), Y.value = !0;
          return;
        }
        e.rows.forEach((n) => {
          n.hasChildren && n.isPrimaryKeyFigureRow && v[n.rowKey] == null && (v[n.rowKey] = !1);
        });
      },
      { immediate: !0 }
    ), N(
      () => a.planningBook.keyFigures,
      (e) => {
        if (!e.length) {
          b.value = "";
          return;
        }
        e.includes(b.value) || (b.value = e[0]);
      },
      { immediate: !0, deep: !0 }
    );
    const _e = r(
      () => p.value.rows.filter((e) => e.ancestorKeys.every((t) => v[t] !== !1))
    ), W = r(() => I.value ? p.value.rows : _e.value);
    N(
      W,
      async (e) => {
        if (!d.value) {
          D.value = e;
          return;
        }
        await O(), E();
      },
      { immediate: !0 }
    );
    function H(e) {
      var t;
      return !!(e.dataColumn || (t = e.cellFilter) != null && t.includes("customFormatNumber"));
    }
    function B(e) {
      return e.cellClass === "pastPeriods" || e.field === "Average Historical Sales";
    }
    function G(e) {
      const t = typeof e == "number" ? e : Number(e ?? Number.NaN);
      return Number.isFinite(t) ? t.toLocaleString(P.value, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }) : "";
    }
    function Be(e, t, n) {
      var l;
      return (l = e == null ? void 0 : e.unavailableReasons) != null && l[t] ? "N/A" : G(n);
    }
    function Ee(e, t) {
      return yt(e, X.value, t);
    }
    function j(e, t, n) {
      var h, m, w, K;
      if ((h = e.unavailableReasons) != null && h[t]) return !1;
      const l = (m = e.lockedCells) == null ? void 0 : m[t], i = (((w = e.additionalClasses) == null ? void 0 : w[t]) ?? []).includes("crosshatch"), u = String(e.editMode ?? "noEdit");
      return a.isSaving || l || i || fe(n) || u !== "cellEdit" && u !== "detailOrCellEdit" ? !1 : ((K = a.isCellEditable) == null ? void 0 : K.call(a, e, t, n)) ?? !0;
    }
    function Pe(e, t, n) {
      var i, u, h, m;
      const l = {}, o = ((i = e.additionalClasses) == null ? void 0 : i[t]) ?? [];
      return n.dataColumn && (l.justifyContent = "flex-end", l.textAlign = "right", l.fontVariantNumeric = "tabular-nums"), (u = e.unavailableReasons) != null && u[t] && (l.background = s.value ? "linear-gradient(180deg, rgba(227, 102, 102, 0.16), rgba(255, 239, 239, 0.9))" : "linear-gradient(180deg, rgba(227, 102, 102, 0.18), rgba(102, 35, 45, 0.2))", l.color = s.value ? "rgba(132, 38, 50, 0.96)" : "rgba(255, 213, 219, 0.94)", l.fontWeight = "600"), o.includes("crosshatch") && (l.background = s.value ? "repeating-linear-gradient(135deg, rgba(148,163,184,0.18), rgba(148,163,184,0.18) 7px, rgba(226,232,240,0.55) 7px, rgba(226,232,240,0.55) 14px)" : "repeating-linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.06) 7px, rgba(255,255,255,0.02) 7px, rgba(255,255,255,0.02) 14px)", l.color = s.value ? "rgba(82,97,121,0.92)" : "rgba(206,216,238,0.72)"), (h = e.updatedCells) != null && h[t] && (l.background = s.value ? "linear-gradient(180deg, rgba(31, 135, 93, 0.14), rgba(226, 247, 239, 0.82))" : "linear-gradient(180deg, rgba(68, 204, 153, 0.18), rgba(27, 76, 61, 0.18))", l.boxShadow = s.value ? "inset 0 0 0 1px rgba(31, 135, 93, 0.22)" : "inset 0 0 0 1px rgba(68, 204, 153, 0.28)"), (m = e.lockedCells) != null && m[t] && (l.background = s.value ? "linear-gradient(180deg, rgba(211, 155, 42, 0.15), rgba(255, 248, 230, 0.9))" : "linear-gradient(180deg, rgba(238, 173, 68, 0.15), rgba(122, 82, 23, 0.16))", l.color = s.value ? "rgba(95, 67, 18, 0.96)" : "rgba(255, 235, 204, 0.9)"), Object.keys(l).length > 0 ? l : void 0;
    }
    function De(e, t) {
      var n, l, o, i;
      return ((n = e.unavailableReasons) == null ? void 0 : n[t]) ?? ((l = e.lockedCells) == null ? void 0 : l[t]) ?? ((o = e.updatedCells) == null ? void 0 : o[t]) ?? ((i = e.toolTips) == null ? void 0 : i[t]) ?? void 0;
    }
    function Re(e, t) {
      var l, o, i;
      const n = [
        "ofx-ag-grid-body-cell",
        e.dataColumn ? "is-right" : "is-left"
      ];
      return e.field === "keyFigure" && n.push("ofx-planning-book-key-figure-column"), (l = t.data) != null && l.isPrimaryKeyFigureRow && !e.dataColumn && n.push("ofx-planning-book-primary-row"), !((o = t.data) != null && o.isPrimaryKeyFigureRow) && e.field === "keyFigure" && n.push("ofx-planning-book-secondary-key-figure"), B(e) && n.push("ofx-planning-book-past-period"), (i = t.data) != null && i.isDetailedRow && n.push("ofx-planning-book-detailed-row"), t.node.rowPinned === "bottom" && n.push("ofx-planning-book-subtotal-row"), n;
    }
    function Me(e) {
      var n;
      const t = ["ofx-ag-grid-body-cell", "is-center", "ofx-planning-book-hierarchy-column"];
      return (n = e.data) != null && n.isDetailedRow && t.push("ofx-planning-book-detailed-row"), e.node.rowPinned === "bottom" && t.push("ofx-planning-book-subtotal-row"), t;
    }
    function Ie() {
      const e = {
        rowKey: "__subtotal__",
        ancestorKeys: [],
        level: 0,
        treeDepth: 0,
        rowOrder: -1,
        hasChildren: !1,
        keyFigure: b.value,
        groupLabel: "Subtotal",
        isPrimaryKeyFigureRow: !0,
        isDetailedRow: !1,
        hierarchyVariant: "group-total",
        uom: a.planningBook.uom,
        editMode: "noEdit"
      };
      p.value.descriptorFields.forEach((n) => {
        e[n] = "";
      });
      const t = Et(
        p.value.rows,
        D.value,
        b.value,
        !I.value
      );
      return p.value.periodFields.forEach((n) => {
        const l = Pt(
          a.planningBook,
          b.value,
          t,
          n
        );
        e[n] = l.value, l.unavailableReason && (e.unavailableReasons ?? (e.unavailableReasons = {}), e.unavailableReasons[n] = l.unavailableReason);
      }), e;
    }
    const Ke = r(() => b.value ? [Ie()] : []), Ne = r(() => a.height == null ? "100%" : typeof a.height == "number" ? `${a.height}px` : a.height), Oe = r(() => s.value ? "bg-[color:var(--ofx-surface)]" : "bg-[linear-gradient(180deg,rgb(17_24_40_/_0.98),rgb(9_13_23_/_0.99))]"), Ve = r(() => s.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-elevated)]" : "border-white/6"), Le = r(() => s.value ? "text-[color:var(--ofx-text-subtle)]" : "text-white/42"), q = r(() => s.value ? "bg-[color:var(--ofx-border-strong)]" : "bg-white/18"), Te = r(() => s.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface)] text-[color:var(--ofx-text-muted)]" : "border-white/10 bg-white/[0.04] text-white/74"), ze = r(() => s.value ? "text-[color:var(--ofx-text-subtle)]" : "text-white/48"), Ae = r(() => s.value ? "bg-transparent text-xs font-medium text-[color:var(--ofx-text)] outline-none" : "bg-transparent text-xs font-medium text-white outline-none"), $e = r(() => s.value ? "bg-white" : "bg-[rgb(11_17_29)]"), We = r(() => s.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-overlay)]" : "border-white/12 bg-[rgb(10_16_29_/_0.98)]"), He = r(() => s.value ? "text-[color:var(--ofx-text)] hover:bg-[color:var(--ofx-surface-elevated)]" : "text-white/88 hover:bg-white/[0.06]");
    function Ge(e) {
      v[e] = !v[e], O().then(() => {
        E(), Z();
      });
    }
    function E() {
      if (!d.value) {
        D.value = W.value;
        return;
      }
      const e = [];
      d.value.forEachNodeAfterFilterAndSort((t) => {
        t.rowPinned || !t.data || e.push(t.data);
      }), D.value = e;
    }
    function Z() {
      if (!d.value) return;
      const e = J.value.filter((t) => !t.dataColumn).map((t) => t.field);
      if (e.length)
        try {
          d.value.autoSizeColumns(["__hierarchy__", ...e], !0);
        } catch {
        }
    }
    function ee(e) {
      return e.dataColumn ? B(e) ? 112 : 124 : e.field === "uom" ? 58 : e.field === L ? 96 : e.field === "keyFigure" ? 156 : e.field.endsWith("Description") ? 164 : e.field.endsWith("Id") ? 138 : Q.value.has(e.field) ? 78 : 104;
    }
    const je = r(() => [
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
        cellClass: Me
      },
      ...J.value.map((e) => ({
        colId: e.field,
        field: e.field,
        valueGetter: e.field === L ? ({ data: t }) => {
          var n;
          return t ? (n = a.planIdColumn) == null ? void 0 : n.getPlanId(t.keyFigure) : void 0;
        } : void 0,
        headerName: de[`${e.field}\0${e.name}`] ? C(de[`${e.field}\0${e.name}`]) : e.name,
        minWidth: ee(e),
        width: ee(e),
        pinned: Q.value.has(e.field === L ? "keyFigure" : e.field) ? "left" : void 0,
        sortable: e.enableSorting !== !1,
        filter: e.enableFiltering === !1 ? !1 : H(e) ? "agNumberColumnFilter" : "agTextColumnFilter",
        // Match both stable backend identifiers and translated text after a locale change.
        filterParams: e.field === "keyFigure" ? {
          textMatcher: ({ value: t, filterText: n, filterOption: l }) => n !== null && l != null && bt(String(t ?? ""), n, l)
        } : void 0,
        cellDataType: H(e) ? !1 : void 0,
        resizable: !0,
        lockPinned: !1,
        editable: (t) => t.node.rowPinned || !t.data ? !1 : j(t.data, e.field, e) && !le(t.data, e.field),
        valueFormatter: H(e) ? (t) => Be(
          t.data,
          e.field,
          t.value
        ) : e.field === "keyFigure" ? (t) => ce(String(t.value ?? ""), P.value) : void 0,
        cellStyle: (t) => t.node.rowPinned || !t.data ? void 0 : Pe(t.data, e.field, e),
        tooltipValueGetter: (t) => {
          var n;
          return (n = t.node) != null && n.rowPinned ? void 0 : De(t.data, e.field);
        },
        headerClass: e.dataColumn ? ["ofx-ag-grid-header-cell", "is-right"] : ["ofx-ag-grid-header-cell"],
        cellClass: (t) => Re(e, t)
      }))
    ]), qe = r(() => ({
      initialState: ve.value,
      rowHeight: Ot,
      headerHeight: Vt,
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
        toggleRow: Ge,
        isRowExpanded: (e) => e ? v[e] !== !1 : !0
      }
    }));
    function Xe(e) {
      d.value = e.api, I.value = e.api.isAnyFilterPresent(), E();
    }
    function Ue(e) {
      be.value || Z(), Ce(), E();
    }
    function Ye(e) {
      var t;
      I.value = ((t = d.value) == null ? void 0 : t.isAnyFilterPresent()) ?? !1, E();
    }
    function Je(e) {
      E();
    }
    function k() {
      x.value = null;
    }
    function te(e) {
      const t = String(e.editMode ?? "noEdit");
      return (t === "detailOrCellEdit" || t === "detailDisaggregatedOnly") && !!e.materialId || t === "detailAggregatedDisaggregated";
    }
    function ne(e) {
      return ke.reduce((t, n) => t.endsWith(`-${n}`) ? t.slice(0, -n.length - 1) : t.endsWith(` (${n})`) ? t.slice(0, -n.length - 3) : t, e);
    }
    function Qe(e, t) {
      var l;
      const n = ne(String(e.keyFigure ?? ""));
      if ((z.has(n) || A.has(n) || $.has(n)) && !e.materialId && !ge(p.value.rows, e).length)
        return !1;
      if (z.has(n)) {
        const o = a.planningBook.columnDefs.find((i) => i.dataColumn && !B(i));
        return (o == null ? void 0 : o.field) === t.field;
      }
      if (A.has(n)) {
        const o = a.planningBook.columnDefs.filter((u) => u.dataColumn), i = o.findIndex((u) => !B(u));
        return !B(t) || i > 0 && ((l = o[i - 1]) == null ? void 0 : l.field) === t.field;
      }
      return $.has(n) ? !B(t) : Se.has(n) ? !0 : we.has(n) ? !!e.materialId : te(e);
    }
    function Ze(e, t) {
      if (!a.detailsEnabled || e.rowKey === "__subtotal__" || !p.value.periodFields.includes(t)) return !1;
      const n = a.planningBook.columnDefs.find((l) => l.field === t);
      return a.mode === "demand" && (!n || fe(n)) ? !1 : a.mode === "supply" ? !!(n && Qe(e, n)) : te(e);
    }
    function et(e) {
      var w;
      const t = String(e.colDef.field ?? ""), n = e.data, l = e.event instanceof MouseEvent ? e.event : null;
      if (l == null || l.preventDefault(), l == null || l.stopPropagation(), !n || !Ze(n, t)) {
        k();
        return;
      }
      const o = (w = M.value) == null ? void 0 : w.getBoundingClientRect();
      if (!o || !l) return;
      const i = 172, u = 52, h = Math.min(Math.max(l.clientX - o.left, 12), Math.max(o.width - i - 12, 12)), m = Math.min(Math.max(l.clientY - o.top, 12), Math.max(o.height - u - 12, 12));
      x.value = {
        x: h,
        y: m,
        row: n,
        field: t
      };
    }
    function tt(e) {
      var o;
      const t = e.data, n = String(e.colDef.field ?? ""), l = (o = t == null ? void 0 : t.unavailableReasons) == null ? void 0 : o[n];
      l && R("unavailable-edit", { reason: l });
    }
    function le(e, t) {
      if (a.mode !== "demand" || !a.pendingEdits.length) return !1;
      const n = Number(e[t] ?? 0), l = _t(
        a.planningBook,
        e,
        t,
        n,
        n,
        { planId: "", viewName: a.planningBook.viewName }
      );
      return Fe.value(l).length > 0;
    }
    function ae(e, t, n) {
      const l = a.planningBook.columnDefs.find((o) => o.field === t);
      !e || !(l != null && l.dataColumn) || !j(e, t, l) || !le(e, t) || R("request-edit", {
        row: e,
        field: t,
        resumeEditing: async () => {
          var i, u;
          await O();
          const o = (i = d.value) == null ? void 0 : i.getRowNode(e.rowKey);
          (o == null ? void 0 : o.rowIndex) != null && ((u = d.value) == null || u.startEditingCell({ rowIndex: o.rowIndex, colKey: t, key: n }));
        }
      });
    }
    function nt(e) {
      e.node.rowPinned || ae(e.data, String(e.colDef.field ?? ""));
    }
    function lt(e) {
      const t = e.event;
      !(t instanceof KeyboardEvent) || e.node.rowPinned || t.ctrlKey || t.metaKey || t.altKey || t.target instanceof Element && t.target.closest('input, textarea, [contenteditable="true"]') || (t.key === "Enter" || t.key === "F2" || t.key === "Backspace" || t.key === "Delete" || t.key.length === 1) && ae(e.data, String(e.colDef.field ?? ""), t.key);
    }
    function at() {
      if (!x.value) return;
      const { row: e, field: t } = x.value, n = ne(e.keyFigure), o = a.mode === "supply" && (z.has(n) || A.has(n) || $.has(n)) && !e.materialId ? ge(p.value.rows, e) : void 0;
      R("request-details", { row: e, field: t, detailMaterialIds: o }), k();
    }
    function ot(e) {
      var i, u, h, m, w;
      const t = String(e.colDef.field ?? ""), n = typeof e.oldValue == "number" ? e.oldValue : typeof e.oldValue == "string" && e.oldValue.trim() ? Number(e.oldValue.replace(/,/g, "")) : Number.NaN, l = Ee(e.newValue, n), o = a.planningBook.columnDefs.find((K) => K.field === t);
      if (!o || !j(e.data, t, o)) {
        e.data[t] = e.oldValue, (i = d.value) == null || i.refreshCells({ columns: [t], force: !0 });
        return;
      }
      if (Number.isNaN(l)) {
        T.value = !0, e.data[t] = n, (u = d.value) == null || u.refreshCells({ columns: [t], force: !0 });
        return;
      }
      if (T.value = !1, t.length !== 0) {
        if (n === l) {
          e.data[t] = n, (h = d.value) == null || h.refreshCells({ columns: [t], force: !0 });
          return;
        }
        a.mode === "demand" ? e.data[t] = n : (e.data[t] = l, (m = e.data).updatedCells ?? (m.updatedCells = {}), e.data.updatedCells[t] = `Modified cell: from ${G(n)} to ${G(l)}`), R("edit", {
          row: e.data,
          field: t,
          oldValue: n,
          newValue: l
        }), (w = d.value) == null || w.refreshCells({
          columns: [t],
          force: !0
        });
      }
    }
    function oe(e) {
      var n;
      if (!x.value) return;
      const t = e.target;
      if (!(t instanceof Node)) {
        k();
        return;
      }
      (n = U.value) != null && n.contains(t) || k();
    }
    function ie(e) {
      e.preventDefault();
    }
    return st(() => {
      var e;
      (e = M.value) == null || e.addEventListener("contextmenu", ie, !0), window.addEventListener("pointerdown", oe, !0), window.addEventListener("resize", k), window.addEventListener("scroll", k, !0);
    }), dt(() => {
      var e;
      (e = M.value) == null || e.removeEventListener("contextmenu", ie, !0), window.removeEventListener("pointerdown", oe, !0), window.removeEventListener("resize", k), window.removeEventListener("scroll", k, !0);
    }), (e, t) => (S(), _("div", {
      ref_key: "rootElement",
      ref: M,
      class: g(["relative flex min-h-0 flex-col overflow-hidden", Oe.value]),
      style: re({ height: Ne.value }),
      onContextmenu: t[1] || (t[1] = ut(() => {
      }, ["prevent"]))
    }, [
      T.value ? (S(), _("p", Dt, F(f(C)("common.invalidNumber")), 1)) : V("", !0),
      c("div", {
        class: g(["shrink-0 border-b px-3 py-2", Ve.value])
      }, [
        c("div", Rt, [
          c("div", {
            class: g(["flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em]", Le.value])
          }, [
            se(e.$slots, "header-leading"),
            c("span", null, F(f(ue)[a.planningBook.viewType] ? f(C)(f(ue)[a.planningBook.viewType]) : a.planningBook.viewType), 1),
            c("span", {
              class: g(["h-1 w-1 rounded-full", q.value])
            }, null, 2),
            c("span", null, F(f(C)("common.rowsInView", { count: D.value.length })), 1),
            c("span", {
              class: g(["h-1 w-1 rounded-full", q.value])
            }, null, 2),
            c("span", null, F(f(C)(a.planningBook.autoSubmitChanges ? "common.automaticSave" : "common.saveInBatch")), 1),
            a.pendingEditCount ? (S(), _("span", {
              key: 0,
              class: g(["h-1 w-1 rounded-full", q.value])
            }, null, 2)) : V("", !0),
            a.pendingEditCount ? (S(), _("span", Mt, F(f(C)("common.pendingEdits", { count: a.pendingEditCount })), 1)) : V("", !0)
          ], 2),
          c("div", It, [
            se(e.$slots, "header-actions"),
            c("label", {
              class: g(["inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs", Te.value])
            }, [
              c("span", {
                class: g(ze.value)
              }, F(f(C)("common.subtotal")), 3),
              ct(c("select", {
                "onUpdate:modelValue": t[0] || (t[0] = (n) => b.value = n),
                class: g(Ae.value)
              }, [
                (S(!0), _(ft, null, gt(a.planningBook.keyFigures, (n) => (S(), _("option", {
                  key: n,
                  value: n,
                  class: g($e.value)
                }, F(f(ce)(n, f(P))), 11, Kt))), 128))
              ], 2), [
                [pt, b.value]
              ])
            ], 2)
          ])
        ])
      ], 2),
      c("div", Nt, [
        (S(), ht(f(Ct), {
          key: f(X),
          "locale-text": f(me),
          class: "h-full min-h-0 w-full",
          "row-data": W.value,
          "column-defs": je.value,
          "grid-options": qe.value,
          components: { planningBookTreeCellRenderer: wt },
          "pinned-bottom-row-data": Ke.value,
          "get-row-id": (n) => {
            var l;
            return String(((l = n.data) == null ? void 0 : l.rowKey) ?? "");
          },
          theme: "legacy",
          onGridReady: Xe,
          onFirstDataRendered: Ue,
          onFilterChanged: Ye,
          onSortChanged: Je,
          onCellClicked: tt,
          onCellDoubleClicked: nt,
          onCellKeyDown: lt,
          onCellContextMenu: et,
          onCellValueChanged: ot,
          onCellEditingStopped: xe
        }, null, 8, ["locale-text", "row-data", "column-defs", "grid-options", "components", "pinned-bottom-row-data", "get-row-id"]))
      ]),
      x.value ? (S(), _("div", {
        key: 1,
        ref_key: "contextMenuElement",
        ref: U,
        class: g(["absolute z-20 min-w-[10.75rem] overflow-hidden rounded-[12px] border shadow-[var(--ofx-shadow-lg)] backdrop-blur-xl", We.value]),
        style: re({ left: `${x.value.x}px`, top: `${x.value.y}px` })
      }, [
        c("button", {
          type: "button",
          class: g(["flex w-full items-center px-3 py-2.5 text-left text-sm font-medium transition", He.value]),
          onClick: at
        }, [
          c("span", null, F(f(C)("common.showDetails")), 1)
        ], 2)
      ], 6)) : V("", !0)
    ], 38));
  }
});
export {
  Yt as default
};
