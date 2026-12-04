import { defineComponent as ie, ref as E, watch as F, reactive as oe, computed as r, openBlock as _, createElementBlock as L, normalizeStyle as ne, normalizeClass as h, toDisplayString as v, unref as c, createCommentVNode as se, createElementVNode as i, renderSlot as ue, createBlock as de, nextTick as $ } from "vue";
import { useI18n as ce } from "vue-i18n";
import { useLocalizedGrid as fe } from "./index26.js";
import { productionColumnMessageKeys as z } from "./index27.js";
import { parseLocalizedNumber as me } from "@opsfactor/front-core";
import { AgGridVue as he } from "ag-grid-vue3";
import { ModuleRegistry as ge, AllCommunityModule as pe } from "ag-grid-community";
import be from "./index6.js";
const ve = {
  key: 0,
  role: "alert",
  class: "px-3 py-2 text-sm text-red-600"
}, xe = { class: "flex flex-wrap items-center justify-between gap-3" }, ye = { class: "flex flex-wrap items-center justify-end gap-2" }, Ce = { class: "ofx-ag-grid ag-theme-quartz ofx-planning-book-grid min-h-0 flex-1" }, Ee = /* @__PURE__ */ ie({
  __name: "ProductionPlanningBookGrid",
  props: {
    workbook: {},
    height: {},
    isSaving: { type: Boolean },
    themeMode: { default: "light" }
  },
  emits: ["edit"],
  setup(T, { emit: B }) {
    ge.registerModules([pe]);
    const n = T, M = B, { locale: g, t: f } = ce(), x = E(!1), o = E(null), { gridLocale: k, localeText: P, initialState: G, restoringState: I, editingStopped: K, restored: W } = fe(o, g);
    F(g, () => {
      var e, t;
      (e = o.value) != null && e.getEditingCells().length || (t = o.value) == null || t.refreshCells({ force: !0 });
    });
    function H() {
      $(() => {
        var e;
        return (e = o.value) == null ? void 0 : e.refreshCells({ force: !0 });
      }), K();
    }
    const s = oe({}), y = ["resource", "sku", "description", "line"], p = r(() => n.themeMode === "light"), j = r(() => [
      "flex min-h-0 flex-col overflow-hidden",
      p.value ? "bg-[color:var(--ofx-surface)]" : "bg-[linear-gradient(180deg,rgb(17_24_40_/_0.98),rgb(9_13_23_/_0.99))]"
    ]), A = r(() => [
      "shrink-0 px-3 py-2",
      p.value ? "border-b border-[color:var(--ofx-border)]" : "border-b border-white/6"
    ]), O = r(() => [
      "flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em]",
      p.value ? "text-[color:var(--ofx-text-soft)]" : "text-white/42"
    ]), w = r(() => [
      "h-1 w-1 rounded-full",
      p.value ? "bg-[color:var(--ofx-border-strong)]" : "bg-white/18"
    ]), S = r(() => {
      const e = n.workbook.dados;
      return e.map((l, a) => {
        var V;
        const d = Number(l.$$treeLevel ?? 0), m = [];
        for (let b = a - 1; b >= 0; b -= 1) {
          const D = e[b], C = Number(D.$$treeLevel ?? 0);
          if (C < d && m.unshift(String(D.key ?? `${b}`)), C === 0 && C < d) break;
        }
        const ae = Number(((V = e[a + 1]) == null ? void 0 : V.$$treeLevel) ?? -1);
        return {
          ...l,
          rowKey: String(l.key ?? `${a}`),
          treeDepth: d,
          ancestorKeys: m,
          hasChildren: ae > d,
          baseVisible: l.showLine !== !1,
          isEditable: l.isEditable === !0,
          line: typeof l.line == "string" ? l.line : void 0
        };
      });
    });
    F(
      S,
      (e) => {
        Object.keys(s).forEach((t) => {
          delete s[t];
        }), e.forEach((t) => {
          t.hasChildren && (s[t.rowKey] = !0);
        });
      },
      { immediate: !0 }
    );
    const N = r(
      () => S.value.filter((e) => e.baseVisible && e.ancestorKeys.every((t) => s[t] !== !1))
    ), u = r(
      () => n.workbook.columnDefs.map((e) => e.name).filter((e) => !["level", ...y].includes(e))
    ), q = r(() => N.value.length), J = r(() => n.height == null ? "100%" : typeof n.height == "number" ? `${n.height}px` : n.height);
    function Q(e) {
      s[e] = !s[e];
    }
    function U(e, t) {
      const l = typeof e == "number" ? e : Number(e ?? Number.NaN);
      return Number.isFinite(l) ? (t == null ? void 0 : t.line) === "% capacity" ? `${(l * 100).toLocaleString(g.value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%` : l.toLocaleString(g.value, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }) : "";
    }
    function X(e, t) {
      return me(e, k.value, t);
    }
    function Y() {
      if (o.value)
        try {
          o.value.autoSizeColumns(["__hierarchy__", ...y], !0);
        } catch {
        }
    }
    function R(e) {
      return u.value.includes(e) ? 124 : e === "description" ? 220 : e === "line" ? 168 : e === "resource" ? 128 : e === "sku" ? 124 : 120;
    }
    const Z = r(() => [
      {
        colId: "__hierarchy__",
        field: "rowKey",
        headerName: "",
        width: 46,
        minWidth: 46,
        maxWidth: 46,
        pinned: "left",
        sortable: !1,
        filter: !1,
        resizable: !1,
        editable: !1,
        lockPinned: !0,
        cellRenderer: "productionPlanningTreeCellRenderer",
        headerClass: ["ofx-ag-grid-header-cell", "ofx-planning-book-hierarchy-header"],
        cellClass: ["ofx-ag-grid-body-cell", "is-center", "ofx-planning-book-hierarchy-column"]
      },
      ...n.workbook.columnDefs.filter((e) => e.name !== "level").map((e) => ({
        colId: e.name,
        field: e.name,
        headerName: u.value.includes(e.name) ? e.name.slice(0, 10) : z[e.name] ? f(z[e.name]) : e.name,
        width: R(e.name),
        minWidth: R(e.name),
        pinned: y.includes(e.name) ? "left" : void 0,
        sortable: !1,
        filter: !1,
        cellDataType: u.value.includes(e.name) ? !1 : void 0,
        resizable: !0,
        editable: (t) => {
          var l;
          return !!((l = t.data) != null && l.isEditable) && u.value.includes(e.name) && e.enableCellEdit !== !1;
        },
        valueFormatter: u.value.includes(e.name) ? (t) => U(t.value, t.data) : void 0,
        headerClass: u.value.includes(e.name) ? ["ofx-ag-grid-header-cell", "is-right"] : ["ofx-ag-grid-header-cell"],
        cellClass: (t) => {
          var l;
          return [
            "ofx-ag-grid-body-cell",
            u.value.includes(e.name) ? "is-right" : "is-left",
            ((l = t.data) == null ? void 0 : l.line) === "% capacity" ? "ofx-planning-book-secondary-key-figure" : ""
          ];
        }
      }))
    ]), ee = r(() => ({
      initialState: G.value,
      rowHeight: 30,
      headerHeight: 32,
      enableCellTextSelection: !0,
      suppressRowClickSelection: !0,
      suppressCellFocus: !1,
      animateRows: !1,
      stopEditingWhenCellsLoseFocus: !0,
      alwaysShowHorizontalScroll: !0,
      context: {
        toggleRow: Q,
        isRowExpanded: (e) => e ? s[e] !== !1 : !0
      }
    }));
    function te(e) {
      o.value = e.api;
    }
    function le(e) {
      if (I.value) {
        W();
        return;
      }
      $(() => {
        Y();
      });
    }
    function re(e) {
      var d, m;
      const t = String(e.colDef.field ?? ""), l = typeof e.oldValue == "number" ? e.oldValue : typeof e.oldValue == "string" && e.oldValue.trim() ? Number(e.oldValue.replace(/,/g, "")) : Number.NaN, a = X(e.newValue, l);
      if (t.length !== 0) {
        if (Number.isNaN(a)) {
          x.value = !0, e.data[t] = e.oldValue, (d = o.value) == null || d.refreshCells({ columns: [t], force: !0 });
          return;
        }
        if (x.value = !1, a === l) {
          e.data[t] = l, (m = o.value) == null || m.refreshCells({ columns: [t], force: !0 });
          return;
        }
        e.data[t] = a, M("edit", { row: e.data, field: t, oldValue: l, newValue: a });
      }
    }
    return (e, t) => (_(), L("div", {
      class: h(j.value),
      style: ne({ height: J.value })
    }, [
      x.value ? (_(), L("p", ve, v(c(f)("common.invalidNumber")), 1)) : se("", !0),
      i("div", {
        class: h(A.value)
      }, [
        i("div", xe, [
          i("div", {
            class: h(O.value)
          }, [
            i("span", null, v(c(f)("common.productionPlanningBook")), 1),
            i("span", {
              class: h(w.value)
            }, null, 2),
            i("span", null, v(c(f)("common.rowsInView", { count: q.value })), 1),
            i("span", {
              class: h(w.value)
            }, null, 2),
            i("span", null, v(c(f)("common.automaticSave")), 1)
          ], 2),
          i("div", ye, [
            ue(e.$slots, "header-actions")
          ])
        ])
      ], 2),
      i("div", Ce, [
        (_(), de(c(he), {
          key: c(k),
          "locale-text": c(P),
          class: "h-full min-h-0 w-full",
          "row-data": N.value,
          "column-defs": Z.value,
          components: { productionPlanningTreeCellRenderer: be },
          "grid-options": ee.value,
          "get-row-id": (l) => {
            var a;
            return String(((a = l.data) == null ? void 0 : a.rowKey) ?? "");
          },
          theme: "legacy",
          onGridReady: te,
          onFirstDataRendered: le,
          onCellValueChanged: re,
          onCellEditingStopped: H
        }, null, 8, ["locale-text", "row-data", "column-defs", "components", "grid-options", "get-row-id"]))
      ])
    ], 6));
  }
});
export {
  Ee as default
};
