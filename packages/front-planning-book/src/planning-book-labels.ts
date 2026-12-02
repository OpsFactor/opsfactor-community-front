/** Apenas colunas fixas são traduzidas; nomes de características continuam intactos. */
export const planningBookColumnMessageKeys: Record<string, string> = {
  'locationId\u0000Location Id': 'common.locationId',
  'locationDescription\u0000Location Description': 'common.locationDescription',
  'materialId\u0000Material Id': 'common.materialId',
  'materialDescription\u0000Material Description': 'common.materialDescription',
  'keyFigure\u0000Key Figure': 'common.keyFigure',
  'uom\u0000UOM': 'common.unitOfMeasure',
  'Average Historical Sales\u0000Average Historical Sales': 'common.averageHistoricalSales',
};

export const planningBookViewMessageKeys: Record<string, string> = {
  'Demand Planning Book': 'common.demandPlanningBook',
  'Supply Planning Book': 'common.supplyPlanningBook',
  'Production Planning Book': 'common.productionPlanningBook',
};

export const productionColumnMessageKeys: Record<string, string> = {
  resource: 'common.resource', sku: 'common.sku', description: 'common.description', line: 'common.line',
};
