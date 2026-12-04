/** Fixed backend key-figure labels. Custom key figures are left untouched. */
const portugueseKeyFigures: Readonly<Record<string, string>> = {
  'Baseline': 'Previsão base',
  'New Products': 'Novos produtos',
  'Uplift': 'Acréscimo',
  'Demand Adjustment': 'Ajuste de demanda',
  'Direct Demand': 'Demanda direta',
  'Direct Demand / Working Day': 'Demanda direta / dia útil',
  'Direct Demand - Demand Plan': 'Demanda direta - plano de demanda',
  'Direct Demand - Sales Orders': 'Demanda direta - pedidos de venda',
  'Comparison Plan': 'Plano de comparação',
  'Client Orders': 'Pedidos de clientes',
  'Historical Sales': 'Vendas históricas',
  'Gross Sales': 'Vendas brutas',
  'Net Sales': 'Vendas líquidas',
  'Gross Average Price': 'Preço médio bruto',
  'Net Average Price': 'Preço médio líquido',
  'Total Demand': 'Demanda total',
  'Indirect Demand': 'Demanda indireta',
  'Stock': 'Estoque livre projetado',
  'Projected Physical Stock': 'Estoque físico projetado',
  'Stock in Days': 'Estoque em dias',
  'Safety Stock': 'Estoque de segurança',
  'Writeoff': 'Baixa',
  'Planned Inbound': 'Entrada planejada',
  'Planned Production': 'Produção planejada',
  'Inbound Orders': 'Ordens de entrada',
  'Outbound Orders': 'Ordens de saída',
  'In Transit Inbound': 'Entrada em trânsito',
  'Initial Physical Stock': 'Estoque físico inicial',
  'Initial Free Stock': 'Estoque livre inicial',
  'Initial Blocked Stock': 'Estoque bloqueado inicial',
  'Stock Committed to Shipments': 'Estoque empenhado para remessas',
  'Committed Stock Outbound': 'Saída de estoque empenhado',
  'Projected Shipment Outbound': 'Saída projetada de remessas',
  'Blocked Stock': 'Estoque bloqueado',
  'Blocked Stock Release': 'Liberação de estoque bloqueado',
  'Production Orders': 'Ordens de produção',
  'Planned Outbound': 'Saída planejada',
};
const portuguesePlans: Readonly<Record<string, string>> = {
  'Constrained Plan': 'Plano com restrições',
  'Unconstrained Plan': 'Plano sem restrições',
  'Working Plan': 'Plano de trabalho',
};

/**
 * Resolve fixed key figures and their optional plan suffix for presentation.
 * Unrecognized strings remain unchanged, including customer-defined figures.
 */
export function localizePlanningBookKeyFigure(value: string, locale: string): string {
  if (locale !== 'pt-BR') {
    return value.replace(/^Stock(?=$|-(?:Constrained|Unconstrained|Working) Plan| \((?:Constrained|Unconstrained|Working) Plan\))/, 'Free Projected Stock');
  }
  if (portugueseKeyFigures[value]) return portugueseKeyFigures[value];
  for (const [plan, translatedPlan] of Object.entries(portuguesePlans)) {
    for (const [prefix, suffix] of [['-', ''], [' (', ')']] as const) {
      const ending = prefix + plan + suffix;
      if (!value.endsWith(ending)) continue;
      const keyFigure = value.slice(0, -ending.length);
      if (portugueseKeyFigures[keyFigure]) return portugueseKeyFigures[keyFigure] + prefix + translatedPlan + suffix;
    }
  }
  return value;
}


// Precompute both plain and plan-qualified labels; filtering runs once per row.
const normalizedPortugueseKeyFigures = new Map<string, string>();
for (const key of Object.keys(portugueseKeyFigures)) {
  normalizedPortugueseKeyFigures.set(key.toLocaleLowerCase('pt-BR'), portugueseKeyFigures[key]);
  for (const plan of Object.keys(portuguesePlans)) {
    for (const ending of ['-' + plan, ' (' + plan + ')']) {
      const qualified = key + ending;
      normalizedPortugueseKeyFigures.set(qualified.toLocaleLowerCase('pt-BR'), localizePlanningBookKeyFigure(qualified, 'pt-BR'));
    }
  }
}

/**
 * Match canonical and Portuguese labels so a saved text filter remains valid
 * when the interface language changes. Unknown customer labels remain literal.
 */
export function matchesPlanningBookKeyFigureFilter(value: string, filterText: string, option: string): boolean {
  const normalize = (text: string) => text.toLocaleLowerCase('pt-BR');
  const normalizedValue = normalize(value);
  const variants = [normalizedValue, normalize(normalizedPortugueseKeyFigures.get(normalizedValue) ?? value),
    normalize(localizePlanningBookKeyFigure(value, 'en'))];
  const query = normalize(filterText);
  const positiveOption = option === 'notContains' ? 'contains' : option === 'notEqual' ? 'equals' : option;
  const matches = variants.some((candidate) => {
    switch (positiveOption) {
      case 'contains': return candidate.includes(query);
      case 'equals': return candidate === query;
      case 'startsWith': return candidate.startsWith(query);
      case 'endsWith': return candidate.endsWith(query);
      default: throw new Error('Unsupported key-figure filter: ' + option);
    }
  });
  return option === 'notContains' || option === 'notEqual' ? !matches : matches;
}
