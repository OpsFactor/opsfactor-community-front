import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { translateDataCatalogText } from '../packages/front-core/src/i18n/data-catalog-text.ts';

test('fixed Community catalog text has Portuguese translations', () => {
  const intentionallyUnchanged = new Set(['Greenfield / Brownfield', 'Sell-out']);
  for (const path of ['src/modules/data/planning-front-data-taxonomy.ts', 'src/modules/data/community-data-upload.types.ts']) {
    const source = readFileSync(path, 'utf8');
    const texts = [...source.matchAll(/(?:title|description|summary|label):\s*'([^']+)'/g)].map((match) => match[1]);
    assert.ok(texts.length > 0, `No catalog texts found in ${path}`);
    const missing = [...new Set(texts.filter((value) =>
      !intentionallyUnchanged.has(value) && translateDataCatalogText(value, 'pt-BR') === value,
    ))];
    assert.deepEqual(missing, [], `Missing translations in ${path}`);
    for (const value of texts) {
      const englishLabel = translateDataCatalogText(value, 'en');
      if (/\bkey[- ]figures?\b/i.test(value)) {
        assert.match(englishLabel, /\bmeasures?\b/i, value);
        assert.doesNotMatch(englishLabel, /\bkey[- ]figures?\b/i, value);
      } else {
        assert.equal(englishLabel, value);
      }
    }
  }
  assert.equal(translateDataCatalogText('Customer-defined name', 'pt-BR'), 'Customer-defined name');
});

test('fixed planning measure labels are localized without changing the catalog lookup keys', () => {
  const key = 'Planning Views / Key Figures';
  assert.equal(translateDataCatalogText(key, 'pt-BR'), 'Visões / Medidas de Planejamento');
  assert.equal(translateDataCatalogText(key, 'en'), 'Planning Views / Planning Measures');
  assert.equal(translateDataCatalogText('Customer-defined key figure', 'en'), 'Customer-defined key figure');
});
