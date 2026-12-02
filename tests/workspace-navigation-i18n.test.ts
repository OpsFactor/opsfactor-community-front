import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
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

test('Legacy navigation catalog matches the shared shell', () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  assert.equal(
    readFileSync(new URL('../packages/front-shell/src/workspace-navigation-messages.ts', import.meta.url), 'utf8'),
    readFileSync(legacy + '/src/layouts/page/workspace-navigation-messages.ts', 'utf8'),
  );
});

test('all shared and Legacy navigation card descriptions have translations', () => {
  const legacy = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const navigation = [
    readFileSync(new URL('../packages/front-shell/src/legacy-navigation.ts', import.meta.url), 'utf8'),
    readFileSync(legacy + '/src/app/navigation.config.ts', 'utf8'),
  ].join('\n');
  const descriptions = [...navigation.matchAll(/^            description: '([^']*)',/gm)].map((match) => match[1]);
  assert.ok(descriptions.length > 0);
  for (const description of descriptions) {
    const key = workspaceNavigationKeys[description];
    assert.ok(key, `Missing navigation description: ${description}`);
    assert.ok(workspaceNavigationMessages['pt-BR'][key as keyof typeof workspaceNavigationMessages['pt-BR']]);
  }
});
