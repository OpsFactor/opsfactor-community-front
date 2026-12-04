const r = {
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
}, m = {
  "Constrained Plan": "Plano com restrições",
  "Unconstrained Plan": "Plano sem restrições",
  "Working Plan": "Plano de trabalho"
};
function P(e, a) {
  if (a !== "pt-BR")
    return e.replace(/^Stock(?=$|-(?:Constrained|Unconstrained|Working) Plan| \((?:Constrained|Unconstrained|Working) Plan\))/, "Free Projected Stock");
  if (r[e]) return r[e];
  for (const [n, o] of Object.entries(m))
    for (const [d, i] of [["-", ""], [" (", ")"]]) {
      const t = d + n + i;
      if (!e.endsWith(t)) continue;
      const c = e.slice(0, -t.length);
      if (r[c]) return r[c] + d + o + i;
    }
  return e;
}
const l = /* @__PURE__ */ new Map();
for (const e of Object.keys(r)) {
  l.set(e.toLocaleLowerCase("pt-BR"), r[e]);
  for (const a of Object.keys(m))
    for (const n of ["-" + a, " (" + a + ")"]) {
      const o = e + n;
      l.set(o.toLocaleLowerCase("pt-BR"), P(o, "pt-BR"));
    }
}
function p(e, a, n) {
  const o = (s) => s.toLocaleLowerCase("pt-BR"), d = o(e), i = [
    d,
    o(l.get(d) ?? e),
    o(P(e, "en"))
  ], t = o(a), c = n === "notContains" ? "contains" : n === "notEqual" ? "equals" : n, u = i.some((s) => {
    switch (c) {
      case "contains":
        return s.includes(t);
      case "equals":
        return s === t;
      case "startsWith":
        return s.startsWith(t);
      case "endsWith":
        return s.endsWith(t);
      default:
        throw new Error("Unsupported key-figure filter: " + n);
    }
  });
  return n === "notContains" || n === "notEqual" ? !u : u;
}
export {
  P as localizePlanningBookKeyFigure,
  p as matchesPlanningBookKeyFigureFilter
};
