/** Translate known planning concepts for display while preserving their API values. */
const ptLabels: Record<string, string> = {
  'Demand Planning Book': 'Área de trabalho do planejador de demanda',
  'Supply Planning Book': 'Área de trabalho do planejador de suprimentos',
  'Direct Demand': 'Demanda direta',
  'Baseline': 'Previsão base',
  'New Products': 'Novos produtos',
  'Uplift': 'Incremento',
  'Demand Adjustment': 'Ajuste de demanda',
  'Client Orders': 'Pedidos de clientes',
  'Historical Sales': 'Vendas históricas',
  'Direct Demand / Working Day': 'Demanda direta / dia útil',
  'Gross Sales': 'Vendas brutas',
  'Net Sales': 'Vendas líquidas',
  'Gross Average Price': 'Preço médio bruto',
  'Net Average Price': 'Preço médio líquido',
  'Total Demand': 'Demanda total',
  'Direct Demand - Demand Plan': 'Demanda direta - plano de demanda',
  'Direct Demand - Sales Orders': 'Demanda direta - pedidos de venda',
  'Indirect Demand': 'Demanda indireta',
  'Safety Stock': 'Estoque de segurança',
  'Stock': 'Estoque livre projetado',
  'Projected Physical Stock': 'Estoque físico projetado',
  'Writeoff': 'Baixa de estoque',
  'Production Orders': 'Ordens de produção',
  'Planned Production': 'Produção planejada',
  'Inbound Orders': 'Ordens de entrada',
  'Outbound Orders': 'Ordens de saída',
  'Planned Inbound': 'Entrada planejada',
  'In Transit Inbound': 'Remessas em trânsito a receber',
  'Shipments in Picking to Receive': 'Remessas em separação a receber',
  'Initial Physical Stock': 'Estoque físico inicial',
  'Initial Free Stock': 'Estoque livre inicial',
  'Initial Blocked Stock': 'Estoque bloqueado inicial',
  'Stock Committed to Shipments': 'Estoque empenhado para remessas',
  'Committed Stock Outbound': 'Saída de estoque empenhado',
  'Projected Shipment Outbound': 'Saída projetada de remessas',
  'Blocked Stock': 'Estoque bloqueado',
  'Blocked Stock Release': 'Liberação de estoque bloqueado',
  'Unconstrained Plan': 'Plano sem restrições',
  'Constrained Plan': 'Plano restrito',
  'Working Plan': 'Plano de trabalho',
  'Group by Characteristic': 'Agrupar por característica',
  'Do Not Show Characteristic': 'Não exibir característica',
};

/** Translate only known codes, retaining custom server-provided labels unchanged. */
export function userViewValueLabel(value: string, locale: string, defaultLabel = value): string {
  if (locale !== 'pt-BR') {
    if (value === 'Stock') return 'Free Projected Stock';
    if (value === 'In Transit Inbound') return 'Shipments in Transit to Receive';
    if (value.startsWith('Stock-')) {
      return defaultLabel.startsWith('Stock')
        ? 'Free Projected Stock' + defaultLabel.slice('Stock'.length)
        : 'Free Projected Stock' + value.slice('Stock'.length);
    }
    return defaultLabel;
  }
  const direct = ptLabels[value];
  if (direct) return direct;
  for (const plan of ['Unconstrained Plan', 'Constrained Plan', 'Working Plan']) {
    const suffix = `-${plan}`;
    if (value.endsWith(suffix)) {
      const figure = value.slice(0, -suffix.length);
      if (ptLabels[figure]) return `${ptLabels[figure]} (${ptLabels[plan]})`;
    }
  }
  return defaultLabel;
}
