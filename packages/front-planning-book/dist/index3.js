import { defineComponent as T, computed as i, ref as M, watch as V, openBlock as r, createBlock as f, unref as s, withCtx as d, createElementBlock as c, normalizeClass as m, toDisplayString as x, createCommentVNode as p, createElementVNode as y, createVNode as _, createTextVNode as w } from "vue";
import { AgGridVue as A } from "ag-grid-vue3";
import { ModuleRegistry as B, AllCommunityModule as O } from "ag-grid-community";
import { OfxModalDialog as R, OfxLoadingState as z, OfxButton as N } from "@opsfactor/front-shell";
const F = {
  class: "ofx-ag-grid ag-theme-quartz",
  style: { "--ofx-ag-grid-min-height": "420px" }
}, U = { class: "flex flex-wrap justify-end gap-3" }, W = /* @__PURE__ */ T({
  __name: "PlanningBookDetailsDialog",
  props: {
    open: { type: Boolean },
    details: {},
    title: {},
    description: { default: "" },
    themeMode: { default: "light" },
    isLoading: { type: Boolean, default: !1 },
    isSubmitting: { type: Boolean, default: !1 }
  },
  emits: ["close", "submit"],
  setup(S, { emit: L }) {
    B.registerModules([O]);
    const l = S, u = L, g = i(() => l.themeMode === "light"), a = M(null);
    V(
      () => l.details,
      (e) => {
        a.value = e ? JSON.parse(JSON.stringify(e)) : null;
      },
      { immediate: !0, deep: !0 }
    );
    function h(e) {
      if (typeof e.width == "number") return e.width;
      if (typeof e.width == "string") {
        const t = Number.parseInt(e.width, 10);
        if (Number.isFinite(t)) return t;
      }
      return 160;
    }
    function C(e) {
      const t = e.oldValue;
      if (typeof t == "number") {
        const o = Number(String(e.newValue).replace(/,/g, ""));
        return Number.isFinite(o) ? o : t;
      }
      return e.newValue;
    }
    const b = i(
      () => {
        var e;
        return (((e = a.value) == null ? void 0 : e.columnDefs) ?? []).map((t) => ({
          field: t.field,
          headerName: t.headerName ?? t.field ?? "",
          width: h(t),
          minWidth: Math.max(120, Math.min(h(t), 240)),
          editable: t.editable === !0,
          resizable: !0,
          sortable: !1,
          filter: !1,
          valueParser: C,
          headerClass: ["ofx-ag-grid-header-cell"],
          cellClass: ["ofx-ag-grid-body-cell"]
        }));
      }
    ), D = i(() => b.value.length > 0), n = i(() => {
      var e;
      switch ((e = a.value) == null ? void 0 : e.unavailabilityReason) {
        case "SUPPLY_PLAN_DETAILS_NOT_PERSISTED":
          return "No line-level detail was saved for this plan.";
        case "SUPPLY_PLAN_LINE_FULFILLMENT_NOT_DETERMINABLE":
          return "Part of the fulfillment is available only as a total. Its order-line allocation was not determined.";
        case "SUPPLY_PLAN_DETAILS_OUTSIDE_PERIOD":
          return "This key figure has no details for the selected period.";
        default:
          return "";
      }
    }), E = i(
      () => {
        var e;
        return (((e = a.value) == null ? void 0 : e.columnDefs) ?? []).some((t) => t.editable === !0);
      }
    ), P = i(() => g.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface)]" : "border-white/10 bg-[linear-gradient(180deg,rgb(17_24_40_/_0.98),rgb(9_13_23_/_0.99))]"), v = i(() => g.value ? "border-[color:var(--ofx-border)] text-[color:var(--ofx-text-muted)]" : "border-white/10 text-white/56");
    function k(e) {
      const t = e.api.getAllDisplayedColumns().map((o) => o.getColId());
      if (t.length)
        try {
          e.api.autoSizeColumns(t, !1);
        } catch {
        }
    }
    function I() {
      a.value && u("submit", a.value);
    }
    return (e, t) => (r(), f(s(R), {
      open: l.open,
      title: l.title,
      description: l.description,
      size: "xl",
      onClose: t[1] || (t[1] = (o) => u("close"))
    }, {
      footer: d(() => [
        y("div", U, [
          _(s(N), {
            variant: "secondary",
            icon: "close",
            onClick: t[0] || (t[0] = (o) => u("close"))
          }, {
            default: d(() => [...t[2] || (t[2] = [
              w(" Close ", -1)
            ])]),
            _: 1
          }),
          E.value ? (r(), f(s(N), {
            key: 0,
            variant: "primary",
            icon: "save",
            disabled: l.isLoading || l.isSubmitting || !a.value,
            onClick: I
          }, {
            default: d(() => [
              w(x(l.isSubmitting ? "Submitting..." : "Submit changes"), 1)
            ]),
            _: 1
          }, 8, ["disabled"])) : p("", !0)
        ])
      ]),
      default: d(() => [
        !l.isLoading && n.value ? (r(), c("p", {
          key: 0,
          role: "status",
          class: m(["mb-3 rounded-[14px] border px-4 py-3 text-sm", v.value])
        }, x(n.value), 3)) : p("", !0),
        l.isLoading ? (r(), f(s(z), {
          key: 1,
          label: "Loading detail lines"
        })) : a.value && D.value && (a.value.detailLines.length || !n.value) ? (r(), c("div", {
          key: 2,
          class: m(["overflow-hidden rounded-[14px] border", P.value])
        }, [
          y("div", F, [
            _(s(A), {
              class: "h-full min-h-0 w-full",
              "row-data": a.value.detailLines,
              "column-defs": b.value,
              "default-col-def": { suppressMovable: !0 },
              "grid-options": { rowHeight: 34, headerHeight: 34, enableCellTextSelection: !0, alwaysShowHorizontalScroll: !0, suppressCellFocus: !1 },
              theme: "legacy",
              onGridReady: k
            }, null, 8, ["row-data", "column-defs"])
          ])
        ], 2)) : n.value ? p("", !0) : (r(), c("div", {
          key: 3,
          class: m(["rounded-[14px] border border-dashed px-4 py-8 text-center text-sm", v.value])
        }, " No detail lines were returned for this cell. ", 2))
      ]),
      _: 1
    }, 8, ["open", "title", "description"]));
  }
});
export {
  W as default
};
