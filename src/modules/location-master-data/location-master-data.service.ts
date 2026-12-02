import { readableApiError, type HttpClient } from '@opsfactor/front-core';
import { locationMasterDataEndpoint, type CommunityLocationMasterData } from './location-master-data.types';


/** Read-only transport for the complete Community location master-data snapshot. */
export class LocationMasterDataCatalogService {
  private readonly httpClient: HttpClient;

  public constructor(httpClient: HttpClient) {

    this.httpClient = httpClient;
  }

  public async getLocations(): Promise<CommunityLocationMasterData[]> {

    try {
      return await this.httpClient.request<CommunityLocationMasterData[]>(locationMasterDataEndpoint);
    } catch (error) {
      throw readableApiError(error, 'Unable to load locations.');
    }
  }
}
