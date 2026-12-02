import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ClusterScopeInspectorService } from '../src/modules/cluster-scope/cluster-scope.service.ts';

test('Clustering workspace uses only bounded Community definition snapshots', async () => {
  const calls: Array<{ path: string; options?: RequestInit }> = [];
  const httpClient = {
    request(path: string, options?: RequestInit) {
      calls.push({ path, options });
      return Promise.resolve([]);
    },
  };
  const service = new ClusterScopeInspectorService(httpClient as never);

  await service.getMaterialClusters();
  await service.getLocationClusters();
  await service.getMaterialCluster(42);
  await service.getLocationCluster(81);
  await service.getLocationClusterMembers(81);

  assert.deepEqual(calls, [
    { path: '/api/secured/materialclustering', options: undefined },
    { path: '/api/secured/locationclustering', options: undefined },
    { path: '/api/secured/materialclustering/42', options: undefined },
    { path: '/api/secured/locationclustering/81', options: undefined },
    { path: '/api/secured/location/cluster/81/locations', options: undefined },
  ]);
});

test('Clustering workspace loads the public material-characteristic catalog', async () => {
  const calls: Array<{ path: string; options?: RequestInit }> = [];
  const httpClient = {
    request(path: string, options?: RequestInit) {
      calls.push({ path, options });
      return Promise.resolve([]);
    },
  };
  const service = new ClusterScopeInspectorService(httpClient as never);

  await service.getMaterialCharacteristics();

  assert.deepEqual(calls, [
    { path: '/api/secured/material/characteristics', options: undefined },
  ]);
});

test('Clustering workspace writes full snapshots without a process discriminator', async () => {
  const calls: Array<{ path: string; options?: RequestInit }> = [];
  const httpClient = {
    request(path: string, options?: RequestInit) {
      calls.push({ path, options });
      return Promise.resolve('OK');
    },
  };
  const service = new ClusterScopeInspectorService(httpClient as never);

  await service.saveMaterialCluster({
    id: 42,
    description: 'Material scope',
    priority: 2,
    regraAlocacaoClusterDTOList: [{ id: 101, criterio: 'Status', caracteristicaDTO: { description: 'REGULAR' } }],
  });
  await service.saveLocationCluster({
    id: 81,
    description: 'Location scope',
    priority: 3,
    regraAlocacaoClusterDTOList: [{ id: 102, criterio: 'Country / State', pais: 'Country', estado: 'State' }],
  });
  await service.deleteMaterialCluster({ id: 42 });
  await service.deleteLocationCluster({ id: 81 });

  assert.equal(calls[0].path, '/api/secured/materialclustering/save');
  assert.equal(calls[0].options?.method, 'POST');
  assert.deepEqual(JSON.parse(String(calls[0].options?.body)), {
    id: 42,
    description: 'Material scope',
    priority: 2,
    regraAlocacaoClusterDTOList: [{ id: 101, criterio: 'Status', caracteristicaDTO: { description: 'REGULAR' } }],
    clusteringProfileId: '',
  });
  assert.equal(calls[1].path, '/api/secured/locationclustering/save');
  assert.equal(calls[1].options?.method, 'POST');
  assert.equal(calls[2].path, '/api/secured/materialclustering/delete');
  assert.equal(calls[2].options?.method, 'DELETE');
  assert.deepEqual(JSON.parse(String(calls[2].options?.body)), { id: 42, clusteringProfileId: '' });
  assert.equal(calls[3].path, '/api/secured/locationclustering/delete');
  assert.equal(calls[3].options?.method, 'DELETE');
  assert.deepEqual(JSON.parse(String(calls[3].options?.body)), { id: 81, clusteringProfileId: '' });
});

test('Clustering workspace keeps allocation and DFU endpoints outside its transport while reading selected members', async () => {
  const source = await import('node:fs/promises').then((fs) => fs.readFile(
    new URL('../src/modules/cluster-scope/cluster-scope.service.ts', import.meta.url),
    'utf8',
  ));

  for (const forbiddenFragment of [
    '/allocation',
    '/DFU',
    '/clustering/material/criteria',
    '/clustering/location/criteria',
  ]) {
    assert.equal(source.includes(forbiddenFragment), false, `Cluster editor must not use ${forbiddenFragment}`);
  }
  assert.match(source, /\/api\/secured\/material\/cluster\/\$\{encodeURIComponent\(String\(clusterId\)\)\}\/materials/);
});

test('Clustering page exposes one scheme with material and location dimensions', async () => {
  const source = await import('node:fs/promises').then((fs) => fs.readFile(
    new URL('../src/modules/cluster-scope/ClusterScopeInspectorPage.vue', import.meta.url),
    'utf8',
  ));

  assert.match(source, /DashboardPageLayout/);
  assert.match(source, /:eyebrow="t\('configuration'\)" :title="t\('title'\)"/);
  assert.match(source, /:description="t\('introduction'\)"/);
  assert.match(source, /clustering-workbench/);
  assert.match(source, /cluster-library/);
  assert.match(source, /t\('materialClusters'\)/);
  assert.match(source, /t\('locationClusters'\)/);
  assert.match(source, /OfxSelectField/);
  assert.match(source, /OfxEntityMultiSelect/);
  assert.match(source, /library-selectors/);
  assert.match(source, /#\$\{cluster\.id\}/);
  assert.match(source, /t\(activeDimension === 'material' \? 'newMaterial' : 'newLocation'\)/);
  assert.match(source, /OfxTextField v-model="materialDraft\.description" :label="t\('description'\)"/);
  assert.match(source, /OfxTextField v-model\.number="materialDraft\.priority" :label="t\('priority'\)"/);
  assert.match(source, /OfxTextField v-model\.number="locationDraft\.priority" :label="t\('priority'\)"/);
  assert.match(source, /t\('saveCluster'\)/);
  assert.match(source, /<OfxButton[^>]*variant="danger"[^>]*>\{\{ t\('deleteCluster'\) \}\}<\/OfxButton>/);
  assert.doesNotMatch(source, /process:\s*'DP'/);
  assert.doesNotMatch(source, /Demand Planning/);
  assert.doesNotMatch(source, /Pricing cluster/);
  assert.match(source, /'NOT RELEASED', 'REGULAR', 'DISCONTINUED'/);
  assert.match(source, /t\('addCharacteristic'\)/);
  assert.match(source, /getMaterialCharacteristics/);
  assert.match(source, /initialMaterialClusterId/);
  assert.match(source, /rule-summary/);
  assert.match(source, /materialRuleSubject/);
  assert.match(source, /materialRuleValues/);
  assert.equal(source.includes("'NEW'"), false);
  assert.match(source, /t\('deleteQuestion'\)/);
  assert.match(source, /loadSelectedMaterialClusterMembers/);
  assert.match(source, /t\('materialsInCluster'\)/);
  assert.match(source, /OfxDataTable/);
  assert.doesNotMatch(source, /Refresh library/);
  assert.doesNotMatch(source, /shared scheme\./);
  assert.doesNotMatch(source, /clustering\/material\/allocation/);
  assert.doesNotMatch(source, /clustering\/location\/allocation/);
  assert.doesNotMatch(source, /product\/characteristics/);
  assert.doesNotMatch(source, /location\/characteristics/);
  assert.doesNotMatch(source, /<select/);
  assert.doesNotMatch(source, /<input/);
});

test('Community cluster mutation normalizes hidden profile metadata without mutating its source DTO', async () => {
  let sentBody: Record<string, unknown> | null = null;
  const service = new ClusterScopeInspectorService({
    request(_path: string, options?: RequestInit) {
      sentBody = JSON.parse(String(options?.body));
      return Promise.resolve('OK');
    },
  } as never);
  const capturedDto = { id: 42, description: 'Scope', priority: 1, regraAlocacaoClusterDTOList: [], clusteringProfileId: 'OTHER_PROFILE' };

  await service.saveMaterialCluster(capturedDto);

  assert.equal(sentBody!.clusteringProfileId, '');
  assert.equal(capturedDto.clusteringProfileId, 'OTHER_PROFILE');
  assert.equal(sentBody!.id, 42);
});

test('Community configuration exposes cluster dimensions without a clustering-profile selector', () => {
  const page = readFileSync(new URL('../src/modules/cluster-scope/ClusterScopeInspectorPage.vue', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /v-model="[^"\n]*(?:clusteringProfile|perfilClusterizacao)/i);
  assert.doesNotMatch(page, /label="Clustering profile/i);
  assert.doesNotMatch(page, /fetchClusteringProfiles|ClusteringProfilesManager/);
});
