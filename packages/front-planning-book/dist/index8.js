import { defineComponent as ot, computed as r, ref as y, watch as I, reactive as it, nextTick as O, onMounted as rt, onBeforeUnmount as st, openBlock as S, createElementBlock as B, withModifiers as dt, normalizeStyle as ie, normalizeClass as g, toDisplayString as F, unref as f, createCommentVNode as V, createElementVNode as c, renderSlot as re, withDirectives as ut, Fragment as ct, renderList as ft, vModelSelect as gt, createBlock as pt } from "vue";
import { useI18n as ht } from "vue-i18n";
import { useLocalizedGrid as mt } from "./index27.js";
import { planningBookColumnMessageKeys as se, planningBookViewMessageKeys as de } from "./index28.js";
import { localizePlanningBookKeyFigure as ue, matchesPlanningBookKeyFigureFilter as bt } from "./index15.js";
import { parseLocalizedNumber as vt } from "@opsfactor/front-core";
import { AgGridVue as yt } from "ag-grid-vue3";
import { ModuleRegistry as Ct, AllCommunityModule as xt } from "ag-grid-community";
import kt from "./index4.js";
import { applyPendingPlanningBookEdits as wt, createDemandPlanningBookConflictFinder as St } from "./index14.js";
import { buildPlanningBookSelectedCellDto as Ft, isPlanningBookReadOnlyColumn as ce, collectPlanningBookGroupMaterialIds as fe } from "./index13.js";
import { normalizePlanningBook as Bt, selectPlanningBookSubtotalContributors as Et, aggregatePlanningBookSubtotalField as _t } from "./index9.js";
const Dt = {
  key: 0,
  role: "alert",
  class: "px-3 py-2 text-sm text-red-600"
}, Pt = { class: "flex flex-wrap items-center justify-between gap-3" }, Mt = { key: 1 }, Rt = { class: "flex flex-wrap items-center justify-end gap-2" }, Kt = ["value"], Nt = { class: "ofx-ag-grid ag-theme-quartz ofx-planning-book-grid min-h-0 flex-1" }, It = 30, Ot = 32, Ut = /* @__PURE__ */ ot({
  __name: "LegacyPlanningBookGrid",
  props: {
    planningBook: {},
    height: {},
    mode: { default: "generic" },
    pendingEditCount: { default: 0 },
    isSaving: { type: Boolean, default: !1 },
    orderedFields: { default: () => [] },
    pinnedFields: { default: () => [] },
    pendingEdits: { default: () => [] },
    detailsEnabled: { type: Boolean, default: !1 },
    themeMode: { default: "light" },
    isCellEditable: {}
  },
  emits: ["edit", "unavailable-edit", "request-details", "request-edit"],
  setup(ge, { emit: pe }) {
    Ct.registerModules([xt]);
    const l = ge, M = pe, s = r(() => l.themeMode === "light"), { locale: D, t: C } = ht(), L = y(!1), d = y(null), { gridLocale: q, localeText: he, initialState: me, restoringState: be, editingStopped: ve, restored: ye } = mt(d, D);
    I(D, () => {
      var e, t;
      (e = d.value) != null && e.getEditingCells().length || (t = d.value) == null || t.refreshCells({ force: !0 });
    });
    function Ce() {
      O(() => {
        var e;
        return (e = d.value) == null ? void 0 : e.refreshCells({ force: !0 });
      }), ve();
    }
    const R = y(null), X = y(null), b = it({}), v = y(""), P = y([]), x = y(null), U = y(!1), K = y(!1), xe = ["Constrained Plan", "Unconstrained Plan", "Working Plan"], ke = /* @__PURE__ */ new Set([
      "Planned Inbound",
      "Planned Production",
      "Production Orders"
    ]), we = /* @__PURE__ */ new Set([
      "Indirect Demand"
    ]), T = /* @__PURE__ */ new Set([
      "Initial Physical Stock",
      "Initial Free Stock",
      "Initial Blocked Stock"
    ]), z = /* @__PURE__ */ new Set([
      "Projected Physical Stock",
      "Stock Committed to Shipments",
      "Blocked Stock"
    ]), A = /* @__PURE__ */ new Set([
      "Committed Stock Outbound",
      "Blocked Stock Release",
      "Projected Shipment Outbound",
      "Outbound Orders",
      "Inbound Orders"
    ]), p = r(() => {
      const e = Bt(l.planningBook);
      return l.mode === "demand" && wt(l.planningBook, e.rows, l.pendingEdits), e;
    }), Se = r(() => St(
      l.planningBook,
      l.pendingEdits,
      p.value.rows
    )), Y = r(() => {
      const e = new Map(l.planningBook.columnDefs.map((a) => [a.field, a])), t = l.orderedFields.map((a) => e.get(a)).filter((a) => !!a), n = new Set(t.map((a) => a.field));
      return [
        ...t,
        ...l.planningBook.columnDefs.filter((a) => !n.has(a.field))
      ];
    }), J = r(() => /* @__PURE__ */ new Set([
      ...l.planningBook.columnDefs.filter((e) => e.pinnedLeft).map((e) => e.field),
      ...l.pinnedFields
    ]));
    I(
      p,
      (e) => {
        const t = new Set(e.rows.map((n) => n.rowKey));
        if (Object.keys(b).forEach((n) => {
          t.has(n) || delete b[n];
        }), !U.value) {
          e.rows.forEach((n) => {
            n.hasChildren && n.isPrimaryKeyFigureRow && (b[n.rowKey] = !1);
          }), U.value = !0;
          return;
        }
        e.rows.forEach((n) => {
          n.hasChildren && n.isPrimaryKeyFigureRow && b[n.rowKey] == null && (b[n.rowKey] = !1);
        });
      },
      { immediate: !0 }
    ), I(
      () => l.planningBook.keyFigures,
      (e) => {
        if (!e.length) {
          v.value = "";
          return;
        }
        e.includes(v.value) || (v.value = e[0]);
      },
      { immediate: !0, deep: !0 }
    );
    const Fe = r(
      () => p.value.rows.filter((e) => e.ancestorKeys.every((t) => b[t] !== !1))
    ), $ = r(() => K.value ? p.value.rows : Fe.value);
    I(
      $,
      async (e) => {
        if (!d.value) {
          P.value = e;
          return;
        }
        await O(), _();
      },
      { immediate: !0 }
    );
    function W(e) {
      var t;
      return !!(e.dataColumn || (t = e.cellFilter) != null && t.includes("customFormatNumber"));
    }
    function E(e) {
      return e.cellClass === "pastPeriods" || e.field === "Average Historical Sales";
    }
    function H(e) {
      const t = typeof e == "number" ? e : Number(e ?? Number.NaN);
      return Number.isFinite(t) ? t.toLocaleString(D.value, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }) : "";
    }
    function Be(e, t, n) {
      var a;
      return (a = e == null ? void 0 : e.unavailableReasons) != null && a[t] ? "N/A" : H(n);
    }
    function Ee(e, t) {
      return vt(e, q.value, t);
    }
    function G(e, t, n) {
      var h, m, w, N;
      if ((h = e.unavailableReasons) != null && h[t]) return !1;
      const a = (m = e.lockedCells) == null ? void 0 : m[t], i = (((w = e.additionalClasses) == null ? void 0 : w[t]) ?? []).includes("crosshatch"), u = String(e.editMode ?? "noEdit");
      return l.isSaving || a || i || ce(n) || u !== "cellEdit" && u !== "detailOrCellEdit" ? !1 : ((N = l.isCellEditable) == null ? void 0 : N.call(l, e, t, n)) ?? !0;
    }
    function _e(e, t, n) {
      var i, u, h, m;
      const a = {}, o = ((i = e.additionalClasses) == null ? void 0 : i[t]) ?? [];
      return n.dataColumn && (a.justifyContent = "flex-end", a.textAlign = "right", a.fontVariantNumeric = "tabular-nums"), (u = e.unavailableReasons) != null && u[t] && (a.background = s.value ? "linear-gradient(180deg, rgba(227, 102, 102, 0.16), rgba(255, 239, 239, 0.9))" : "linear-gradient(180deg, rgba(227, 102, 102, 0.18), rgba(102, 35, 45, 0.2))", a.color = s.value ? "rgba(132, 38, 50, 0.96)" : "rgba(255, 213, 219, 0.94)", a.fontWeight = "600"), o.includes("crosshatch") && (a.background = s.value ? "repeating-linear-gradient(135deg, rgba(148,163,184,0.18), rgba(148,163,184,0.18) 7px, rgba(226,232,240,0.55) 7px, rgba(226,232,240,0.55) 14px)" : "repeating-linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.06) 7px, rgba(255,255,255,0.02) 7px, rgba(255,255,255,0.02) 14px)", a.color = s.value ? "rgba(82,97,121,0.92)" : "rgba(206,216,238,0.72)"), (h = e.updatedCells) != null && h[t] && (a.background = s.value ? "linear-gradient(180deg, rgba(31, 135, 93, 0.14), rgba(226, 247, 239, 0.82))" : "linear-gradient(180deg, rgba(68, 204, 153, 0.18), rgba(27, 76, 61, 0.18))", a.boxShadow = s.value ? "inset 0 0 0 1px rgba(31, 135, 93, 0.22)" : "inset 0 0 0 1px rgba(68, 204, 153, 0.28)"), (m = e.lockedCells) != null && m[t] && (a.background = s.value ? "linear-gradient(180deg, rgba(211, 155, 42, 0.15), rgba(255, 248, 230, 0.9))" : "linear-gradient(180deg, rgba(238, 173, 68, 0.15), rgba(122, 82, 23, 0.16))", a.color = s.value ? "rgba(95, 67, 18, 0.96)" : "rgba(255, 235, 204, 0.9)"), Object.keys(a).length > 0 ? a : void 0;
    }
    function De(e, t) {
      var n, a, o, i;
      return ((n = e.unavailableReasons) == null ? void 0 : n[t]) ?? ((a = e.lockedCells) == null ? void 0 : a[t]) ?? ((o = e.updatedCells) == null ? void 0 : o[t]) ?? ((i = e.toolTips) == null ? void 0 : i[t]) ?? void 0;
    }
    function Pe(e, t) {
      var a, o, i;
      const n = [
        "ofx-ag-grid-body-cell",
        e.dataColumn ? "is-right" : "is-left"
      ];
      return e.field === "keyFigure" && n.push("ofx-planning-book-key-figure-column"), (a = t.data) != null && a.isPrimaryKeyFigureRow && !e.dataColumn && n.push("ofx-planning-book-primary-row"), !((o = t.data) != null && o.isPrimaryKeyFigureRow) && e.field === "keyFigure" && n.push("ofx-planning-book-secondary-key-figure"), E(e) && n.push("ofx-planning-book-past-period"), (i = t.data) != null && i.isDetailedRow && n.push("ofx-planning-book-detailed-row"), t.node.rowPinned === "bottom" && n.push("ofx-planning-book-subtotal-row"), n;
    }
    function Me(e) {
      var n;
      const t = ["ofx-ag-grid-body-cell", "is-center", "ofx-planning-book-hierarchy-column"];
      return (n = e.data) != null && n.isDetailedRow && t.push("ofx-planning-book-detailed-row"), e.node.rowPinned === "bottom" && t.push("ofx-planning-book-subtotal-row"), t;
    }
    function Re() {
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
        uom: l.planningBook.uom,
        editMode: "noEdit"
      };
      p.value.descriptorFields.forEach((n) => {
        e[n] = "";
      });
      const t = Et(
        p.value.rows,
        P.value,
        v.value,
        !K.value
      );
      return p.value.periodFields.forEach((n) => {
        const a = _t(
          l.planningBook,
          v.value,
          t,
          n
        );
        e[n] = a.value, a.unavailableReason && (e.unavailableReasons ?? (e.unavailableReasons = {}), e.unavailableReasons[n] = a.unavailableReason);
      }), e;
    }
    const Ke = r(() => v.value ? [Re()] : []), Ne = r(() => l.height == null ? "100%" : typeof l.height == "number" ? `${l.height}px` : l.height), Ie = r(() => s.value ? "bg-[color:var(--ofx-surface)]" : "bg-[linear-gradient(180deg,rgb(17_24_40_/_0.98),rgb(9_13_23_/_0.99))]"), Oe = r(() => s.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-elevated)]" : "border-white/6"), Ve = r(() => s.value ? "text-[color:var(--ofx-text-subtle)]" : "text-white/42"), j = r(() => s.value ? "bg-[color:var(--ofx-border-strong)]" : "bg-white/18"), Le = r(() => s.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface)] text-[color:var(--ofx-text-muted)]" : "border-white/10 bg-white/[0.04] text-white/74"), Te = r(() => s.value ? "text-[color:var(--ofx-text-subtle)]" : "text-white/48"), ze = r(() => s.value ? "bg-transparent text-xs font-medium text-[color:var(--ofx-text)] outline-none" : "bg-transparent text-xs font-medium text-white outline-none"), Ae = r(() => s.value ? "bg-white" : "bg-[rgb(11_17_29)]"), $e = r(() => s.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-overlay)]" : "border-white/12 bg-[rgb(10_16_29_/_0.98)]"), We = r(() => s.value ? "text-[color:var(--ofx-text)] hover:bg-[color:var(--ofx-surface-elevated)]" : "text-white/88 hover:bg-white/[0.06]");
    function He(e) {
      b[e] = !b[e], O().then(() => {
        _(), Q();
      });
    }
    function _() {
      if (!d.value) {
        P.value = $.value;
        return;
      }
      const e = [];
      d.value.forEachNodeAfterFilterAndSort((t) => {
        t.rowPinned || !t.data || e.push(t.data);
      }), P.value = e;
    }
    function Q() {
      if (!d.value) return;
      const e = Y.value.filter((t) => !t.dataColumn).map((t) => t.field);
      if (e.length)
        try {
          d.value.autoSizeColumns(["__hierarchy__", ...e], !0);
        } catch {
        }
    }
    function Z(e) {
      return e.dataColumn ? E(e) ? 112 : 124 : e.field === "uom" ? 58 : e.field === "keyFigure" ? 156 : e.field.endsWith("Description") ? 164 : e.field.endsWith("Id") ? 138 : J.value.has(e.field) ? 78 : 104;
    }
    const Ge = r(() => [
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
      ...Y.value.map((e) => ({
        colId: e.field,
        field: e.field,
        headerName: se[`${e.field}\0${e.name}`] ? C(se[`${e.field}\0${e.name}`]) : e.name,
        minWidth: Z(e),
        width: Z(e),
        pinned: J.value.has(e.field) ? "left" : void 0,
        sortable: e.enableSorting !== !1,
        filter: e.enableFiltering === !1 ? !1 : W(e) ? "agNumberColumnFilter" : "agTextColumnFilter",
        // Match both stable backend identifiers and translated text after a locale change.
        filterParams: e.field === "keyFigure" ? {
          textMatcher: ({ value: t, filterText: n, filterOption: a }) => n !== null && a != null && bt(String(t ?? ""), n, a)
        } : void 0,
        cellDataType: W(e) ? !1 : void 0,
        resizable: !0,
        lockPinned: !1,
        editable: (t) => t.node.rowPinned || !t.data ? !1 : G(t.data, e.field, e) && !ne(t.data, e.field),
        valueFormatter: W(e) ? (t) => Be(
          t.data,
          e.field,
          t.value
        ) : e.field === "keyFigure" ? (t) => ue(String(t.value ?? ""), D.value) : void 0,
        cellStyle: (t) => t.node.rowPinned || !t.data ? void 0 : _e(t.data, e.field, e),
        tooltipValueGetter: (t) => {
          var n;
          return (n = t.node) != null && n.rowPinned ? void 0 : De(t.data, e.field);
        },
        headerClass: e.dataColumn ? ["ofx-ag-grid-header-cell", "is-right"] : ["ofx-ag-grid-header-cell"],
        cellClass: (t) => Pe(e, t)
      }))
    ]), je = r(() => ({
      initialState: me.value,
      rowHeight: It,
      headerHeight: Ot,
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
        toggleRow: He,
        isRowExpanded: (e) => e ? b[e] !== !1 : !0
      }
    }));
    function qe(e) {
      d.value = e.api, K.value = e.api.isAnyFilterPresent(), _();
    }
    function Xe(e) {
      be.value || Q(), ye(), _();
    }
    function Ue(e) {
      var t;
      K.value = ((t = d.value) == null ? void 0 : t.isAnyFilterPresent()) ?? !1, _();
    }
    function Ye(e) {
      _();
    }
    function k() {
      x.value = null;
    }
    function ee(e) {
      const t = String(e.editMode ?? "noEdit");
      return (t === "detailOrCellEdit" || t === "detailDisaggregatedOnly") && !!e.materialId || t === "detailAggregatedDisaggregated";
    }
    function te(e) {
      return xe.reduce((t, n) => t.endsWith(`-${n}`) ? t.slice(0, -n.length - 1) : t.endsWith(` (${n})`) ? t.slice(0, -n.length - 3) : t, e);
    }
    function Je(e, t) {
      var a;
      const n = te(String(e.keyFigure ?? ""));
      if ((T.has(n) || z.has(n) || A.has(n)) && !e.materialId && !fe(p.value.rows, e).length)
        return !1;
      if (T.has(n)) {
        const o = l.planningBook.columnDefs.find((i) => i.dataColumn && !E(i));
        return (o == null ? void 0 : o.field) === t.field;
      }
      if (z.has(n)) {
        const o = l.planningBook.columnDefs.filter((u) => u.dataColumn), i = o.findIndex((u) => !E(u));
        return !E(t) || i > 0 && ((a = o[i - 1]) == null ? void 0 : a.field) === t.field;
      }
      return A.has(n) ? !E(t) : we.has(n) ? !0 : ke.has(n) ? !!e.materialId : ee(e);
    }
    function Qe(e, t) {
      if (!l.detailsEnabled || e.rowKey === "__subtotal__" || !p.value.periodFields.includes(t)) return !1;
      const n = l.planningBook.columnDefs.find((a) => a.field === t);
      return l.mode === "demand" && (!n || ce(n)) ? !1 : l.mode === "supply" ? !!(n && Je(e, n)) : ee(e);
    }
    function Ze(e) {
      var w;
      const t = String(e.colDef.field ?? ""), n = e.data, a = e.event instanceof MouseEvent ? e.event : null;
      if (a == null || a.preventDefault(), a == null || a.stopPropagation(), !n || !Qe(n, t)) {
        k();
        return;
      }
      const o = (w = R.value) == null ? void 0 : w.getBoundingClientRect();
      if (!o || !a) return;
      const i = 172, u = 52, h = Math.min(Math.max(a.clientX - o.left, 12), Math.max(o.width - i - 12, 12)), m = Math.min(Math.max(a.clientY - o.top, 12), Math.max(o.height - u - 12, 12));
      x.value = {
        x: h,
        y: m,
        row: n,
        field: t
      };
    }
    function et(e) {
      var o;
      const t = e.data, n = String(e.colDef.field ?? ""), a = (o = t == null ? void 0 : t.unavailableReasons) == null ? void 0 : o[n];
      a && M("unavailable-edit", { reason: a });
    }
    function ne(e, t) {
      if (l.mode !== "demand" || !l.pendingEdits.length) return !1;
      const n = Number(e[t] ?? 0), a = Ft(
        l.planningBook,
        e,
        t,
        n,
        n,
        { planId: "", viewName: l.planningBook.viewName }
      );
      return Se.value(a).length > 0;
    }
    function ae(e, t, n) {
      const a = l.planningBook.columnDefs.find((o) => o.field === t);
      !e || !(a != null && a.dataColumn) || !G(e, t, a) || !ne(e, t) || M("request-edit", {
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
    function tt(e) {
      e.node.rowPinned || ae(e.data, String(e.colDef.field ?? ""));
    }
    function nt(e) {
      const t = e.event;
      !(t instanceof KeyboardEvent) || e.node.rowPinned || t.ctrlKey || t.metaKey || t.altKey || t.target instanceof Element && t.target.closest('input, textarea, [contenteditable="true"]') || (t.key === "Enter" || t.key === "F2" || t.key === "Backspace" || t.key === "Delete" || t.key.length === 1) && ae(e.data, String(e.colDef.field ?? ""), t.key);
    }
    function at() {
      if (!x.value) return;
      const { row: e, field: t } = x.value, n = te(e.keyFigure), o = l.mode === "supply" && (T.has(n) || z.has(n) || A.has(n)) && !e.materialId ? fe(p.value.rows, e) : void 0;
      M("request-details", { row: e, field: t, detailMaterialIds: o }), k();
    }
    function lt(e) {
      var i, u, h, m, w;
      const t = String(e.colDef.field ?? ""), n = typeof e.oldValue == "number" ? e.oldValue : typeof e.oldValue == "string" && e.oldValue.trim() ? Number(e.oldValue.replace(/,/g, "")) : Number.NaN, a = Ee(e.newValue, n), o = l.planningBook.columnDefs.find((N) => N.field === t);
      if (!o || !G(e.data, t, o)) {
        e.data[t] = e.oldValue, (i = d.value) == null || i.refreshCells({ columns: [t], force: !0 });
        return;
      }
      if (Number.isNaN(a)) {
        L.value = !0, e.data[t] = n, (u = d.value) == null || u.refreshCells({ columns: [t], force: !0 });
        return;
      }
      if (L.value = !1, t.length !== 0) {
        if (n === a) {
          e.data[t] = n, (h = d.value) == null || h.refreshCells({ columns: [t], force: !0 });
          return;
        }
        l.mode === "demand" ? e.data[t] = n : (e.data[t] = a, (m = e.data).updatedCells ?? (m.updatedCells = {}), e.data.updatedCells[t] = `Modified cell: from ${H(n)} to ${H(a)}`), M("edit", {
          row: e.data,
          field: t,
          oldValue: n,
          newValue: a
        }), (w = d.value) == null || w.refreshCells({
          columns: [t],
          force: !0
        });
      }
    }
    function le(e) {
      var n;
      if (!x.value) return;
      const t = e.target;
      if (!(t instanceof Node)) {
        k();
        return;
      }
      (n = X.value) != null && n.contains(t) || k();
    }
    function oe(e) {
      e.preventDefault();
    }
    return rt(() => {
      var e;
      (e = R.value) == null || e.addEventListener("contextmenu", oe, !0), window.addEventListener("pointerdown", le, !0), window.addEventListener("resize", k), window.addEventListener("scroll", k, !0);
    }), st(() => {
      var e;
      (e = R.value) == null || e.removeEventListener("contextmenu", oe, !0), window.removeEventListener("pointerdown", le, !0), window.removeEventListener("resize", k), window.removeEventListener("scroll", k, !0);
    }), (e, t) => (S(), B("div", {
      ref_key: "rootElement",
      ref: R,
      class: g(["relative flex min-h-0 flex-col overflow-hidden", Ie.value]),
      style: ie({ height: Ne.value }),
      onContextmenu: t[1] || (t[1] = dt(() => {
      }, ["prevent"]))
    }, [
      L.value ? (S(), B("p", Dt, F(f(C)("common.invalidNumber")), 1)) : V("", !0),
      c("div", {
        class: g(["shrink-0 border-b px-3 py-2", Oe.value])
      }, [
        c("div", Pt, [
          c("div", {
            class: g(["flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em]", Ve.value])
          }, [
            re(e.$slots, "header-leading"),
            c("span", null, F(f(de)[l.planningBook.viewType] ? f(C)(f(de)[l.planningBook.viewType]) : l.planningBook.viewType), 1),
            c("span", {
              class: g(["h-1 w-1 rounded-full", j.value])
            }, null, 2),
            c("span", null, F(f(C)("common.rowsInView", { count: P.value.length })), 1),
            c("span", {
              class: g(["h-1 w-1 rounded-full", j.value])
            }, null, 2),
            c("span", null, F(f(C)(l.planningBook.autoSubmitChanges ? "common.automaticSave" : "common.saveInBatch")), 1),
            l.pendingEditCount ? (S(), B("span", {
              key: 0,
              class: g(["h-1 w-1 rounded-full", j.value])
            }, null, 2)) : V("", !0),
            l.pendingEditCount ? (S(), B("span", Mt, F(f(C)("common.pendingEdits", { count: l.pendingEditCount })), 1)) : V("", !0)
          ], 2),
          c("div", Rt, [
            re(e.$slots, "header-actions"),
            c("label", {
              class: g(["inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs", Le.value])
            }, [
              c("span", {
                class: g(Te.value)
              }, F(f(C)("common.subtotal")), 3),
              ut(c("select", {
                "onUpdate:modelValue": t[0] || (t[0] = (n) => v.value = n),
                class: g(ze.value)
              }, [
                (S(!0), B(ct, null, ft(l.planningBook.keyFigures, (n) => (S(), B("option", {
                  key: n,
                  value: n,
                  class: g(Ae.value)
                }, F(f(ue)(n, f(D))), 11, Kt))), 128))
              ], 2), [
                [gt, v.value]
              ])
            ], 2)
          ])
        ])
      ], 2),
      c("div", Nt, [
        (S(), pt(f(yt), {
          key: f(q),
          "locale-text": f(he),
          class: "h-full min-h-0 w-full",
          "row-data": $.value,
          "column-defs": Ge.value,
          "grid-options": je.value,
          components: { planningBookTreeCellRenderer: kt },
          "pinned-bottom-row-data": Ke.value,
          "get-row-id": (n) => {
            var a;
            return String(((a = n.data) == null ? void 0 : a.rowKey) ?? "");
          },
          theme: "legacy",
          onGridReady: qe,
          onFirstDataRendered: Xe,
          onFilterChanged: Ue,
          onSortChanged: Ye,
          onCellClicked: et,
          onCellDoubleClicked: tt,
          onCellKeyDown: nt,
          onCellContextMenu: Ze,
          onCellValueChanged: lt,
          onCellEditingStopped: Ce
        }, null, 8, ["locale-text", "row-data", "column-defs", "grid-options", "components", "pinned-bottom-row-data", "get-row-id"]))
      ]),
      x.value ? (S(), B("div", {
        key: 1,
        ref_key: "contextMenuElement",
        ref: X,
        class: g(["absolute z-20 min-w-[10.75rem] overflow-hidden rounded-[12px] border shadow-[var(--ofx-shadow-lg)] backdrop-blur-xl", $e.value]),
        style: ie({ left: `${x.value.x}px`, top: `${x.value.y}px` })
      }, [
        c("button", {
          type: "button",
          class: g(["flex w-full items-center px-3 py-2.5 text-left text-sm font-medium transition", We.value]),
          onClick: at
        }, [
          c("span", null, F(f(C)("common.showDetails")), 1)
        ], 2)
      ], 6)) : V("", !0)
    ], 38));
  }
});
export {
  Ut as default
};
