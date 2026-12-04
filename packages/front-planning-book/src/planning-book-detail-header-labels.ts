/** Standard supply-book detail columns; custom server captions remain unchanged. */
const portugueseDetailHeaders: Readonly<Record<string, string>> = {
  'Material Id': 'ID do material',
  'Order Id': 'ID da ordem',
  'Order Line Id': 'ID da linha da ordem',
  'Shipment Id': 'ID da remessa',
  'Shipment Line Id': 'ID da linha da remessa',
  'Location Id': 'ID do local',
  'Destination Location Id': 'ID do local de destino',
  'Origin Location Id': 'ID do local de origem',
  'Delivery Date': 'Data de entrega',
  'Expedition Date': 'Data de expedição',
  'Receipt Date': 'Data de recebimento',
  'Production Date': 'Data de produção',
  'Projected Release Date': 'Data prevista de liberação',
  'Commitment Release Date': 'Data prevista de liberação do empenho',
  'Release Period': 'Período de liberação',
  'Order Date': 'Data da ordem',
  'Physical Departure Date': 'Data de expedição',
  'Shipment Receipt Date': 'Data de recebimento da remessa',
  'Balance Bucket Start': 'Início do período de débito',
  'Departure Bucket Start': 'Início do período de expedição',
  'Receipt Bucket Start': 'Início do período de recebimento',
  'Production Version Id': 'ID da versão de produção',
  'Routing Id': 'ID do roteiro',
  'Routing Ids': 'IDs dos roteiros',
  'Bill of Materials Id': 'ID da lista de materiais',
  'BOM Ids': 'IDs das listas de materiais',
  'Production Resources': 'Recursos de produção',
  'Batch Id': 'ID do lote',
  'Priority': 'Prioridade',
  'Lead Time (days)': 'Prazo de entrega (dias)',
  'Viable Delivery (lead time)?': 'Entrega viável (prazo)?',
  'Source': 'Origem',
  'Quantity': 'Quantidade',
  'Ordered Quantity': 'Quantidade pedida',
  'Residual Order Quantity': 'Quantidade residual da ordem',
  'Shipment Quantity': 'Quantidade remessada',
  'Fulfilled Quantity': 'Quantidade atendida',
  'Initial Physical Stock': 'Estoque físico inicial',
  'Projected Physical Stock': 'Estoque físico projetado',
  'Free Projected Stock': 'Estoque livre projetado',
  'Blocked Stock': 'Estoque bloqueado',
  'Initial Free Stock': 'Estoque livre inicial',
  'Initial Blocked Stock': 'Estoque bloqueado inicial',
  'Stock Committed to Shipments': 'Estoque empenhado para remessas',
  'Planned Quantity': 'Quantidade planejada',
  'UOM': 'Unidade de medida',
};

/** Only translate known default captions; retain the original field and custom captions. */
export function localizePlanningBookDetailHeader(header: string, field: string | undefined, locale: string): string {
  if (locale !== 'pt-BR' || header !== field) return header;
  return portugueseDetailHeaders[header] ?? header;
}

const portugueseDetailSources: Readonly<Record<string, string>> = {
  'Persisted Aggregate': 'Total gravado',
  'Order Snapshot': 'Linha gravada da ordem',
  'Calculated Commitment': 'Empenho calculado',
};

export function localizePlanningBookDetailSource(value: string, locale: string): string {
  return locale === 'pt-BR' ? portugueseDetailSources[value] ?? value : value;
}
