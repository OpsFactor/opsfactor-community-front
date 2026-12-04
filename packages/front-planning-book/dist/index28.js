const o = {
  "locationId\0Location Id": "common.locationId",
  "locationDescription\0Location Description": "common.locationDescription",
  "materialId\0Material Id": "common.materialId",
  "materialDescription\0Material Description": "common.materialDescription",
  "keyFigure\0Key Figure": "common.keyFigure",
  "uom\0UOM": "common.unitOfMeasure",
  "Average Historical Sales\0Average Historical Sales": "common.averageHistoricalSales"
}, n = {
  "Demand Planning Book": "common.demandPlanningBook",
  "Supply Planning Book": "common.supplyPlanningBook",
  "Production Planning Book": "common.productionPlanningBook"
}, i = {
  resource: "common.resource",
  sku: "common.sku",
  description: "common.description",
  line: "common.line"
};
export {
  o as planningBookColumnMessageKeys,
  n as planningBookViewMessageKeys,
  i as productionColumnMessageKeys
};
