import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { workspaceNavigationKeys, workspaceNavigationMessages } from '../packages/front-shell/src/workspace-navigation-messages.ts';
import { workspacePagesMessages } from '../packages/front-shell/src/workspace-pages-messages.ts';

test('known workspace titles and sections resolve in both languages', () => {
  for (const [original, key] of Object.entries(workspaceNavigationKeys)) {
    assert.equal(workspaceNavigationMessages.en[key as keyof typeof workspaceNavigationMessages.en], original);
    assert.ok(workspaceNavigationMessages['pt-BR'][key as keyof typeof workspaceNavigationMessages['pt-BR']]);
  }
  assert.equal(workspaceNavigationMessages['pt-BR'].planning, 'Planejamento');
  assert.equal(workspaceNavigationKeys['Customer-specific text'], undefined);
  assert.equal(workspacePagesMessages['pt-BR'].backTo, 'Voltar para {module}');
});

const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
const legacyCatalog = await import(pathToFileURL(legacy + '/src/layouts/page/workspace-navigation-messages.ts').href);

test('the shared external trajectories card agrees in gender in Portuguese', () => {
  const key = workspaceNavigationKeys['Local external trajectories, scope and publication-aware historical/future values.'];
  assert.equal(workspaceNavigationMessages['pt-BR'][key],
    'Consulte trajetórias externas locais, seu escopo e valores históricos e futuros conforme sua publicação.');
});

test('navigation catalog parity except for edition-specific transportation guidance', () => {
  for (const language of ['en', 'pt-BR'] as const) {
    const shared = workspaceNavigationMessages[language];
    const reference = legacyCatalog.workspaceNavigationMessages[language];
    assert.ok(reference.transportNetwork && shared.transportNetwork);
    assert.doesNotMatch(shared.transportNetwork, /\b(routes?|rotas?|legs?|trechos?|modal|multimodal)\b/i);
    const cardDescription10 = language === 'pt-BR'
      ? reference.cardDescription10.replace('trajetórias externos locais', 'trajetórias externas locais')
      : reference.cardDescription10;
    assert.deepEqual(shared, { ...reference, cardDescription10, transportNetwork: shared.transportNetwork });
  }
  const { [legacyCatalog.workspaceNavigationMessages.en.transportNetwork]: legacyKey, ...sharedKeys } = legacyCatalog.workspaceNavigationKeys;
  assert.equal(legacyKey, 'transportNetwork');
  assert.deepEqual(workspaceNavigationKeys, { ...sharedKeys, [workspaceNavigationMessages.en.transportNetwork]: legacyKey });
});

test('all shared and Legacy navigation card descriptions have translations', () => {
  for (const [source, keys, messages] of [
    [readFileSync(new URL('../packages/front-shell/src/legacy-navigation.ts', import.meta.url), 'utf8'), workspaceNavigationKeys, workspaceNavigationMessages],
    [readFileSync(legacy + '/src/app/navigation.config.ts', 'utf8'), legacyCatalog.workspaceNavigationKeys, legacyCatalog.workspaceNavigationMessages],
  ] as const) {
    const descriptions = [...source.matchAll(/^            description: '([^']*)',/gm)].map(match => match[1]);
    assert.ok(descriptions.length > 0);
    for (const description of descriptions) {
      const key = keys[description];
      assert.ok(key, 'Missing navigation description: ' + description);
      assert.ok(messages['pt-BR'][key]);
    }
  }
});
