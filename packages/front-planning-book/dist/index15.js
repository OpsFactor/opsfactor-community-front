const p = {
  Baseline: "Previsão base",
  "New Products": "Novos produtos",
  Uplift: "Acréscimo",
  "Demand Adjustment": "Ajuste de demanda",
  "Direct Demand": "Demanda direta",
  "Direct Demand / Working Day": "Demanda direta / dia útil",
  "Direct Demand - Demand Plan": "Demanda direta - plano de demanda",
  "Direct Demand - Sales Orders": "Demanda direta - pedidos de venda",
  "Comparison Plan": "Plano de comparação",
  "Client Orders": "Pedidos de clientes",
  "Historical Sales": "Vendas históricas",
  "Gross Sales": "Vendas brutas",
  "Net Sales": "Vendas líquidas",
  "Gross Average Price": "Preço médio bruto",
  "Net Average Price": "Preço médio líquido",
  "Total Demand": "Demanda total",
  "Indirect Demand": "Demanda indireta",
  Stock: "Estoque livre projetado",
  "Projected Physical Stock": "Estoque físico projetado",
  "Stock in Days": "Estoque em dias",
  "Safety Stock": "Estoque de segurança",
  Writeoff: "Baixa",
  "Planned Inbound": "Entrada planejada",
  "Planned Production": "Produção planejada",
  "Inbound Orders": "Ordens de entrada",
  "Outbound Orders": "Ordens de saída",
  "In Transit Inbound": "Entrada em trânsito",
  "Initial Physical Stock": "Estoque físico inicial",
  "Initial Free Stock": "Estoque livre inicial",
  "Initial Blocked Stock": "Estoque bloqueado inicial",
  "Stock Committed to Shipments": "Estoque empenhado para remessas",
  "Committed Stock Outbound": "Saída de estoque empenhado",
  "Projected Shipment Outbound": "Saída projetada de remessas",
  "Blocked Stock": "Estoque bloqueado",
  "Blocked Stock Release": "Liberação de estoque bloqueado",
  "Production Orders": "Ordens de produção",
  "Planned Outbound": "Saída planejada"
}, S = {
  "Constrained Plan": "Plano com restrições",
  "Unconstrained Plan": "Plano sem restrições",
  "Working Plan": "Plano de trabalho"
}, r = (e) => e.toLocaleLowerCase("pt-BR"), u = /* @__PURE__ */ new Map(), m = /* @__PURE__ */ new Map(), c = " (Reference Plan)", b = " (Plano de referência)";
function f(e, t, a) {
  const n = { en: t, pt: a }, o = { en: t + c, pt: a + b };
  u.set(e, n), u.set(e + c, o), m.set(r(e), n), m.set(r(e + c), o);
}
for (const [e, t] of Object.entries(p)) {
  const a = e === "Stock" ? "Free Projected Stock" : e;
  f(e, a, t);
  for (const [n, o] of Object.entries(S))
    for (const [d, s] of [["-", ""], [" (", ")"]]) {
      const i = d + n + s;
      f(e + i, a + i, t + d + o + s);
    }
}
function k(e, t) {
  const a = u.get(e);
  return a ? t === "pt-BR" ? a.pt : a.en : e;
}
function q(e, t, a) {
  const n = r(e), o = m.get(n), d = o ? [n, r(o.pt), r(o.en)] : [n], s = r(t), i = a === "notContains" ? "contains" : a === "notEqual" ? "equals" : a, P = d.some((l) => {
    switch (i) {
      case "contains":
        return l.includes(s);
      case "equals":
        return l === s;
      case "startsWith":
        return l.startsWith(s);
      case "endsWith":
        return l.endsWith(s);
      default:
        throw new Error("Unsupported key-figure filter: " + a);
    }
  });
  return a === "notContains" || a === "notEqual" ? !P : P;
}
export {
  k as localizePlanningBookKeyFigure,
  q as matchesPlanningBookKeyFigureFilter
};
