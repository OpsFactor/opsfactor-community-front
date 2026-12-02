import { defineComponent as lt, computed as i, ref as y, watch as I, reactive as ot, nextTick as V, onMounted as it, onBeforeUnmount as rt, openBlock as S, createElementBlock as B, withModifiers as st, normalizeStyle as oe, normalizeClass as g, toDisplayString as F, unref as c, createCommentVNode as L, createElementVNode as u, renderSlot as ie, withDirectives as dt, Fragment as ut, renderList as ct, vModelSelect as ft, createBlock as gt } from "vue";
import { useI18n as pt } from "vue-i18n";
import { useLocalizedGrid as ht } from "./index27.js";
import { planningBookColumnMessageKeys as re, planningBookViewMessageKeys as se } from "./index28.js";
import { localizePlanningBookKeyFigure as de, matchesPlanningBookKeyFigureFilter as mt } from "./index15.js";
import { parseLocalizedNumber as vt } from "@opsfactor/front-core";
import { AgGridVue as bt } from "ag-grid-vue3";
import { ModuleRegistry as yt, AllCommunityModule as Ct } from "ag-grid-community";
import xt from "./index4.js";
import { applyPendingPlanningBookEdits as wt, createDemandPlanningBookConflictFinder as kt } from "./index14.js";
import { buildPlanningBookSelectedCellDto as St, isPlanningBookReadOnlyColumn as ue, collectPlanningBookGroupMaterialIds as ce } from "./index13.js";
import { normalizePlanningBook as Ft, selectPlanningBookSubtotalContributors as Bt, aggregatePlanningBookSubtotalField as Et } from "./index9.js";
const _t = {
  key: 0,
  role: "alert",
  class: "px-3 py-2 text-sm text-red-600"
}, Dt = { class: "flex flex-wrap items-center justify-between gap-3" }, Pt = { key: 1 }, Mt = { class: "flex flex-wrap items-center justify-end gap-2" }, Rt = ["value"], Kt = { class: "ofx-ag-grid ag-theme-quartz ofx-planning-book-grid min-h-0 flex-1" }, Nt = 30, It = 32, Xt = /* @__PURE__ */ lt({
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
  setup(fe, { emit: ge }) {
    yt.registerModules([Ct]);
    const l = fe, P = ge, r = i(() => l.themeMode === "light"), { locale: _, t: C } = pt(), O = y(!1), d = y(null), { gridLocale: j, localeText: pe, initialState: he, restoringState: me, editingStopped: ve, restored: be } = ht(d, _);
    I(_, () => {
      var e, t;
      (e = d.value) != null && e.getEditingCells().length || (t = d.value) == null || t.refreshCells({ force: !0 });
    });
    function ye() {
      V(() => {
        var e;
        return (e = d.value) == null ? void 0 : e.refreshCells({ force: !0 });
      }), ve();
    }
    const M = y(null), q = y(null), v = ot({}), b = y(""), D = y([]), x = y(null), X = y(!1), R = y(!1), Ce = ["Constrained Plan", "Unconstrained Plan", "Working Plan"], xe = /* @__PURE__ */ new Set([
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
      "Stock Committed to Shipments",
      "Blocked Stock",
      "Blocked Stock Release",
      "Projected Shipment Outbound",
      "Outbound Orders",
      "Inbound Orders"
    ]), p = i(() => {
      const e = Ft(l.planningBook);
      return l.mode === "demand" && wt(l.planningBook, e.rows, l.pendingEdits), e;
    }), ke = i(() => kt(
      l.planningBook,
      l.pendingEdits,
      p.value.rows
    )), U = i(() => {
      const e = new Map(l.planningBook.columnDefs.map((a) => [a.field, a])), t = l.orderedFields.map((a) => e.get(a)).filter((a) => !!a), n = new Set(t.map((a) => a.field));
      return [
        ...t,
        ...l.planningBook.columnDefs.filter((a) => !n.has(a.field))
      ];
    }), Y = i(() => /* @__PURE__ */ new Set([
      ...l.planningBook.columnDefs.filter((e) => e.pinnedLeft).map((e) => e.field),
      ...l.pinnedFields
    ]));
    I(
      p,
      (e) => {
        const t = new Set(e.rows.map((n) => n.rowKey));
        if (Object.keys(v).forEach((n) => {
          t.has(n) || delete v[n];
        }), !X.value) {
          e.rows.forEach((n) => {
            n.hasChildren && n.isPrimaryKeyFigureRow && (v[n.rowKey] = !1);
          }), X.value = !0;
          return;
        }
        e.rows.forEach((n) => {
          n.hasChildren && n.isPrimaryKeyFigureRow && v[n.rowKey] == null && (v[n.rowKey] = !1);
        });
      },
      { immediate: !0 }
    ), I(
      () => l.planningBook.keyFigures,
      (e) => {
        if (!e.length) {
          b.value = "";
          return;
        }
        e.includes(b.value) || (b.value = e[0]);
      },
      { immediate: !0, deep: !0 }
    );
    const Se = i(
      () => p.value.rows.filter((e) => e.ancestorKeys.every((t) => v[t] !== !1))
    ), A = i(() => R.value ? p.value.rows : Se.value);
    I(
      A,
      async (e) => {
        if (!d.value) {
          D.value = e;
          return;
        }
        await V(), E();
      },
      { immediate: !0 }
    );
    function $(e) {
      var t;
      return !!(e.dataColumn || (t = e.cellFilter) != null && t.includes("customFormatNumber"));
    }
    function K(e) {
      return e.cellClass === "pastPeriods" || e.field === "Average Historical Sales";
    }
    function W(e) {
      const t = typeof e == "number" ? e : Number(e ?? Number.NaN);
      return Number.isFinite(t) ? t.toLocaleString(_.value, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }) : "";
    }
    function Fe(e, t, n) {
      var a;
      return (a = e == null ? void 0 : e.unavailableReasons) != null && a[t] ? "N/A" : W(n);
    }
    function Be(e, t) {
      return vt(e, j.value, t);
    }
    function H(e, t, n) {
      var h, m, k, N;
      if ((h = e.unavailableReasons) != null && h[t]) return !1;
      const a = (m = e.lockedCells) == null ? void 0 : m[t], s = (((k = e.additionalClasses) == null ? void 0 : k[t]) ?? []).includes("crosshatch"), f = String(e.editMode ?? "noEdit");
      return l.isSaving || a || s || ue(n) || f !== "cellEdit" && f !== "detailOrCellEdit" ? !1 : ((N = l.isCellEditable) == null ? void 0 : N.call(l, e, t, n)) ?? !0;
    }
    function Ee(e, t, n) {
      var s, f, h, m;
      const a = {}, o = ((s = e.additionalClasses) == null ? void 0 : s[t]) ?? [];
      return n.dataColumn && (a.justifyContent = "flex-end", a.textAlign = "right", a.fontVariantNumeric = "tabular-nums"), (f = e.unavailableReasons) != null && f[t] && (a.background = r.value ? "linear-gradient(180deg, rgba(227, 102, 102, 0.16), rgba(255, 239, 239, 0.9))" : "linear-gradient(180deg, rgba(227, 102, 102, 0.18), rgba(102, 35, 45, 0.2))", a.color = r.value ? "rgba(132, 38, 50, 0.96)" : "rgba(255, 213, 219, 0.94)", a.fontWeight = "600"), o.includes("crosshatch") && (a.background = r.value ? "repeating-linear-gradient(135deg, rgba(148,163,184,0.18), rgba(148,163,184,0.18) 7px, rgba(226,232,240,0.55) 7px, rgba(226,232,240,0.55) 14px)" : "repeating-linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.06) 7px, rgba(255,255,255,0.02) 7px, rgba(255,255,255,0.02) 14px)", a.color = r.value ? "rgba(82,97,121,0.92)" : "rgba(206,216,238,0.72)"), (h = e.updatedCells) != null && h[t] && (a.background = r.value ? "linear-gradient(180deg, rgba(31, 135, 93, 0.14), rgba(226, 247, 239, 0.82))" : "linear-gradient(180deg, rgba(68, 204, 153, 0.18), rgba(27, 76, 61, 0.18))", a.boxShadow = r.value ? "inset 0 0 0 1px rgba(31, 135, 93, 0.22)" : "inset 0 0 0 1px rgba(68, 204, 153, 0.28)"), (m = e.lockedCells) != null && m[t] && (a.background = r.value ? "linear-gradient(180deg, rgba(211, 155, 42, 0.15), rgba(255, 248, 230, 0.9))" : "linear-gradient(180deg, rgba(238, 173, 68, 0.15), rgba(122, 82, 23, 0.16))", a.color = r.value ? "rgba(95, 67, 18, 0.96)" : "rgba(255, 235, 204, 0.9)"), Object.keys(a).length > 0 ? a : void 0;
    }
    function _e(e, t) {
      var n, a, o, s;
      return ((n = e.unavailableReasons) == null ? void 0 : n[t]) ?? ((a = e.lockedCells) == null ? void 0 : a[t]) ?? ((o = e.updatedCells) == null ? void 0 : o[t]) ?? ((s = e.toolTips) == null ? void 0 : s[t]) ?? void 0;
    }
    function De(e, t) {
      var a, o, s;
      const n = [
        "ofx-ag-grid-body-cell",
        e.dataColumn ? "is-right" : "is-left"
      ];
      return e.field === "keyFigure" && n.push("ofx-planning-book-key-figure-column"), (a = t.data) != null && a.isPrimaryKeyFigureRow && !e.dataColumn && n.push("ofx-planning-book-primary-row"), !((o = t.data) != null && o.isPrimaryKeyFigureRow) && e.field === "keyFigure" && n.push("ofx-planning-book-secondary-key-figure"), K(e) && n.push("ofx-planning-book-past-period"), (s = t.data) != null && s.isDetailedRow && n.push("ofx-planning-book-detailed-row"), t.node.rowPinned === "bottom" && n.push("ofx-planning-book-subtotal-row"), n;
    }
    function Pe(e) {
      var n;
      const t = ["ofx-ag-grid-body-cell", "is-center", "ofx-planning-book-hierarchy-column"];
      return (n = e.data) != null && n.isDetailedRow && t.push("ofx-planning-book-detailed-row"), e.node.rowPinned === "bottom" && t.push("ofx-planning-book-subtotal-row"), t;
    }
    function Me() {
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
        uom: l.planningBook.uom,
        editMode: "noEdit"
      };
      p.value.descriptorFields.forEach((n) => {
        e[n] = "";
      });
      const t = Bt(
        p.value.rows,
        D.value,
        b.value,
        !R.value
      );
      return p.value.periodFields.forEach((n) => {
        const a = Et(
          l.planningBook,
          b.value,
          t,
          n
        );
        e[n] = a.value, a.unavailableReason && (e.unavailableReasons ?? (e.unavailableReasons = {}), e.unavailableReasons[n] = a.unavailableReason);
      }), e;
    }
    const Re = i(() => b.value ? [Me()] : []), Ke = i(() => l.height == null ? "100%" : typeof l.height == "number" ? `${l.height}px` : l.height), Ne = i(() => r.value ? "bg-[color:var(--ofx-surface)]" : "bg-[linear-gradient(180deg,rgb(17_24_40_/_0.98),rgb(9_13_23_/_0.99))]"), Ie = i(() => r.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-elevated)]" : "border-white/6"), Ve = i(() => r.value ? "text-[color:var(--ofx-text-subtle)]" : "text-white/42"), G = i(() => r.value ? "bg-[color:var(--ofx-border-strong)]" : "bg-white/18"), Le = i(() => r.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface)] text-[color:var(--ofx-text-muted)]" : "border-white/10 bg-white/[0.04] text-white/74"), Oe = i(() => r.value ? "text-[color:var(--ofx-text-subtle)]" : "text-white/48"), Te = i(() => r.value ? "bg-transparent text-xs font-medium text-[color:var(--ofx-text)] outline-none" : "bg-transparent text-xs font-medium text-white outline-none"), ze = i(() => r.value ? "bg-white" : "bg-[rgb(11_17_29)]"), Ae = i(() => r.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-overlay)]" : "border-white/12 bg-[rgb(10_16_29_/_0.98)]"), $e = i(() => r.value ? "text-[color:var(--ofx-text)] hover:bg-[color:var(--ofx-surface-elevated)]" : "text-white/88 hover:bg-white/[0.06]");
    function We(e) {
      v[e] = !v[e], V().then(() => {
        E(), J();
      });
    }
    function E() {
      if (!d.value) {
        D.value = A.value;
        return;
      }
      const e = [];
      d.value.forEachNodeAfterFilterAndSort((t) => {
        t.rowPinned || !t.data || e.push(t.data);
      }), D.value = e;
    }
    function J() {
      if (!d.value) return;
      const e = U.value.filter((t) => !t.dataColumn).map((t) => t.field);
      if (e.length)
        try {
          d.value.autoSizeColumns(["__hierarchy__", ...e], !0);
        } catch {
        }
    }
    function Q(e) {
      return e.dataColumn ? K(e) ? 112 : 124 : e.field === "uom" ? 58 : e.field === "keyFigure" ? 156 : e.field.endsWith("Description") ? 164 : e.field.endsWith("Id") ? 138 : Y.value.has(e.field) ? 78 : 104;
    }
    const He = i(() => [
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
        cellClass: Pe
      },
      ...U.value.map((e) => ({
        colId: e.field,
        field: e.field,
        headerName: re[`${e.field}\0${e.name}`] ? C(re[`${e.field}\0${e.name}`]) : e.name,
        minWidth: Q(e),
        width: Q(e),
        pinned: Y.value.has(e.field) ? "left" : void 0,
        sortable: e.enableSorting !== !1,
        filter: e.enableFiltering === !1 ? !1 : $(e) ? "agNumberColumnFilter" : "agTextColumnFilter",
        // Match both stable backend identifiers and translated text after a locale change.
        filterParams: e.field === "keyFigure" ? {
          textMatcher: ({ value: t, filterText: n, filterOption: a }) => n !== null && a != null && mt(String(t ?? ""), n, a)
        } : void 0,
        cellDataType: $(e) ? !1 : void 0,
        resizable: !0,
        lockPinned: !1,
        editable: (t) => t.node.rowPinned || !t.data ? !1 : H(t.data, e.field, e) && !te(t.data, e.field),
        valueFormatter: $(e) ? (t) => Fe(
          t.data,
          e.field,
          t.value
        ) : e.field === "keyFigure" ? (t) => de(String(t.value ?? ""), _.value) : void 0,
        cellStyle: (t) => t.node.rowPinned || !t.data ? void 0 : Ee(t.data, e.field, e),
        tooltipValueGetter: (t) => {
          var n;
          return (n = t.node) != null && n.rowPinned ? void 0 : _e(t.data, e.field);
        },
        headerClass: e.dataColumn ? ["ofx-ag-grid-header-cell", "is-right"] : ["ofx-ag-grid-header-cell"],
        cellClass: (t) => De(e, t)
      }))
    ]), Ge = i(() => ({
      initialState: he.value,
      rowHeight: Nt,
      headerHeight: It,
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
        toggleRow: We,
        isRowExpanded: (e) => e ? v[e] !== !1 : !0
      }
    }));
    function je(e) {
      d.value = e.api, R.value = e.api.isAnyFilterPresent(), E();
    }
    function qe(e) {
      me.value || J(), be(), E();
    }
    function Xe(e) {
      var t;
      R.value = ((t = d.value) == null ? void 0 : t.isAnyFilterPresent()) ?? !1, E();
    }
    function Ue(e) {
      E();
    }
    function w() {
      x.value = null;
    }
    function Z(e) {
      const t = String(e.editMode ?? "noEdit");
      return (t === "detailOrCellEdit" || t === "detailDisaggregatedOnly") && !!e.materialId || t === "detailAggregatedDisaggregated";
    }
    function ee(e) {
      return Ce.reduce((t, n) => t.endsWith(`-${n}`) ? t.slice(0, -n.length - 1) : t.endsWith(` (${n})`) ? t.slice(0, -n.length - 3) : t, e);
    }
    function Ye(e, t) {
      const n = ee(String(e.keyFigure ?? ""));
      if ((T.has(n) || z.has(n)) && !e.materialId && !ce(p.value.rows, e).length)
        return !1;
      if (T.has(n)) {
        const a = l.planningBook.columnDefs.find((o) => o.dataColumn && !K(o));
        return (a == null ? void 0 : a.field) === t.field;
      }
      return z.has(n) ? !K(t) : we.has(n) ? !0 : xe.has(n) ? !!e.materialId : Z(e);
    }
    function Je(e, t) {
      if (!l.detailsEnabled || e.rowKey === "__subtotal__" || !p.value.periodFields.includes(t)) return !1;
      const n = l.planningBook.columnDefs.find((a) => a.field === t);
      return l.mode === "demand" && (!n || ue(n)) ? !1 : l.mode === "supply" ? !!(n && Ye(e, n)) : Z(e);
    }
    function Qe(e) {
      var k;
      const t = String(e.colDef.field ?? ""), n = e.data, a = e.event instanceof MouseEvent ? e.event : null;
      if (a == null || a.preventDefault(), a == null || a.stopPropagation(), !n || !Je(n, t)) {
        w();
        return;
      }
      const o = (k = M.value) == null ? void 0 : k.getBoundingClientRect();
      if (!o || !a) return;
      const s = 172, f = 52, h = Math.min(Math.max(a.clientX - o.left, 12), Math.max(o.width - s - 12, 12)), m = Math.min(Math.max(a.clientY - o.top, 12), Math.max(o.height - f - 12, 12));
      x.value = {
        x: h,
        y: m,
        row: n,
        field: t
      };
    }
    function Ze(e) {
      var o;
      const t = e.data, n = String(e.colDef.field ?? ""), a = (o = t == null ? void 0 : t.unavailableReasons) == null ? void 0 : o[n];
      a && P("unavailable-edit", { reason: a });
    }
    function te(e, t) {
      if (l.mode !== "demand" || !l.pendingEdits.length) return !1;
      const n = Number(e[t] ?? 0), a = St(
        l.planningBook,
        e,
        t,
        n,
        n,
        { planId: "", viewName: l.planningBook.viewName }
      );
      return ke.value(a).length > 0;
    }
    function ne(e, t, n) {
      const a = l.planningBook.columnDefs.find((o) => o.field === t);
      !e || !(a != null && a.dataColumn) || !H(e, t, a) || !te(e, t) || P("request-edit", {
        row: e,
        field: t,
        resumeEditing: async () => {
          var s, f;
          await V();
          const o = (s = d.value) == null ? void 0 : s.getRowNode(e.rowKey);
          (o == null ? void 0 : o.rowIndex) != null && ((f = d.value) == null || f.startEditingCell({ rowIndex: o.rowIndex, colKey: t, key: n }));
        }
      });
    }
    function et(e) {
      e.node.rowPinned || ne(e.data, String(e.colDef.field ?? ""));
    }
    function tt(e) {
      const t = e.event;
      !(t instanceof KeyboardEvent) || e.node.rowPinned || t.ctrlKey || t.metaKey || t.altKey || t.target instanceof Element && t.target.closest('input, textarea, [contenteditable="true"]') || (t.key === "Enter" || t.key === "F2" || t.key === "Backspace" || t.key === "Delete" || t.key.length === 1) && ne(e.data, String(e.colDef.field ?? ""), t.key);
    }
    function nt() {
      if (!x.value) return;
      const { row: e, field: t } = x.value, n = ee(e.keyFigure), o = l.mode === "supply" && (T.has(n) || z.has(n)) && !e.materialId ? ce(p.value.rows, e) : void 0;
      P("request-details", { row: e, field: t, detailMaterialIds: o }), w();
    }
    function at(e) {
      var s, f, h, m, k;
      const t = String(e.colDef.field ?? ""), n = typeof e.oldValue == "number" ? e.oldValue : typeof e.oldValue == "string" && e.oldValue.trim() ? Number(e.oldValue.replace(/,/g, "")) : Number.NaN, a = Be(e.newValue, n), o = l.planningBook.columnDefs.find((N) => N.field === t);
      if (!o || !H(e.data, t, o)) {
        e.data[t] = e.oldValue, (s = d.value) == null || s.refreshCells({ columns: [t], force: !0 });
        return;
      }
      if (Number.isNaN(a)) {
        O.value = !0, e.data[t] = n, (f = d.value) == null || f.refreshCells({ columns: [t], force: !0 });
        return;
      }
      if (O.value = !1, t.length !== 0) {
        if (n === a) {
          e.data[t] = n, (h = d.value) == null || h.refreshCells({ columns: [t], force: !0 });
          return;
        }
        l.mode === "demand" ? e.data[t] = n : (e.data[t] = a, (m = e.data).updatedCells ?? (m.updatedCells = {}), e.data.updatedCells[t] = `Modified cell: from ${W(n)} to ${W(a)}`), P("edit", {
          row: e.data,
          field: t,
          oldValue: n,
          newValue: a
        }), (k = d.value) == null || k.refreshCells({
          columns: [t],
          force: !0
        });
      }
    }
    function ae(e) {
      var n;
      if (!x.value) return;
      const t = e.target;
      if (!(t instanceof Node)) {
        w();
        return;
      }
      (n = q.value) != null && n.contains(t) || w();
    }
    function le(e) {
      e.preventDefault();
    }
    return it(() => {
      var e;
      (e = M.value) == null || e.addEventListener("contextmenu", le, !0), window.addEventListener("pointerdown", ae, !0), window.addEventListener("resize", w), window.addEventListener("scroll", w, !0);
    }), rt(() => {
      var e;
      (e = M.value) == null || e.removeEventListener("contextmenu", le, !0), window.removeEventListener("pointerdown", ae, !0), window.removeEventListener("resize", w), window.removeEventListener("scroll", w, !0);
    }), (e, t) => (S(), B("div", {
      ref_key: "rootElement",
      ref: M,
      class: g(["relative flex min-h-0 flex-col overflow-hidden", Ne.value]),
      style: oe({ height: Ke.value }),
      onContextmenu: t[1] || (t[1] = st(() => {
      }, ["prevent"]))
    }, [
      O.value ? (S(), B("p", _t, F(c(C)("common.invalidNumber")), 1)) : L("", !0),
      u("div", {
        class: g(["shrink-0 border-b px-3 py-2", Ie.value])
      }, [
        u("div", Dt, [
          u("div", {
            class: g(["flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em]", Ve.value])
          }, [
            ie(e.$slots, "header-leading"),
            u("span", null, F(c(se)[l.planningBook.viewType] ? c(C)(c(se)[l.planningBook.viewType]) : l.planningBook.viewType), 1),
            u("span", {
              class: g(["h-1 w-1 rounded-full", G.value])
            }, null, 2),
            u("span", null, F(c(C)("common.rowsInView", { count: D.value.length })), 1),
            u("span", {
              class: g(["h-1 w-1 rounded-full", G.value])
            }, null, 2),
            u("span", null, F(c(C)(l.planningBook.autoSubmitChanges ? "common.automaticSave" : "common.saveInBatch")), 1),
            l.pendingEditCount ? (S(), B("span", {
              key: 0,
              class: g(["h-1 w-1 rounded-full", G.value])
            }, null, 2)) : L("", !0),
            l.pendingEditCount ? (S(), B("span", Pt, F(c(C)("common.pendingEdits", { count: l.pendingEditCount })), 1)) : L("", !0)
          ], 2),
          u("div", Mt, [
            ie(e.$slots, "header-actions"),
            u("label", {
              class: g(["inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs", Le.value])
            }, [
              u("span", {
                class: g(Oe.value)
              }, F(c(C)("common.subtotal")), 3),
              dt(u("select", {
                "onUpdate:modelValue": t[0] || (t[0] = (n) => b.value = n),
                class: g(Te.value)
              }, [
                (S(!0), B(ut, null, ct(l.planningBook.keyFigures, (n) => (S(), B("option", {
                  key: n,
                  value: n,
                  class: g(ze.value)
                }, F(c(de)(n, c(_))), 11, Rt))), 128))
              ], 2), [
                [ft, b.value]
              ])
            ], 2)
          ])
        ])
      ], 2),
      u("div", Kt, [
        (S(), gt(c(bt), {
          key: c(j),
          "locale-text": c(pe),
          class: "h-full min-h-0 w-full",
          "row-data": A.value,
          "column-defs": He.value,
          "grid-options": Ge.value,
          components: { planningBookTreeCellRenderer: xt },
          "pinned-bottom-row-data": Re.value,
          "get-row-id": (n) => {
            var a;
            return String(((a = n.data) == null ? void 0 : a.rowKey) ?? "");
          },
          theme: "legacy",
          onGridReady: je,
          onFirstDataRendered: qe,
          onFilterChanged: Xe,
          onSortChanged: Ue,
          onCellClicked: Ze,
          onCellDoubleClicked: et,
          onCellKeyDown: tt,
          onCellContextMenu: Qe,
          onCellValueChanged: at,
          onCellEditingStopped: ye
        }, null, 8, ["locale-text", "row-data", "column-defs", "grid-options", "components", "pinned-bottom-row-data", "get-row-id"]))
      ]),
      x.value ? (S(), B("div", {
        key: 1,
        ref_key: "contextMenuElement",
        ref: q,
        class: g(["absolute z-20 min-w-[10.75rem] overflow-hidden rounded-[12px] border shadow-[var(--ofx-shadow-lg)] backdrop-blur-xl", Ae.value]),
        style: oe({ left: `${x.value.x}px`, top: `${x.value.y}px` })
      }, [
        u("button", {
          type: "button",
          class: g(["flex w-full items-center px-3 py-2.5 text-left text-sm font-medium transition", $e.value]),
          onClick: nt
        }, [
          u("span", null, F(c(C)("common.showDetails")), 1)
        ], 2)
      ], 6)) : L("", !0)
    ], 38));
  }
});
export {
  Xt as default
};
