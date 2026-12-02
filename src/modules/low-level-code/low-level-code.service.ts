import { readableApiError, type HttpClient } from '@opsfactor/front-core';
import {
  buildLowLevelCodeMaterialEndpoint,
  type CommunityLowLevelCodeSnapshot,
} from './low-level-code.types';


/** Read-only transport for a single explicit Low Level Code material diagnostic. */
export class LowLevelCodeInspectorService {
  private readonly httpClient: HttpClient;

  public constructor(httpClient: HttpClient) {

    this.httpClient = httpClient;
  }

  public async getMaterialSnapshot(
    supplyNetworkVersionId: string,
    materialId: string,
  ): Promise<CommunityLowLevelCodeSnapshot> {

    try {
      return await this.httpClient.request<CommunityLowLevelCodeSnapshot>(
        buildLowLevelCodeMaterialEndpoint(supplyNetworkVersionId, materialId),
      );
    } catch (error) {
      throw readableApiError(error, 'Unable to load the Low Level Code material diagnostic.');
    }
  }
}
