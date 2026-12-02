import { readableApiError } from '@opsfactor/front-core';
import { httpClient } from '../../services/community-authentication.service';
import {
  buildCircularNetworkAlertsEndpoint,
  SUPPLY_NETWORK_VERSION_ENDPOINT,
  type CircularNetworkAlert,
  type SupplyNetworkVersion,
} from './network-diagnostics.types';


/** Loads only the existing Community selector; it does not trigger the diagnostic. */
export async function getSupplyNetworkVersions(): Promise<SupplyNetworkVersion[]> {

  try {
    return await httpClient.request<SupplyNetworkVersion[]>(SUPPLY_NETWORK_VERSION_ENDPOINT);
  } catch (error) {
    throw readableApiError(error, 'Unable to load Supply Network Versions.');
  }

}

/** Reads the raw Low Level Code circularity edges after an explicit user action. */
export async function getCircularNetworkAlerts(supplyNetworkVersionId: string): Promise<CircularNetworkAlert[]> {

  try {
    return await httpClient.request<CircularNetworkAlert[]>(
      buildCircularNetworkAlertsEndpoint(supplyNetworkVersionId),
    );
  } catch (error) {
    throw readableApiError(error, 'Unable to diagnose Supply Network circularity.');
  }

}
