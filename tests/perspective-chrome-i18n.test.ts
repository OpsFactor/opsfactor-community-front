import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('Perspective labels use the same Portuguese theme properties in every edition', () => {
  const roots = [
    process.env.OPSFACTOR_COMMUNITY_FRONT ?? process.cwd(),
    process.env.OPSFACTOR_ENTERPRISE_FRONT ?? 'C:/Users/erick/IdeaProjects/opsfactor-enterprise-front',
    process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front',
  ];
  const styles = roots.map((root) => readFileSync(`${root}/src/styles/perspective-localization.css`, 'utf8'));
  assert.equal(styles[0], styles[1]);
  assert.equal(styles[0], styles[2]);
  assert.match(styles[0], /html:lang\(pt\) \.ofx-perspective-viewer/);
  for (const property of ['group-by-label', 'split-by-label', 'sort-label', 'filter-label', 'column-selector-column-columns']) {
    assert.match(styles[0], new RegExp(`--${property}--content:`));
  }
  for (const root of roots) {
    assert.match(readFileSync(`${root}/src/app/main.ts`, 'utf8'), /perspective-localization\.css/);
  }
});

test('Legacy and shared Perspective adapters use the same select localization', () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const shared = readFileSync('packages/front-perspective/src/perspective-select-localization.ts', 'utf8');
  const legacySource = readFileSync(`${legacy}/src/wrappers/perspective/perspective-select-localization.ts`, 'utf8');
  assert.equal(shared, legacySource);
  assert.match(shared, /option\.value/);
  assert.match(shared, /weighted mean by /);
});
