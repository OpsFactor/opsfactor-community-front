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

const normalize = (text: string) => text.toLocaleLowerCase('pt-BR');
const labelsByCode = new Map<string, { en: string; pt: string }>();
const labelsByNormalizedCode = new Map<string, { en: string; pt: string }>();
const referenceSuffix = ' (Reference Plan)';
const portugueseReferenceSuffix = ' (Plano de referência)';

function registerLabels(code: string, en: string, pt: string): void {
  const labels = { en, pt };
  const referenceLabels = { en: en + referenceSuffix, pt: pt + portugueseReferenceSuffix };
  labelsByCode.set(code, labels);
  labelsByCode.set(code + referenceSuffix, referenceLabels);
  labelsByNormalizedCode.set(normalize(code), labels);
  labelsByNormalizedCode.set(normalize(code + referenceSuffix), referenceLabels);
}

// Plan and reference qualifiers only apply to fixed key figures.
for (const [code, portuguese] of Object.entries(portugueseKeyFigures)) {
  const english = code === 'Stock' ? 'Free Projected Stock' : code;
  registerLabels(code, english, portuguese);
  for (const [plan, translatedPlan] of Object.entries(portuguesePlans)) {
    for (const [prefix, suffix] of [['-', ''], [' (', ')']] as const) {
      const ending = prefix + plan + suffix;
      registerLabels(code + ending, english + ending, portuguese + prefix + translatedPlan + suffix);
    }
  }
}

/** Resolve fixed key figures and optional plan qualifiers, leaving customer figures unchanged. */
export function localizePlanningBookKeyFigure(value: string, locale: string): string {
  const labels = labelsByCode.get(value);
  return labels ? (locale === 'pt-BR' ? labels.pt : labels.en) : value;
}

/**
 * Match canonical and localized labels so a saved text filter remains valid
 * when the interface language changes. Unknown customer labels remain literal.
 */
export function matchesPlanningBookKeyFigureFilter(value: string, filterText: string, option: string): boolean {
  const normalizedValue = normalize(value);
  const labels = labelsByNormalizedCode.get(normalizedValue);
  const variants = labels ? [normalizedValue, normalize(labels.pt), normalize(labels.en)] : [normalizedValue];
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
