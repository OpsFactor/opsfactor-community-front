import { readableApiError, type HttpClient } from '@opsfactor/front-core';
import type {
  CommunityGlobalParametersSaveRequest,
  CommunityGlobalParametersSnapshot,
} from './global-parameters.types';

export const GLOBAL_PARAMETERS_ENDPOINT = '/api/secured/configs/parameters';


/** Reads and replaces the one server-owned Community Global Parameters snapshot. */
export class GlobalParametersService {
  private readonly httpClient: HttpClient;

  public constructor(httpClient: HttpClient) {

    this.httpClient = httpClient;

  }

  public async getSnapshot(): Promise<CommunityGlobalParametersSnapshot> {

    try {
      return await this.httpClient.request<CommunityGlobalParametersSnapshot>(GLOBAL_PARAMETERS_ENDPOINT);
    } catch (error) {
      throw readableApiError(error, 'Unable to load the Global Parameters snapshot.');
    }

  }

  /** Sends only a reviewed Community payload; callers must reload after success. */
  public async saveSnapshot(
    request: CommunityGlobalParametersSaveRequest,
  ): Promise<CommunityGlobalParametersSnapshot> {

    try {
      return await this.httpClient.request<CommunityGlobalParametersSnapshot>(GLOBAL_PARAMETERS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
    } catch (error) {
      throw readableApiError(error, 'Unable to save the Global Parameters snapshot.');
    }

  }
}
