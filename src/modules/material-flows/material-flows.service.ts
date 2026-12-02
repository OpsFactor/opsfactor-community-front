import { readableApiError } from '@opsfactor/front-core';
import { httpClient } from '../../services/community-authentication.service';
import type { SupplyPlan } from '../supply-planning/supply-plan.types';
import { SUPPLY_PLAN_ENDPOINTS } from '../supply-planning/supply-plan.types';
import { buildMaterialFlowsEndpoint, type MaterialFlows } from './material-flows.types';


/** Loads only the existing authoritative Community Supply Plan catalog. */
export async function getMaterialFlowsSupplyPlans(): Promise<SupplyPlan[]> {

  try {
    return await httpClient.request<SupplyPlan[]>(SUPPLY_PLAN_ENDPOINTS.list);
  } catch (error) {
    throw readableApiError(error, 'Unable to load Supply Plans for Material Flows.');
  }

}

/** Reads one backend-materialized origin-destination matrix without a browser-side filter or aggregation. */
export async function getMaterialFlows(supplyPlanId: number): Promise<MaterialFlows> {

  try {
    return await httpClient.request<MaterialFlows>(buildMaterialFlowsEndpoint(supplyPlanId));
  } catch (error) {
    throw readableApiError(error, 'Unable to load Material Flows.');
  }

}
