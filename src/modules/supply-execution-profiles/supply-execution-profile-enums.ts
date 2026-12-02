/** Translate known backend enum values without changing the submitted code. */
const enumMessageKey: Readonly<Record<string, string>> = {
  "Heuristic": "heuristic",
  "Optimizer": "optimizer",
  "Process Chain": "enumProcessChain",
  "Constrained Plan": "constrainedPlan",
  "Unconstrained Plan": "unconstrainedPlanOption",
  "Min/Max": "minMax",
  "Average Stock": "averageStock",
  "Largest by Period": "largestPeriod",
  "Client Orders over fixed Horizon": "ordersFixedHorizon",
  "Demand Plan only": "demandPlanOnly",
  "Client Orders only": "clientOrdersOnly",
  "Demand Plan + Client Orders": "demandPlanOrders",
  "Total Hours / Day": "hoursPerDay",
  "Quantity in UOM": "quantityUom",
  "Shift Allocation / Day": "shiftPerDay",
  "Location Level": "locationLevelOption",
  "Location / Date Level": "locationDate",
  "Propagate Demand to Internal Locations": "internalLocations",
  "Propagate Demand to Commercial Regions": "commercialRegions",
  "Linear": "linear",
  "Exponential": "exponential",
  "Simplified Tax Calculation": "simplifiedTax",
  "ICMS Calculation": "icmsCalculation",
  "Gross Sales": "grossSales",
  "Net Sales": "netSales",
  "Combinatorial Model": "combinatorialModel",
  "Select work version": "selectWorkVersion",
};

export function supplyExecutionEnumOptions(items: readonly string[], translate: (key: string) => string): Array<{ value: string; label: string }> {
  return items.map((value) => ({ value, label: enumMessageKey[value] ? translate(enumMessageKey[value]) : value }));
}
