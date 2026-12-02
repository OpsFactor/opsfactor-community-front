import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import { CommunityUserAdministrationService } from '../src/modules/user-administration/user-administration.service.ts';
import {
  COMMUNITY_ADMIN_ROLE,
  buildCommunityUserDraft,
  buildCommunityUserSaveRequest,
} from '../src/modules/user-administration/user-administration.types.ts';
import { userAdministrationMessages } from '../src/modules/user-administration/user-administration-messages.ts';

test('Community user validation follows the selected language without changing the role contract', () => {
  const draft = {
    isNew: true, id: '', firstName: '', lastName: '', email: '', active: true, newPassword: '',
  };
  for (const messages of Object.values(userAdministrationMessages)) {
    const validation = { requiredId: messages.requiredId, requiredPassword: messages.requiredPassword };
    assert.throws(() => buildCommunityUserSaveRequest(draft, validation), { message: messages.requiredId });
    assert.throws(() => buildCommunityUserSaveRequest({ ...draft, id: 'admin' }, validation), { message: messages.requiredPassword });
    assert.deepEqual(buildCommunityUserSaveRequest({ ...draft, id: 'admin', newPassword: 'example' }, validation).userRoles, ['ROLE_ADMIN']);
  }
  assert.deepEqual(Object.keys(userAdministrationMessages.en).sort(), Object.keys(userAdministrationMessages['pt-BR']).sort());
});

test('Community User Administration uses only the simple secured catalog, rolelist and one POST', async () => {
  const calls: Array<{ path: string; options?: RequestInit }> = [];
  const httpClient = {
    request(path: string, options?: RequestInit) {
      calls.push({ path, options });
      return Promise.resolve('User data saved');
    },
  };
  const service = new CommunityUserAdministrationService(httpClient as never);

  await service.getUsers();
  await service.getRoleList();
  await service.saveUser({
    id: 'community-admin',
    firstName: 'Community',
    lastName: 'Administrator',
    email: 'administrator@example.invalid',
    active: false,
    password: null,
    userRoles: [COMMUNITY_ADMIN_ROLE],
  });

  assert.deepEqual(calls, [
    { path: '/api/secured/user', options: undefined },
    { path: '/api/secured/user/rolelist', options: undefined },
    {
      path: '/api/secured/user',
      options: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: 'community-admin',
          firstName: 'Community',
          lastName: 'Administrator',
          email: 'administrator@example.invalid',
          active: false,
          password: null,
          userRoles: [COMMUNITY_ADMIN_ROLE],
        }),
      },
    },
  ]);
});

test('Community User Administration requires a creation password and uses explicit null only to preserve an existing password', () => {
  assert.throws(
    () => buildCommunityUserSaveRequest({
      isNew: true,
      id: 'new-admin',
      firstName: '',
      lastName: '',
      email: '',
      active: true,
      newPassword: '   ',
    }),
    /non-blank password/i,
  );

  const existingDraft = buildCommunityUserDraft({
    id: 'community-admin',
    firstName: 'Community',
    lastName: 'Administrator',
    email: 'administrator@example.invalid',
    active: true,
    userRoles: [COMMUNITY_ADMIN_ROLE],
  });
  assert.deepEqual(buildCommunityUserSaveRequest(existingDraft), {
    id: 'community-admin',
    firstName: 'Community',
    lastName: 'Administrator',
    email: 'administrator@example.invalid',
    active: true,
    password: null,
    userRoles: [COMMUNITY_ADMIN_ROLE],
  });

  existingDraft.newPassword = 'replacement-password';
  assert.equal(buildCommunityUserSaveRequest(existingDraft).password, 'replacement-password');
});

test('Community User Administration keeps role fixed and excludes delete, bootstrap and private security flows', async () => {
  const serviceSource = await import('node:fs/promises').then((fs) => fs.readFile(
    new URL('../src/modules/user-administration/user-administration.service.ts', import.meta.url),
    'utf8',
  ));
  const pageSource = await import('node:fs/promises').then((fs) => fs.readFile(
    new URL('../src/modules/user-administration/CommunityUserAdministrationPage.vue', import.meta.url),
    'utf8',
  ));
  const navigationSource = await import('node:fs/promises').then((fs) => fs.readFile(
    new URL('../src/app/navigation.config.ts', import.meta.url),
    'utf8',
  ));
  const sharedCatalog = await import('node:fs/promises').then((fs) => fs.readFile(
    new URL('../../opsfactor-community-front/packages/front-shell/src/legacy-navigation.ts', import.meta.url),
    'utf8',
  ));

  for (const forbiddenFragment of [
    '/delete',
    '/unlock',
    '/createdefaultuser',
    '/generatetoken',
    'method: \'DELETE\'',
  ]) {
    assert.equal(serviceSource.includes(forbiddenFragment), false, `User transport must not use ${forbiddenFragment}`);
  }
  assert.match(pageSource, /COMMUNITY_ADMIN_ROLE/);
  assert.doesNotMatch(pageSource, /password: null/i, 'Transport details must not be exposed in end-user copy');
  assert.match(pageSource, /OfxEditionAvailabilityMark/);
  assert.match(pageSource, /<OfxSectionCard :title="t\('selection'\)">/);
  assert.match(pageSource, /<OfxSectionCard :title="t\('configuration'\)">/);
  assert.match(pageSource, /<OfxSectionCard :title="t\('roles'\)">/);
  assert.match(pageSource, /<OfxEntityMultiSelect[\s\S]*?:model-value="\[COMMUNITY_ADMIN_ROLE\]"[\s\S]*?disabled/);
  assert.doesNotMatch(pageSource, /Refresh users|Review save|pendingSaveRequest/i);
  assert.match(pageSource, /no delete, bootstrap, SSO, tenant, lockout, password reset, token, or granular role management/i);
  assert.match(navigationSource, /'admin-users': \(\) => import\('\@\/modules\/user-administration\/CommunityUserAdministrationPage\.vue'\)/);
  assert.match(sharedCatalog, /key: 'admin-users',[\s\S]*?path: '\/admin\/users'/);
});

test('Community User Administration preserves the ordered Planning Front workspace composition', async () => {
  const fs = await import('node:fs/promises');
  const legacyFrontRoot = process.env.OPSFACTOR_LEGACY_FRONT ?? 'C:/Users/erick/VsCodeProjects/planning-front';
  const referenceSource = await fs.readFile(
    resolve(legacyFrontRoot, 'src/modules/admin/pages/UsersPage.vue'),
    'utf8',
  );
  const communitySource = await fs.readFile(
    new URL('../src/modules/user-administration/CommunityUserAdministrationPage.vue', import.meta.url),
    'utf8',
  );
  const referenceFragments = [
    ':title="t(\'selection\')"',
    ':title="t(\'configuration\')"',
    ':title="t(\'roles\')"',
    ':title="t(\'createTitle\')"',
  ];

  const communityFragments = [
    ':title="t(\'selection\')"',
    ':title="t(\'configuration\')"',
    ':title="t(\'roles\')"',
    ':title="t(\'createTitle\')"',
  ];
  for (const [source, orderedFragments] of [[referenceSource, referenceFragments], [communitySource, communityFragments]] as const) {
    let previousIndex = -1;
    for (const fragment of orderedFragments) {
      const fragmentIndex = source.indexOf(fragment);
      assert.ok(fragmentIndex > previousIndex, `${fragment} must preserve its Planning Front position.`);
      previousIndex = fragmentIndex;
    }
  }

  for (const messageKey of [
    'user', 'active', 'firstName', 'lastName', 'email', 'assignedRoles',
  ]) {
    assert.ok(referenceSource.includes(`:label="t('${messageKey}')"`));
    assert.ok(communitySource.includes(`:label="t('${messageKey}')"`));
  }

  assert.doesNotMatch(referenceSource, /label="Change Password"/);
  assert.ok(referenceSource.includes("t('resetPassword')"));
  assert.ok(communitySource.includes(':label="t(\'passwordChange\')"'));
  assert.doesNotMatch(communitySource, /Send Password Reset/);
  assert.match(communitySource, /required-edition="Pro \/ Enterprise"[\s\S]*?disabled/);
  assert.doesNotMatch(communitySource, /Refresh users|Review save|pendingSaveRequest/i);
});
