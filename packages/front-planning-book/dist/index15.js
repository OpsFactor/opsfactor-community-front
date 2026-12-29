const b = {
  Baseline: "Previsão base",
  "New Products": "Novos produtos",
  Uplift: "Acréscimo",
  "Demand Adjustment": "Ajuste de demanda",
  "Sell-out Adjustment": "Ajuste por sell-out",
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
  "In Transit Inbound": "Remessas em trânsito a receber",
  "Shipments in Picking to Receive": "Remessas em separação a receber",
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
}, g = {
  Stock: "Free Projected Stock",
  "In Transit Inbound": "Shipments in Transit to Receive"
}, k = {
  "In Transit Inbound": "Entrada em trânsito"
}, d = (e) => e.toLocaleLowerCase("pt-BR"), m = /* @__PURE__ */ new Map(), p = /* @__PURE__ */ new Map(), u = " (Reference Plan)", P = " (Plano de referência)";
function f(e, o, n, a) {
  const t = { en: o, pt: n, previousPt: a }, s = {
    en: o + u,
    pt: n + P,
    previousPt: a && a + P
  };
  m.set(e, t), m.set(e + u, s), p.set(d(e), t), p.set(d(e + u), s);
}
for (const [e, o] of Object.entries(b)) {
  const n = g[e] ?? e, a = k[e];
  f(e, n, o, a);
  for (const [t, s] of Object.entries(S))
    for (const [r, l] of [["-", ""], [" (", ")"]]) {
      const c = r + t + l, i = r + s + l;
      f(
        e + c,
        n + c,
        o + i,
        a && a + i
      );
    }
}
function h(e, o) {
  const n = m.get(e);
  return n ? o === "pt-BR" ? n.pt : n.en : e;
}
function q(e, o, n) {
  const a = d(e), t = p.get(a), s = t ? [a, d(t.pt), d(t.en)] : [a];
  t != null && t.previousPt && s.push(d(t.previousPt));
  const r = d(o), l = n === "notContains" ? "contains" : n === "notEqual" ? "equals" : n, c = s.some((i) => {
    switch (l) {
      case "contains":
        return i.includes(r);
      case "equals":
        return i === r;
      case "startsWith":
        return i.startsWith(r);
      case "endsWith":
        return i.endsWith(r);
      default:
        throw new Error("Unsupported key-figure filter: " + n);
    }
  });
  return n === "notContains" || n === "notEqual" ? !c : c;
}
export {
  h as localizePlanningBookKeyFigure,
  q as matchesPlanningBookKeyFigureFilter
};
