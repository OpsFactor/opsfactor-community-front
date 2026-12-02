import { readableApiError, type HttpClient } from '@opsfactor/front-core';
import {
  CLUSTER_LOCATION_PLANNING_PARAMETERS_ENDPOINT,
  type CommunityClusterLocationPlanningParameter,
} from './cluster-location-planning-parameters.types';


/** Reads only the Community administrative cluster planning-parameter snapshot. */
export class ClusterLocationPlanningParametersInspectorService {
  private readonly httpClient: HttpClient;

  public constructor(httpClient: HttpClient) {

    this.httpClient = httpClient;
  }

  public async getParameters(): Promise<CommunityClusterLocationPlanningParameter[]> {

    try {
      return await this.httpClient.request<CommunityClusterLocationPlanningParameter[]>(
        CLUSTER_LOCATION_PLANNING_PARAMETERS_ENDPOINT,
      );
    } catch (error) {
      throw readableApiError(error, 'Unable to load Location Cluster planning parameters.');
    }
  }
}
