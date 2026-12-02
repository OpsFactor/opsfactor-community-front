import { defineComponent as $e, computed as i, ref as y, reactive as Ge, watch as V, nextTick as A, onMounted as je, onBeforeUnmount as qe, openBlock as k, createElementBlock as S, withModifiers as Ue, normalizeStyle as te, normalizeClass as f, createElementVNode as d, renderSlot as ne, toDisplayString as E, createCommentVNode as L, withDirectives as Xe, Fragment as Ye, renderList as Je, vModelSelect as Qe, createVNode as Ze, unref as et } from "vue";
import { AgGridVue as tt } from "ag-grid-vue3";
import { ModuleRegistry as nt, AllCommunityModule as at } from "ag-grid-community";
import lt from "./index4.js";
import { applyPendingPlanningBookEdits as ot, createDemandPlanningBookConflictFinder as it } from "./index14.js";
import { buildPlanningBookSelectedCellDto as rt, isPlanningBookReadOnlyColumn as ae, collectPlanningBookGroupMaterialIds as le } from "./index13.js";
import { normalizePlanningBook as st, selectPlanningBookSubtotalContributors as dt, aggregatePlanningBookSubtotalField as ut } from "./index9.js";
const ct = { class: "flex flex-wrap items-center justify-between gap-3" }, ft = { key: 1 }, gt = { class: "flex flex-wrap items-center justify-end gap-2" }, pt = ["value"], ht = { class: "ofx-ag-grid ag-theme-quartz ofx-planning-book-grid min-h-0 flex-1" }, bt = 30, mt = 32, Ft = /* @__PURE__ */ $e({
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
  setup(oe, { emit: ie }) {
    nt.registerModules([at]);
    const l = oe, _ = ie, r = i(() => l.themeMode === "light"), c = y(null), B = y(null), T = y(null), b = Ge({}), m = y(""), F = y([]), v = y(null), z = y(!1), D = y(!1), re = ["Constrained Plan", "Unconstrained Plan", "Working Plan"], se = /* @__PURE__ */ new Set([
      "Planned Inbound",
      "Planned Production",
      "Production Orders"
    ]), de = /* @__PURE__ */ new Set([
      "Indirect Demand"
    ]), R = /* @__PURE__ */ new Set([
      "Initial Physical Stock",
      "Initial Free Stock",
      "Initial Blocked Stock"
    ]), M = /* @__PURE__ */ new Set([
      "Stock Committed to Shipments",
      "Blocked Stock",
      "Blocked Stock Release",
      "Projected Shipment Outbound",
      "Outbound Orders",
      "Inbound Orders"
    ]), g = i(() => {
      const e = st(l.planningBook);
      return l.mode === "demand" && ot(l.planningBook, e.rows, l.pendingEdits), e;
    }), ue = i(() => it(
      l.planningBook,
      l.pendingEdits,
      g.value.rows
    )), W = i(() => {
      const e = new Map(l.planningBook.columnDefs.map((a) => [a.field, a])), t = l.orderedFields.map((a) => e.get(a)).filter((a) => !!a), n = new Set(t.map((a) => a.field));
      return [
        ...t,
        ...l.planningBook.columnDefs.filter((a) => !n.has(a.field))
      ];
    }), H = i(() => /* @__PURE__ */ new Set([
      ...l.planningBook.columnDefs.filter((e) => e.pinnedLeft).map((e) => e.field),
      ...l.pinnedFields
    ]));
    V(
      g,
      (e) => {
        const t = new Set(e.rows.map((n) => n.rowKey));
        if (Object.keys(b).forEach((n) => {
          t.has(n) || delete b[n];
        }), !z.value) {
          e.rows.forEach((n) => {
            n.hasChildren && n.isPrimaryKeyFigureRow && (b[n.rowKey] = !1);
          }), z.value = !0;
          return;
        }
        e.rows.forEach((n) => {
          n.hasChildren && n.isPrimaryKeyFigureRow && b[n.rowKey] == null && (b[n.rowKey] = !1);
        });
      },
      { immediate: !0 }
    ), V(
      () => l.planningBook.keyFigures,
      (e) => {
        if (!e.length) {
          m.value = "";
          return;
        }
        e.includes(m.value) || (m.value = e[0]);
      },
      { immediate: !0, deep: !0 }
    );
    const ce = i(
      () => g.value.rows.filter((e) => e.ancestorKeys.every((t) => b[t] !== !1))
    ), N = i(() => D.value ? g.value.rows : ce.value);
    V(
      N,
      async (e) => {
        if (!c.value) {
          F.value = e;
          return;
        }
        await A(), w();
      },
      { immediate: !0 }
    );
    function $(e) {
      var t;
      return !!(e.dataColumn || (t = e.cellFilter) != null && t.includes("customFormatNumber"));
    }
    function P(e) {
      return e.cellClass === "pastPeriods" || e.field === "Average Historical Sales";
    }
    function K(e) {
      const t = typeof e == "number" ? e : Number(e ?? Number.NaN);
      return Number.isFinite(t) ? t.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }) : "";
    }
    function fe(e, t, n) {
      var a;
      return (a = e == null ? void 0 : e.unavailableReasons) != null && a[t] ? "N/A" : K(n);
    }
    function G(e) {
      if (typeof e == "number") return e;
      if (typeof e != "string") return Number(e ?? Number.NaN);
      const t = e.trim().replace(/,/g, "");
      return t.length === 0 ? 0 : Number(t);
    }
    function O(e, t, n) {
      var p, h, x, ee;
      if ((p = e.unavailableReasons) != null && p[t]) return !1;
      const a = (h = e.lockedCells) == null ? void 0 : h[t], s = (((x = e.additionalClasses) == null ? void 0 : x[t]) ?? []).includes("crosshatch"), u = String(e.editMode ?? "noEdit");
      return l.isSaving || a || s || ae(n) || u !== "cellEdit" && u !== "detailOrCellEdit" ? !1 : ((ee = l.isCellEditable) == null ? void 0 : ee.call(l, e, t, n)) ?? !0;
    }
    function ge(e, t, n) {
      var s, u, p, h;
      const a = {}, o = ((s = e.additionalClasses) == null ? void 0 : s[t]) ?? [];
      return n.dataColumn && (a.justifyContent = "flex-end", a.textAlign = "right", a.fontVariantNumeric = "tabular-nums"), (u = e.unavailableReasons) != null && u[t] && (a.background = r.value ? "linear-gradient(180deg, rgba(227, 102, 102, 0.16), rgba(255, 239, 239, 0.9))" : "linear-gradient(180deg, rgba(227, 102, 102, 0.18), rgba(102, 35, 45, 0.2))", a.color = r.value ? "rgba(132, 38, 50, 0.96)" : "rgba(255, 213, 219, 0.94)", a.fontWeight = "600"), o.includes("crosshatch") && (a.background = r.value ? "repeating-linear-gradient(135deg, rgba(148,163,184,0.18), rgba(148,163,184,0.18) 7px, rgba(226,232,240,0.55) 7px, rgba(226,232,240,0.55) 14px)" : "repeating-linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.06) 7px, rgba(255,255,255,0.02) 7px, rgba(255,255,255,0.02) 14px)", a.color = r.value ? "rgba(82,97,121,0.92)" : "rgba(206,216,238,0.72)"), (p = e.updatedCells) != null && p[t] && (a.background = r.value ? "linear-gradient(180deg, rgba(31, 135, 93, 0.14), rgba(226, 247, 239, 0.82))" : "linear-gradient(180deg, rgba(68, 204, 153, 0.18), rgba(27, 76, 61, 0.18))", a.boxShadow = r.value ? "inset 0 0 0 1px rgba(31, 135, 93, 0.22)" : "inset 0 0 0 1px rgba(68, 204, 153, 0.28)"), (h = e.lockedCells) != null && h[t] && (a.background = r.value ? "linear-gradient(180deg, rgba(211, 155, 42, 0.15), rgba(255, 248, 230, 0.9))" : "linear-gradient(180deg, rgba(238, 173, 68, 0.15), rgba(122, 82, 23, 0.16))", a.color = r.value ? "rgba(95, 67, 18, 0.96)" : "rgba(255, 235, 204, 0.9)"), Object.keys(a).length > 0 ? a : void 0;
    }
    function pe(e, t) {
      var n, a, o, s;
      return ((n = e.unavailableReasons) == null ? void 0 : n[t]) ?? ((a = e.lockedCells) == null ? void 0 : a[t]) ?? ((o = e.updatedCells) == null ? void 0 : o[t]) ?? ((s = e.toolTips) == null ? void 0 : s[t]) ?? void 0;
    }
    function he(e, t) {
      var a, o, s;
      const n = [
        "ofx-ag-grid-body-cell",
        e.dataColumn ? "is-right" : "is-left"
      ];
      return e.field === "keyFigure" && n.push("ofx-planning-book-key-figure-column"), (a = t.data) != null && a.isPrimaryKeyFigureRow && !e.dataColumn && n.push("ofx-planning-book-primary-row"), !((o = t.data) != null && o.isPrimaryKeyFigureRow) && e.field === "keyFigure" && n.push("ofx-planning-book-secondary-key-figure"), P(e) && n.push("ofx-planning-book-past-period"), (s = t.data) != null && s.isDetailedRow && n.push("ofx-planning-book-detailed-row"), t.node.rowPinned === "bottom" && n.push("ofx-planning-book-subtotal-row"), n;
    }
    function be(e) {
      var n;
      const t = ["ofx-ag-grid-body-cell", "is-center", "ofx-planning-book-hierarchy-column"];
      return (n = e.data) != null && n.isDetailedRow && t.push("ofx-planning-book-detailed-row"), e.node.rowPinned === "bottom" && t.push("ofx-planning-book-subtotal-row"), t;
    }
    function me() {
      const e = {
        rowKey: "__subtotal__",
        ancestorKeys: [],
        level: 0,
        treeDepth: 0,
        rowOrder: -1,
        hasChildren: !1,
        keyFigure: m.value,
        groupLabel: "Subtotal",
        isPrimaryKeyFigureRow: !0,
        isDetailedRow: !1,
        hierarchyVariant: "group-total",
        uom: l.planningBook.uom,
        editMode: "noEdit"
      };
      g.value.descriptorFields.forEach((n) => {
        e[n] = "";
      });
      const t = dt(
        g.value.rows,
        F.value,
        m.value,
        !D.value
      );
      return g.value.periodFields.forEach((n) => {
        const a = ut(
          l.planningBook,
          m.value,
          t,
          n
        );
        e[n] = a.value, a.unavailableReason && (e.unavailableReasons ?? (e.unavailableReasons = {}), e.unavailableReasons[n] = a.unavailableReason);
      }), e;
    }
    const ve = i(() => m.value ? [me()] : []), Ce = i(() => l.height == null ? "100%" : typeof l.height == "number" ? `${l.height}px` : l.height), ye = i(() => r.value ? "bg-[color:var(--ofx-surface)]" : "bg-[linear-gradient(180deg,rgb(17_24_40_/_0.98),rgb(9_13_23_/_0.99))]"), xe = i(() => r.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-elevated)]" : "border-white/6"), we = i(() => r.value ? "text-[color:var(--ofx-text-subtle)]" : "text-white/42"), I = i(() => r.value ? "bg-[color:var(--ofx-border-strong)]" : "bg-white/18"), ke = i(() => r.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface)] text-[color:var(--ofx-text-muted)]" : "border-white/10 bg-white/[0.04] text-white/74"), Se = i(() => r.value ? "text-[color:var(--ofx-text-subtle)]" : "text-white/48"), Fe = i(() => r.value ? "bg-transparent text-xs font-medium text-[color:var(--ofx-text)] outline-none" : "bg-transparent text-xs font-medium text-white outline-none"), Ee = i(() => r.value ? "bg-white" : "bg-[rgb(11_17_29)]"), _e = i(() => r.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface-overlay)]" : "border-white/12 bg-[rgb(10_16_29_/_0.98)]"), Be = i(() => r.value ? "text-[color:var(--ofx-text)] hover:bg-[color:var(--ofx-surface-elevated)]" : "text-white/88 hover:bg-white/[0.06]");
    function De(e) {
      b[e] = !b[e], A().then(() => {
        w(), j();
      });
    }
    function w() {
      if (!c.value) {
        F.value = N.value;
        return;
      }
      const e = [];
      c.value.forEachNodeAfterFilterAndSort((t) => {
        t.rowPinned || !t.data || e.push(t.data);
      }), F.value = e;
    }
    function j() {
      if (!c.value) return;
      const e = W.value.filter((t) => !t.dataColumn).map((t) => t.field);
      if (e.length)
        try {
          c.value.autoSizeColumns(["__hierarchy__", ...e], !0);
        } catch {
        }
    }
    function q(e) {
      return e.dataColumn ? P(e) ? 112 : 124 : e.field === "uom" ? 58 : e.field === "keyFigure" ? 156 : e.field.endsWith("Description") ? 164 : e.field.endsWith("Id") ? 138 : H.value.has(e.field) ? 78 : 104;
    }
    const Pe = i(() => [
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
        cellClass: be
      },
      ...W.value.map((e) => ({
        colId: e.field,
        field: e.field,
        headerName: e.name,
        minWidth: q(e),
        width: q(e),
        pinned: H.value.has(e.field) ? "left" : void 0,
        sortable: e.enableSorting !== !1,
        filter: e.enableFiltering === !1 ? !1 : $(e) ? "agNumberColumnFilter" : "agTextColumnFilter",
        resizable: !0,
        lockPinned: !1,
        editable: (t) => t.node.rowPinned || !t.data ? !1 : O(t.data, e.field, e) && !Y(t.data, e.field),
        valueFormatter: $(e) ? (t) => fe(
          t.data,
          e.field,
          t.value
        ) : void 0,
        cellStyle: (t) => t.node.rowPinned || !t.data ? void 0 : ge(t.data, e.field, e),
        tooltipValueGetter: (t) => {
          var n;
          return (n = t.node) != null && n.rowPinned ? void 0 : pe(t.data, e.field);
        },
        headerClass: e.dataColumn ? ["ofx-ag-grid-header-cell", "is-right"] : ["ofx-ag-grid-header-cell"],
        cellClass: (t) => he(e, t)
      }))
    ]), Re = i(() => ({
      rowHeight: bt,
      headerHeight: mt,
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
        toggleRow: De,
        isRowExpanded: (e) => e ? b[e] !== !1 : !0
      }
    }));
    function Me(e) {
      c.value = e.api, D.value = e.api.isAnyFilterPresent(), w();
    }
    function Ne(e) {
      j(), w();
    }
    function Ke(e) {
      var t;
      D.value = ((t = c.value) == null ? void 0 : t.isAnyFilterPresent()) ?? !1, w();
    }
    function Oe(e) {
      w();
    }
    function C() {
      v.value = null;
    }
    function U(e) {
      const t = String(e.editMode ?? "noEdit");
      return (t === "detailOrCellEdit" || t === "detailDisaggregatedOnly") && !!e.materialId || t === "detailAggregatedDisaggregated";
    }
    function X(e) {
      return re.reduce((t, n) => t.endsWith(`-${n}`) ? t.slice(0, -n.length - 1) : t.endsWith(` (${n})`) ? t.slice(0, -n.length - 3) : t, e);
    }
    function Ie(e, t) {
      const n = X(String(e.keyFigure ?? ""));
      if ((R.has(n) || M.has(n)) && !e.materialId && !le(g.value.rows, e).length)
        return !1;
      if (R.has(n)) {
        const a = l.planningBook.columnDefs.find((o) => o.dataColumn && !P(o));
        return (a == null ? void 0 : a.field) === t.field;
      }
      return M.has(n) ? !P(t) : de.has(n) ? !0 : se.has(n) ? !!e.materialId : U(e);
    }
    function Ve(e, t) {
      if (!l.detailsEnabled || e.rowKey === "__subtotal__" || !g.value.periodFields.includes(t)) return !1;
      const n = l.planningBook.columnDefs.find((a) => a.field === t);
      return l.mode === "demand" && (!n || ae(n)) ? !1 : l.mode === "supply" ? !!(n && Ie(e, n)) : U(e);
    }
    function Ae(e) {
      var x;
      const t = String(e.colDef.field ?? ""), n = e.data, a = e.event instanceof MouseEvent ? e.event : null;
      if (a == null || a.preventDefault(), a == null || a.stopPropagation(), !n || !Ve(n, t)) {
        C();
        return;
      }
      const o = (x = B.value) == null ? void 0 : x.getBoundingClientRect();
      if (!o || !a) return;
      const s = 172, u = 52, p = Math.min(Math.max(a.clientX - o.left, 12), Math.max(o.width - s - 12, 12)), h = Math.min(Math.max(a.clientY - o.top, 12), Math.max(o.height - u - 12, 12));
      v.value = {
        x: p,
        y: h,
        row: n,
        field: t
      };
    }
    function Le(e) {
      var o;
      const t = e.data, n = String(e.colDef.field ?? ""), a = (o = t == null ? void 0 : t.unavailableReasons) == null ? void 0 : o[n];
      a && _("unavailable-edit", { reason: a });
    }
    function Y(e, t) {
      if (l.mode !== "demand" || !l.pendingEdits.length) return !1;
      const n = Number(e[t] ?? 0), a = rt(
        l.planningBook,
        e,
        t,
        n,
        n,
        { planId: "", viewName: l.planningBook.viewName }
      );
      return ue.value(a).length > 0;
    }
    function J(e, t, n) {
      const a = l.planningBook.columnDefs.find((o) => o.field === t);
      !e || !(a != null && a.dataColumn) || !O(e, t, a) || !Y(e, t) || _("request-edit", {
        row: e,
        field: t,
        resumeEditing: async () => {
          var s, u;
          await A();
          const o = (s = c.value) == null ? void 0 : s.getRowNode(e.rowKey);
          (o == null ? void 0 : o.rowIndex) != null && ((u = c.value) == null || u.startEditingCell({ rowIndex: o.rowIndex, colKey: t, key: n }));
        }
      });
    }
    function Te(e) {
      e.node.rowPinned || J(e.data, String(e.colDef.field ?? ""));
    }
    function ze(e) {
      const t = e.event;
      !(t instanceof KeyboardEvent) || e.node.rowPinned || t.ctrlKey || t.metaKey || t.altKey || t.target instanceof Element && t.target.closest('input, textarea, [contenteditable="true"]') || (t.key === "Enter" || t.key === "F2" || t.key === "Backspace" || t.key === "Delete" || t.key.length === 1) && J(e.data, String(e.colDef.field ?? ""), t.key);
    }
    function We() {
      if (!v.value) return;
      const { row: e, field: t } = v.value, n = X(e.keyFigure), o = l.mode === "supply" && (R.has(n) || M.has(n)) && !e.materialId ? le(g.value.rows, e) : void 0;
      _("request-details", { row: e, field: t, detailMaterialIds: o }), C();
    }
    function He(e) {
      var s, u, p, h;
      const t = String(e.colDef.field ?? ""), n = typeof e.oldValue == "number" ? e.oldValue : G(e.oldValue), a = G(e.newValue), o = l.planningBook.columnDefs.find((x) => x.field === t);
      if (!o || !O(e.data, t, o)) {
        e.data[t] = e.oldValue, (s = c.value) == null || s.refreshCells({ columns: [t], force: !0 });
        return;
      }
      if (t.length === 0 || Number.isNaN(a) || n === a) {
        Number.isNaN(a) && (e.data[t] = n, (u = c.value) == null || u.refreshCells({
          columns: [t],
          force: !0
        }));
        return;
      }
      l.mode === "demand" ? e.data[t] = n : ((p = e.data).updatedCells ?? (p.updatedCells = {}), e.data.updatedCells[t] = `Modified cell: from ${K(n)} to ${K(a)}`), _("edit", {
        row: e.data,
        field: t,
        oldValue: n,
        newValue: a
      }), (h = c.value) == null || h.refreshCells({
        columns: [t],
        force: !0
      });
    }
    function Q(e) {
      var n;
      if (!v.value) return;
      const t = e.target;
      if (!(t instanceof Node)) {
        C();
        return;
      }
      (n = T.value) != null && n.contains(t) || C();
    }
    function Z(e) {
      e.preventDefault();
    }
    return je(() => {
      var e;
      (e = B.value) == null || e.addEventListener("contextmenu", Z, !0), window.addEventListener("pointerdown", Q, !0), window.addEventListener("resize", C), window.addEventListener("scroll", C, !0);
    }), qe(() => {
      var e;
      (e = B.value) == null || e.removeEventListener("contextmenu", Z, !0), window.removeEventListener("pointerdown", Q, !0), window.removeEventListener("resize", C), window.removeEventListener("scroll", C, !0);
    }), (e, t) => (k(), S("div", {
      ref_key: "rootElement",
      ref: B,
      class: f(["relative flex min-h-0 flex-col overflow-hidden", ye.value]),
      style: te({ height: Ce.value }),
      onContextmenu: t[1] || (t[1] = Ue(() => {
      }, ["prevent"]))
    }, [
      d("div", {
        class: f(["shrink-0 border-b px-3 py-2", xe.value])
      }, [
        d("div", ct, [
          d("div", {
            class: f(["flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em]", we.value])
          }, [
            ne(e.$slots, "header-leading"),
            d("span", null, E(l.planningBook.viewType), 1),
            d("span", {
              class: f(["h-1 w-1 rounded-full", I.value])
            }, null, 2),
            d("span", null, E(F.value.length) + " rows in view", 1),
            d("span", {
              class: f(["h-1 w-1 rounded-full", I.value])
            }, null, 2),
            d("span", null, E(l.planningBook.autoSubmitChanges ? "Automatic save" : "Save in batch"), 1),
            l.pendingEditCount ? (k(), S("span", {
              key: 0,
              class: f(["h-1 w-1 rounded-full", I.value])
            }, null, 2)) : L("", !0),
            l.pendingEditCount ? (k(), S("span", ft, E(l.pendingEditCount) + " pending edits", 1)) : L("", !0)
          ], 2),
          d("div", gt, [
            ne(e.$slots, "header-actions"),
            d("label", {
              class: f(["inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs", ke.value])
            }, [
              d("span", {
                class: f(Se.value)
              }, "Subtotal", 2),
              Xe(d("select", {
                "onUpdate:modelValue": t[0] || (t[0] = (n) => m.value = n),
                class: f(Fe.value)
              }, [
                (k(!0), S(Ye, null, Je(l.planningBook.keyFigures, (n) => (k(), S("option", {
                  key: n,
                  value: n,
                  class: f(Ee.value)
                }, E(n), 11, pt))), 128))
              ], 2), [
                [Qe, m.value]
              ])
            ], 2)
          ])
        ])
      ], 2),
      d("div", ht, [
        Ze(et(tt), {
          class: "h-full min-h-0 w-full",
          "row-data": N.value,
          "column-defs": Pe.value,
          "grid-options": Re.value,
          components: { planningBookTreeCellRenderer: lt },
          "pinned-bottom-row-data": ve.value,
          "get-row-id": (n) => {
            var a;
            return String(((a = n.data) == null ? void 0 : a.rowKey) ?? "");
          },
          theme: "legacy",
          onGridReady: Me,
          onFirstDataRendered: Ne,
          onFilterChanged: Ke,
          onSortChanged: Oe,
          onCellClicked: Le,
          onCellDoubleClicked: Te,
          onCellKeyDown: ze,
          onCellContextMenu: Ae,
          onCellValueChanged: He
        }, null, 8, ["row-data", "column-defs", "grid-options", "components", "pinned-bottom-row-data", "get-row-id"])
      ]),
      v.value ? (k(), S("div", {
        key: 0,
        ref_key: "contextMenuElement",
        ref: T,
        class: f(["absolute z-20 min-w-[10.75rem] overflow-hidden rounded-[12px] border shadow-[var(--ofx-shadow-lg)] backdrop-blur-xl", _e.value]),
        style: te({ left: `${v.value.x}px`, top: `${v.value.y}px` })
      }, [
        d("button", {
          type: "button",
          class: f(["flex w-full items-center px-3 py-2.5 text-left text-sm font-medium transition", Be.value]),
          onClick: We
        }, [...t[2] || (t[2] = [
          d("span", null, "Show details", -1)
        ])], 2)
      ], 6)) : L("", !0)
    ], 38));
  }
});
export {
  Ft as default
};
