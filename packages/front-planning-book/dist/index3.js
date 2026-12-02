import { defineComponent as H, ref as b, computed as d, watch as C, openBlock as n, createBlock as m, unref as l, withCtx as f, createElementBlock as p, normalizeClass as x, toDisplayString as u, createCommentVNode as g, createElementVNode as w, createVNode as Y, createTextVNode as k } from "vue";
import { useI18n as J } from "vue-i18n";
import { localizePlanningBookDetailSource as W, localizePlanningBookDetailHeader as $ } from "./index26.js";
import { useLocalizedGrid as j } from "./index27.js";
import { parseLocalizedNumber as q } from "@opsfactor/front-core";
import { AgGridVue as K } from "ag-grid-vue3";
import { ModuleRegistry as Q, AllCommunityModule as X } from "ag-grid-community";
import { OfxModalDialog as Z, OfxLoadingState as ee, OfxButton as E } from "@opsfactor/front-shell";
const te = {
  class: "ofx-ag-grid ag-theme-quartz",
  style: { "--ofx-ag-grid-min-height": "420px" }
}, le = {
  key: 4,
  role: "alert",
  class: "px-3 py-2 text-sm text-red-600"
}, ae = { class: "flex flex-wrap justify-end gap-3" }, me = /* @__PURE__ */ H({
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
  setup(P, { emit: B }) {
    Q.registerModules([X]);
    const a = P, v = B, { locale: h, t: i } = J(), y = b(null), { gridLocale: _, localeText: I, initialState: T, restoringState: M, editingStopped: z, restored: A } = j(y, h), s = b(!1), S = d(() => a.themeMode === "light"), o = b(null);
    C(
      () => a.details,
      (t) => {
        s.value = !1, o.value = t ? JSON.parse(JSON.stringify(t)) : null;
      },
      { immediate: !0, deep: !0 }
    ), C(() => a.open, (t) => {
      t || (s.value = !1);
    });
    function L(t) {
      if (typeof t.width == "number") return t.width;
      if (typeof t.width == "string") {
        const e = Number.parseInt(t.width, 10);
        if (Number.isFinite(e)) return e;
      }
      return 160;
    }
    function O(t) {
      const e = t.oldValue;
      if (typeof e == "number") {
        const r = q(t.newValue, _.value, e);
        return s.value = Number.isNaN(r), s.value ? e : r;
      }
      return t.newValue;
    }
    const N = d(
      () => {
        var t;
        return (((t = o.value) == null ? void 0 : t.columnDefs) ?? []).map((e) => ({
          field: e.field,
          headerName: $(e.headerName ?? e.field ?? "", e.field, h.value),
          valueFormatter: e.field === "Source" && (e.headerName ?? e.field) === e.field ? (r) => W(String(r.value ?? ""), h.value) : void 0,
          width: L(e),
          minWidth: Math.max(120, Math.min(L(e), 240)),
          editable: e.editable === !0,
          cellDataType: !1,
          resizable: !0,
          sortable: !1,
          filter: !1,
          valueParser: O,
          headerClass: ["ofx-ag-grid-header-cell"],
          cellClass: ["ofx-ag-grid-body-cell"]
        }));
      }
    ), V = d(() => N.value.length > 0), c = d(() => {
      var t;
      switch ((t = o.value) == null ? void 0 : t.unavailabilityReason) {
        case "SUPPLY_PLAN_DETAILS_NOT_PERSISTED":
          return i("common.planningBookDetailsNotPersisted");
        case "SUPPLY_PLAN_LINE_FULFILLMENT_NOT_DETERMINABLE":
          return i("common.planningBookLineFulfillmentUnresolved");
        case "SUPPLY_PLAN_DETAILS_OUTSIDE_PERIOD":
          return i("common.planningBookDetailsOutsidePeriod");
        default:
          return "";
      }
    }), R = d(
      () => {
        var t;
        return (((t = o.value) == null ? void 0 : t.columnDefs) ?? []).some((e) => e.editable === !0);
      }
    ), F = d(() => S.value ? "border-[color:var(--ofx-border)] bg-[color:var(--ofx-surface)]" : "border-white/10 bg-[linear-gradient(180deg,rgb(17_24_40_/_0.98),rgb(9_13_23_/_0.99))]"), D = d(() => S.value ? "border-[color:var(--ofx-border)] text-[color:var(--ofx-text-muted)]" : "border-white/10 text-white/56");
    function U(t) {
      if (y.value = t.api, M.value) {
        A();
        return;
      }
      const e = t.api.getAllDisplayedColumns().map((r) => r.getColId());
      if (e.length)
        try {
          t.api.autoSizeColumns(e, !1);
        } catch {
        }
    }
    function G() {
      !o.value || s.value || v("submit", o.value);
    }
    return (t, e) => (n(), m(l(Z), {
      open: a.open,
      title: a.title,
      description: a.description,
      size: "xl",
      onClose: e[1] || (e[1] = (r) => v("close"))
    }, {
      footer: f(() => [
        w("div", ae, [
          Y(l(E), {
            variant: "secondary",
            icon: "close",
            onClick: e[0] || (e[0] = (r) => v("close"))
          }, {
            default: f(() => [
              k(u(l(i)("common.close")), 1)
            ]),
            _: 1
          }),
          R.value ? (n(), m(l(E), {
            key: 0,
            variant: "primary",
            icon: "save",
            disabled: a.isLoading || a.isSubmitting || !o.value || s.value,
            onClick: G
          }, {
            default: f(() => [
              k(u(l(i)(a.isSubmitting ? "common.submitting" : "common.submitChanges")), 1)
            ]),
            _: 1
          }, 8, ["disabled"])) : g("", !0)
        ])
      ]),
      default: f(() => [
        !a.isLoading && c.value ? (n(), p("p", {
          key: 0,
          role: "status",
          class: x(["mb-3 rounded-[14px] border px-4 py-3 text-sm", D.value])
        }, u(c.value), 3)) : g("", !0),
        a.isLoading ? (n(), m(l(ee), {
          key: 1,
          label: l(i)("common.loadingDetails")
        }, null, 8, ["label"])) : o.value && V.value && (o.value.detailLines.length || !c.value) ? (n(), p("div", {
          key: 2,
          class: x(["overflow-hidden rounded-[14px] border", F.value])
        }, [
          w("div", te, [
            (n(), m(l(K), {
              key: l(_),
              "locale-text": l(I),
              class: "h-full min-h-0 w-full",
              "row-data": o.value.detailLines,
              "column-defs": N.value,
              "default-col-def": { suppressMovable: !0 },
              "grid-options": { initialState: l(T), rowHeight: 34, headerHeight: 34, enableCellTextSelection: !0, alwaysShowHorizontalScroll: !0, suppressCellFocus: !1 },
              theme: "legacy",
              onGridReady: U,
              onCellEditingStopped: l(z)
            }, null, 8, ["locale-text", "row-data", "column-defs", "grid-options", "onCellEditingStopped"]))
          ])
        ], 2)) : c.value ? g("", !0) : (n(), p("div", {
          key: 3,
          class: x(["rounded-[14px] border border-dashed px-4 py-8 text-center text-sm", D.value])
        }, u(l(i)("common.noDetailLines")), 3)),
        s.value ? (n(), p("p", le, u(l(i)("common.invalidNumber")), 1)) : g("", !0)
      ]),
      _: 1
    }, 8, ["open", "title", "description"]));
  }
});
export {
  me as default
};
