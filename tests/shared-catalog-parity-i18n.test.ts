import { legacyFrontFile } from './helpers/legacy-front-root.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

/** O Legado é um host independente; Community e Enterprise usam o pacote compartilhado. */
test('Shared i18n catalogs remain identical to their Legacy copies', () => {
  const legacyRoot = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const catalogs = [
    'calendar-labels', 'common', 'data-catalog-text', 'data-operations', 'demand-plan-template',
    'number-input', 'period-picker', 'plan-history', 'platform-error', 'process-status',
  ];
  for (const name of catalogs) {
    const legacy = readFileSync(resolve(legacyRoot, 'src/app/messages', `${name}.ts`), 'utf8').replace(/\r\n/g, '\n');
    const shared = readFileSync(new URL(`../packages/front-core/src/i18n/${name}.ts`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    assert.equal(shared, legacy, `O catálogo ${name} divergiu entre o Legado e o pacote compartilhado.`);
  }
});

test('Legacy and Enterprise administrative catalogs stay aligned', () => {
  const legacyRoot = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterpriseRoot = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? fileURLToPath(new URL('../../opsfactor-enterprise-front/', import.meta.url));
  const catalogs = [
    'user-role-labels', 'user-administration-messages', 'user-view-value-labels',
    'user-views-messages', 'user-views-extra-messages',
  ];
  for (const name of catalogs) {
    const path = `src/modules/admin/pages/${name}.ts`;
    const legacy = readFileSync(resolve(legacyRoot, path), 'utf8').replace(/\r\n/g, '\n');
    const enterprise = readFileSync(resolve(enterpriseRoot, path), 'utf8').replace(/\r\n/g, '\n');
    assert.equal(enterprise, legacy, `O catálogo ${name} divergiu entre Legado e Enterprise.`);
  }
});


test('process execution form messages stay aligned across all editions', () => {
  const legacyRoot = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterpriseRoot = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? fileURLToPath(new URL('../../opsfactor-enterprise-front/', import.meta.url));
  for (const path of ['src/modules/processes/pages/process-execution-form-messages.ts', 'src/modules/processes/pages/process-hierarchy-messages.ts']) {
  const community = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  for (const root of [legacyRoot, enterpriseRoot]) {
    assert.equal(readFileSync(resolve(root, path), 'utf8').replace(/\r\n/g, '\n'), community);
  }
  }
});

test('Workspace home catalogs match between the shared shell and legacy frontend', async () => {
  const { readFileSync } = await import('node:fs');
  const shared = readFileSync(new URL('../packages/front-shell/src/workspace-home-messages.ts', import.meta.url), 'utf8');
  const legacy = readFileSync(legacyFrontFile('src/app/pages/workspace-home-messages.ts'), 'utf8');
  assert.equal(shared, legacy);
  const { workspaceHomeMessages } = await import('../packages/front-shell/src/workspace-home-messages.ts');
  assert.equal(workspaceHomeMessages['pt-BR'].selectModule, 'Selecione um módulo');
});
