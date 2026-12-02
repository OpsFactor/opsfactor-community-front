/** Labels for known API enum values. Unknown values remain visible unchanged. */
const portuguese: Record<string, string> = {
  'NOT RELEASED': 'Não liberado', REGULAR: 'Regular', DISCONTINUED: 'Descontinuado',
  Internal: 'Interna', 'End Client': 'Cliente final', Distributor: 'Distribuidor',
  Supplier: 'Fornecedor', 'Commercial Region': 'Região comercial', 'Transshipment Point': 'Ponto de transbordo',
  STATUS_PRODUTO: 'Status do produto', Status: 'Status do produto',
  CARACTERISTICA: 'Característica do produto', Characteristic: 'Característica do produto',
  TIPO_LOCATION: 'Tipo de localidade', 'Location Type': 'Tipo de localidade',
  PAIS_ESTADO: 'País / estado', 'Country / State': 'País / estado',
};
const englishCriteria: Record<string, string> = {
  STATUS_PRODUTO: 'Material status', Status: 'Material status',
  CARACTERISTICA: 'Material characteristic', Characteristic: 'Material characteristic',
  TIPO_LOCATION: 'Location type', 'Location Type': 'Location type',
  PAIS_ESTADO: 'Country / state', 'Country / State': 'Country / state',
};

export function clusterEnumLabel(value: string, locale: string): string {
  const labels = locale === 'pt-BR' ? portuguese : englishCriteria;
  return Object.prototype.hasOwnProperty.call(labels, value) ? labels[value]! : value;
}
