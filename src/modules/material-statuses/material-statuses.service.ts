import { readableApiError, type HttpClient } from '@opsfactor/front-core';
import { MATERIAL_STATUS_CATALOG_ENDPOINT, type CommunityMaterialStatus } from './material-statuses.types';


/** Reads the raw allowed Material Status enum from the Community server once. */
export class MaterialStatusesInspectorService {
  private readonly httpClient: HttpClient;

  public constructor(httpClient: HttpClient) {

    this.httpClient = httpClient;
  }

  public async getStatuses(): Promise<CommunityMaterialStatus[]> {

    try {
      return await this.httpClient.request<CommunityMaterialStatus[]>(MATERIAL_STATUS_CATALOG_ENDPOINT);
    } catch (error) {
      throw readableApiError(error, 'Unable to load the Material Status catalog.');
    }
  }
}
