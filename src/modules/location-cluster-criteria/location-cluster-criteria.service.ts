import { readableApiError, type HttpClient } from '@opsfactor/front-core';
import {
  LOCATION_CLUSTER_CRITERIA_CATALOG_ENDPOINT,
  type CommunityLocationClusterCriterion,
} from './location-cluster-criteria.types';


/** Reads the raw allowed Location Cluster criterion enum once from the Community server. */
export class LocationClusterCriteriaCatalogService {
  private readonly httpClient: HttpClient;

  public constructor(httpClient: HttpClient) {

    this.httpClient = httpClient;
  }

  public async getCriteria(): Promise<CommunityLocationClusterCriterion[]> {

    try {
      return await this.httpClient.request<CommunityLocationClusterCriterion[]>(LOCATION_CLUSTER_CRITERIA_CATALOG_ENDPOINT);
    } catch (error) {
      throw readableApiError(error, 'Unable to load the Location Cluster criteria catalog.');
    }
  }
}
