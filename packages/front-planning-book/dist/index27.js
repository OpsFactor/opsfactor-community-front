import { ref as l, shallowRef as f, computed as v, watch as d, nextTick as p } from "vue";
import { AG_GRID_LOCALE_BR as L, AG_GRID_LOCALE_EN as g } from "@ag-grid-community/locale";
function G(o, e) {
  const t = l(e.value), u = f(), n = l(!1), r = v(() => t.value === "pt-BR" ? L : g);
  function a() {
    if (t.value === e.value) return;
    const i = o.value;
    if (i && !i.isDestroyed()) {
      if (i.getEditingCells().length) return;
      u.value = i.getState(), n.value = !0, o.value = null;
    }
    t.value = e.value;
  }
  d(e, () => {
    setTimeout(a, 0);
  });
  function s() {
    p(a);
  }
  function c() {
    n.value = !1;
  }
  return { gridLocale: t, localeText: r, initialState: u, restoringState: n, editingStopped: s, restored: c };
}
export {
  G as useLocalizedGrid
};
