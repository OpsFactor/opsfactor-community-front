import { readableApiError, type HttpClient } from '@opsfactor/front-core';
import type {
  CommunityHistoricalSelloutReport,
  CommunityHistoricalSelloutReportRequest,
} from './historical-sellout.types';

export const historicalSelloutReportEndpoint = '/api/secured/historical/sellout';


/** Transport for the read-only Community historical sell-out report. */
export class HistoricalSelloutReportService {

  private readonly httpClient: HttpClient;

  public constructor(httpClient: HttpClient) {

    this.httpClient = httpClient;

  }

  public async getReport(
    request: CommunityHistoricalSelloutReportRequest,
  ): Promise<CommunityHistoricalSelloutReport> {

    try {
      return await this.httpClient.request<CommunityHistoricalSelloutReport>(historicalSelloutReportEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
    } catch (error) {
      throw readableApiError(error, 'Unable to load the historical sell-out report.');
    }

  }

}
