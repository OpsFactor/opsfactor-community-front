import { httpClient } from '@/services/community-authentication.service';
import type { Catalogs, Config, Row } from './transport-network';

const base = '/api/secured/transport-network';

/** Reads the editable snapshot and the allowed reference IDs under the same authorization. */
export function readNetwork() {

  return Promise.all([httpClient.request<Config>(base + '/config'), httpClient.request<Catalogs>(base + '/options')]);

}

/** The server returns the complete validated snapshot after a partial batch. */
export function writeNetwork(change: Config, remove: boolean) {

  return httpClient.request<Config>(base + (remove ? '/config/delete' : '/config/upsert'), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(change),
  });

}

export function previewNetwork(selection: Row) {

  return httpClient.request<Row>(base + '/preview', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(selection),
  });

}
