import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { supplyExecutionProfileMessages } from '../src/modules/supply-execution-profiles/supply-execution-profile-messages.ts';

test('Community and Enterprise spell the location saving status correctly', async () => {
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT;
  const file = 'src/modules/supply-network/pages/supply-execution-profile-messages.ts';
  const url = enterprise ? pathToFileURL(enterprise + '/' + file) : new URL('../../opsfactor-enterprise-front/' + file, import.meta.url);
  const { supplyExecutionProfileMessages: enterpriseMessages } = await import(url.href);
  for (const messages of [supplyExecutionProfileMessages, enterpriseMessages]) {
    assert.equal(messages['pt-BR'].savingLocation, 'Salvando localidade...');
    assert.equal(messages.en.savingLocation, 'Saving location...');
  }
});

test('Supply execution profile catalogs and enum translators match all editions', () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const enterprise = process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front';
  for (const filename of ['supply-execution-profile-messages.ts', 'supply-execution-profile-enums.ts']) {
    const shared = readFileSync(new URL('../src/modules/supply-execution-profiles/' + filename, import.meta.url), 'utf8');
    for (const root of [legacy, enterprise]) {
      const source = readFileSync(root + '/src/modules/supply-network/pages/' + filename, 'utf8');
      const expected = root === legacy
        ? source.replace('"savingLocation": "Salvanda localidade..."', '"savingLocation": "Salvando localidade..."')
        : source;
      assert.equal(shared, expected);
    }
  }
});

test('SNP horizon labels distinguish days from periods in each locale', () => {
  assert.equal(supplyExecutionProfileMessages.en.snpHorizon, 'SNP horizon in days');
  assert.equal(supplyExecutionProfileMessages.en.snpHorizonByPeriods, 'SNP horizon in periods');
  assert.equal(supplyExecutionProfileMessages['pt-BR'].snpHorizon, 'Horizonte SNP em dias');
  assert.equal(supplyExecutionProfileMessages['pt-BR'].snpHorizonByPeriods, 'Horizonte SNP em períodos');
});
