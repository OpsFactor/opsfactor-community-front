import { defineComponent as A, ref as b, reactive as U, watch as $, computed as i, nextTick as Y, onMounted as q, onBeforeUnmount as J, openBlock as n, createElementBlock as r, unref as w, createElementVNode as c, toDisplayString as d, createTextVNode as C, withDirectives as Q, vModelText as X, normalizeStyle as k, Fragment as T, renderList as E, normalizeClass as H, renderSlot as M } from "vue";
import { useI18n as Z } from "vue-i18n";
const ee = ["aria-label"], te = { class: "grid-toolbar" }, le = ["placeholder", "disabled"], ae = ["aria-expanded", "onClick"], ne = {
  key: 1,
  class: "tree-spacer",
  "aria-hidden": "true"
}, re = { class: "grid-empty" }, s = 42, I = 8, ce = /* @__PURE__ */ A({
  __name: "PlanningBookVirtualGrid",
  props: {
    rows: {},
    columns: {},
    emptyMessage: {},
    busy: { type: Boolean, default: !1 }
  },
  setup(v) {
    const u = v, { t: y } = Z(), h = b(null), S = b(520), x = b(0), m = b(""), o = U({});
    let g;
    $(() => u.rows, (e) => {
      const l = new Set(e.map((t) => t.rowKey));
      Object.keys(o).forEach((t) => {
        l.has(t) || delete o[t];
      }), e.forEach((t) => {
        t.hierarchyExpandable && o[t.rowKey] === void 0 && (o[t.rowKey] = !0);
      });
    }, { immediate: !0 });
    const K = i(() => new Map(u.rows.filter((e) => e.hierarchyParentRowKey !== void 0).map((e) => [e.rowKey, e.hierarchyParentRowKey])));
    function f(e, l) {
      var t;
      return (t = l.getValue) == null ? void 0 : t.call(l, e);
    }
    function L(e) {
      const l = m.value.trim().toLocaleLowerCase();
      return l.length === 0 || u.columns.some((t) => String(f(e, t) ?? "").toLocaleLowerCase().includes(l));
    }
    const F = i(() => {
      const e = new Set(u.rows.filter(L).map((l) => l.rowKey));
      return m.value.trim().length === 0 || [...e].forEach((l) => {
        let t = K.value.get(l);
        for (; t !== void 0; )
          e.add(t), t = K.value.get(t);
      }), e;
    });
    function O(e) {
      let l = e.hierarchyParentRowKey;
      for (; l !== void 0; ) {
        if (o[l] === !1) return !1;
        l = K.value.get(l);
      }
      return !0;
    }
    const p = i(() => u.rows.filter((e) => F.value.has(e.rowKey) && O(e))), V = i(() => Math.max(0, x.value - s)), B = i(() => Math.max(0, Math.floor(V.value / s) - I)), W = i(() => Math.min(p.value.length, Math.ceil((V.value + Math.max(0, S.value - s)) / s) + I)), D = i(() => p.value.slice(B.value, W.value)), _ = i(() => u.columns.map((e) => e.width ?? "9rem").join(" "));
    function G(e) {
      return e.id.startsWith("period:");
    }
    function N(e) {
      e.hierarchyExpandable && (o[e.rowKey] = !(o[e.rowKey] ?? !0));
    }
    function j(e) {
      x.value = e.currentTarget.scrollTop;
    }
    function R() {
      var e;
      S.value = Math.max(((e = h.value) == null ? void 0 : e.clientHeight) ?? 0, s * 3);
    }
    return $([p, m], () => {
      x.value = 0, h.value !== null && (h.value.scrollTop = 0), Y(R);
    }), q(() => {
      R(), g = new ResizeObserver(R), h.value !== null && g.observe(h.value);
    }), J(() => g == null ? void 0 : g.disconnect()), (e, l) => (n(), r("section", {
      class: "planning-book-virtual-grid",
      "aria-label": w(y)("common.planningBookGrid")
    }, [
      c("header", te, [
        c("span", null, d(w(y)("common.rowsInView", { count: p.value.length })), 1),
        c("label", null, [
          C(d(w(y)("common.filterVisibleBook")), 1),
          Q(c("input", {
            "onUpdate:modelValue": l[0] || (l[0] = (t) => m.value = t),
            type: "search",
            placeholder: w(y)("common.planningBookFilterPlaceholder"),
            disabled: v.busy
          }, null, 8, le), [
            [X, m.value]
          ])
        ])
      ]),
      p.value.length > 0 ? (n(), r("div", {
        key: 0,
        ref_key: "viewportElement",
        ref: h,
        class: "grid-viewport",
        onScroll: j
      }, [
        c("div", {
          class: "grid-content",
          style: k({ height: `${(p.value.length + 1) * s}px`, minWidth: "max-content" })
        }, [
          c("div", {
            class: "grid-row grid-header",
            style: k({ gridTemplateColumns: _.value })
          }, [
            (n(!0), r(T, null, E(v.columns, (t) => (n(), r("div", {
              key: t.id,
              class: H(t.headerClass)
            }, d(t.label), 3))), 128))
          ], 4),
          (n(!0), r(T, null, E(D.value, (t, z) => (n(), r("div", {
            key: t.rowKey,
            class: "grid-row grid-data-row",
            style: k({ gridTemplateColumns: _.value, transform: `translateY(${s + (B.value + z) * s}px)` })
          }, [
            (n(!0), r(T, null, E(v.columns, (a) => {
              var P;
              return n(), r("div", {
                key: a.id,
                class: H([a.cellClass, { "period-cell": G(a), "crosshatched-cell": (P = t.additionalClasses[a.id.slice(7)]) == null ? void 0 : P.includes("crosshatch") }])
              }, [
                a.hierarchy ? (n(), r("div", {
                  key: 0,
                  class: "hierarchy-cell",
                  style: k({ paddingInlineStart: `${t.hierarchyDepth * 1.35 + 0.35}rem` })
                }, [
                  t.hierarchyExpandable ? (n(), r("button", {
                    key: 0,
                    class: "tree-toggle",
                    type: "button",
                    "aria-expanded": o[t.rowKey] !== !1,
                    onClick: (oe) => N(t)
                  }, d(o[t.rowKey] === !1 ? "›" : "⌄"), 9, ae)) : (n(), r("span", ne)),
                  M(e.$slots, "cell", {
                    row: t,
                    column: a,
                    value: f(t, a)
                  }, () => [
                    C(d(f(t, a)), 1)
                  ], !0)
                ], 4)) : M(e.$slots, "cell", {
                  key: 1,
                  row: t,
                  column: a,
                  value: f(t, a)
                }, () => [
                  C(d(f(t, a)), 1)
                ], !0)
              ], 2);
            }), 128))
          ], 4))), 128))
        ], 4)
      ], 544)) : M(e.$slots, "empty", { key: 1 }, () => [
        c("p", re, d(v.emptyMessage ?? w(y)("common.noPlanningBookRows")), 1)
      ], !0)
    ], 8, ee));
  }
});
export {
  ce as default
};
