<script setup lang="ts">
import { OfxButton } from '@opsfactor/front-shell';
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  OfxConfirmDialog,
  OfxEditionAvailabilityMark,
  OfxEmptyState,
  OfxLoadingState,
  OfxPageHeader,
  OfxSectionCard,
  TaskPageLayout,
} from '@opsfactor/front-shell';
import OfxEntityMultiSelect from '@/components/ofx/data-entry/OfxEntityMultiSelect.vue';
import OfxSelectField from '@/components/ofx/forms/OfxSelectField.vue';
import OfxTextField from '@/components/ofx/forms/OfxTextField.vue';
import OfxToggleField from '@/components/ofx/forms/OfxToggleField.vue';
import { useNotificationsStore } from '@/stores/app/notifications.store';
import { httpClient } from '../../services/community-authentication.service';
import { CommunityUserAdministrationService } from './user-administration.service';
import { userAdministrationMessages } from './user-administration-messages';
import {
  COMMUNITY_ADMIN_ROLE,
  buildCommunityUserDraft,
  buildCommunityUserSaveRequest,
  type CommunityUser,
  type CommunityUserDraft,
} from './user-administration.types';

const notifications = useNotificationsStore();
const { t } = useI18n({ useScope: 'local', messages: userAdministrationMessages });
const communityUserAdministrationService = new CommunityUserAdministrationService(httpClient);

/** Community has no delete, bootstrap, SSO, tenant, lockout, password reset, token, or granular role management. */
const isBootstrapping = ref(true);
const isLoadingUsers = ref(false);
const isSaving = ref(false);
const isCreatingUser = ref(false);
const loadError = ref<string | null>(null);

const users = ref<CommunityUser[]>([]);
const publishedRoles = ref<string[]>([]);
const selectedUserId = ref('');
const draft = ref<CommunityUserDraft | null>(null);

const createDialogOpen = ref(false);
const newUser = reactive({
  id: '',
  password: '',
  firstName: '',
  lastName: '',
  email: '',
});

const userOptions = computed(() => [
  { label: t('selectUser'), value: '' },
  ...users.value.map((user) => ({
    label: formatUserLabel(user),
    value: user.id,
  })),
]);

const roleOptions = computed(() => publishedRoles.value.map((role) => ({
  label: role === COMMUNITY_ADMIN_ROLE ? t('roleAdmin') : role,
  value: role,
})));

watch(selectedUserId, () => {
  syncDraftFromSelection();
});

function toErrorMessage(error: unknown, fallback: string): string {

  return error instanceof Error ? error.message : fallback;
}

function formatUserLabel(user: CommunityUser): string {

  const fullName = [user.firstName, user.lastName]
    .map((value) => `${value ?? ''}`.trim())
    .filter((value) => value.length > 0)
    .join(' ');
  const suffix = fullName ? ` - ${fullName}` : '';
  const status = user.active === false ? ` (${t('inactive')})` : '';
  return `${user.id}${suffix}${status}`;
}

function sortUsers(userList: CommunityUser[]): CommunityUser[] {

  return [...userList].sort((left, right) => formatUserLabel(left).localeCompare(formatUserLabel(right)));
}

function validatePublishedRoles(roleList: string[]): void {

  if (roleList.length !== 1 || roleList[0] !== COMMUNITY_ADMIN_ROLE) {
    throw new Error(t('invalidRoles'));
  }
}

function syncDraftFromSelection(): void {

  const user = users.value.find((item) => item.id === selectedUserId.value);
  draft.value = user ? buildCommunityUserDraft(user) : null;
}

function resetNewUserForm(): void {

  Object.assign(newUser, {
    id: '',
    password: '',
    firstName: '',
    lastName: '',
    email: '',
  });
}

async function loadUsers(preferredUserId?: string): Promise<void> {

  isLoadingUsers.value = true;

  try {
    users.value = sortUsers(await communityUserAdministrationService.getUsers());
    const targetUserId = preferredUserId ?? selectedUserId.value;
    selectedUserId.value = users.value.some((user) => user.id === targetUserId)
      ? targetUserId
      : '';
    syncDraftFromSelection();
  } finally {
    isLoadingUsers.value = false;
  }
}

async function bootstrapPage(): Promise<void> {

  isBootstrapping.value = true;
  loadError.value = null;

  try {
    const [nextUsers, nextRoles] = await Promise.all([
      communityUserAdministrationService.getUsers(),
      communityUserAdministrationService.getRoleList(),
    ]);
    validatePublishedRoles(nextRoles);
    publishedRoles.value = [...nextRoles];
    users.value = sortUsers(nextUsers);
    selectedUserId.value = users.value.some((user) => user.id === selectedUserId.value)
      ? selectedUserId.value
      : '';
    syncDraftFromSelection();
  } catch (error) {
    loadError.value = toErrorMessage(error, t('loadFallback'));
  } finally {
    isBootstrapping.value = false;
  }
}

async function handleCreateUser(): Promise<void> {

  isCreatingUser.value = true;

  try {
    const request = buildCommunityUserSaveRequest({
      isNew: true,
      id: newUser.id,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      email: newUser.email,
      active: true,
      newPassword: newUser.password,
    }, { requiredId: t('requiredId'), requiredPassword: t('requiredPassword') });
    await communityUserAdministrationService.saveUser(request);
    createDialogOpen.value = false;
    resetNewUserForm();
    await loadUsers(request.id);
    notifications.push({
      title: t('created'),
      description: t('createdDescription', { id: request.id }),
      tone: 'success',
    });
  } catch (error) {
    notifications.push({
      title: t('createError'),
      description: toErrorMessage(error, t('createFallback')),
      tone: 'error',
    });
  } finally {
    isCreatingUser.value = false;
  }
}

async function handleSaveUser(): Promise<void> {

  if (draft.value === null) {
    return;
  }

  isSaving.value = true;

  try {
    const request = buildCommunityUserSaveRequest(draft.value, {
      requiredId: t('requiredId'), requiredPassword: t('requiredPassword'),
    });
    await communityUserAdministrationService.saveUser(request);
    await loadUsers(request.id);
    notifications.push({
      title: t('saved'),
      description: t('savedDescription', { id: request.id }),
      tone: 'success',
    });
  } catch (error) {
    notifications.push({
      title: t('saveError'),
      description: toErrorMessage(error, t('saveFallback')),
      tone: 'error',
    });
  } finally {
    isSaving.value = false;
  }
}

onMounted(() => {
  void bootstrapPage();
});
</script>

<template>
  <TaskPageLayout class="admin-users-page">
    <OfxPageHeader
      :eyebrow="t('admin')"
      :title="t('title')"
      :description="t('description')"
    >
      <template #actions>
        <div class="flex flex-wrap items-center gap-2">
          <OfxButton variant="create" icon="new"
            type="button"
            :disabled="isBootstrapping || !!loadError"
            @click="createDialogOpen = true"
          >
            {{ t('newUser') }}
          </OfxButton>

          <OfxButton variant="primary" icon="save"
            type="button"
            :disabled="!draft || isSaving"
            @click="handleSaveUser"
          >
            {{ isSaving ? t('saving') : t('saveUser') }}
          </OfxButton>

          <OfxButton variant="secondary" icon="open"
            type="button"
            class="locked-action"
            disabled
            aria-disabled="true"
          >
            {{ t('unlock') }}
            <OfxEditionAvailabilityMark edition-label="Pro / Enterprise" theme-mode="light" :size="12" />
          </OfxButton>

        </div>
      </template>
    </OfxPageHeader>

    <template v-if="isBootstrapping">
      <OfxLoadingState :label="t('loading')" />
    </template>

    <template v-else-if="loadError">
      <OfxEmptyState :title="t('loadError')" :description="loadError">
        <OfxButton variant="secondary" icon="refresh"
          type="button"
          class="mt-3"
          @click="bootstrapPage"
        >
          {{ t('retry') }}
        </OfxButton>
      </OfxEmptyState>
    </template>

    <template v-else>
      <OfxSectionCard :title="t('selection')">
        <OfxSelectField
          v-model="selectedUserId"
          :label="t('user')"
          :options="userOptions"
          :help-text="isLoadingUsers ? t('refreshing') : t('usersHelp')"
        />
      </OfxSectionCard>

      <template v-if="!selectedUserId">
        <OfxEmptyState
          :title="t('selectToContinue')"
          :description="t('selectHelp')"
        />
      </template>

      <template v-else-if="!draft">
        <OfxEmptyState
          :title="t('missingUser')"
          :description="t('missingHelp')"
        >
          <OfxButton variant="secondary" icon="refresh"
            type="button"
            class="mt-3"
            @click="loadUsers(selectedUserId)"
          >
            {{ t('refresh') }}
          </OfxButton>
        </OfxEmptyState>
      </template>

      <template v-else>
        <OfxSectionCard :title="t('configuration')">
          <div class="grid gap-4 lg:grid-cols-2">
            <div class="readonly-user-card rounded-[14px] border px-4 py-3.5">
              <div class="readonly-user-label text-[11px] font-medium uppercase tracking-[0.16em]">{{ t('userId') }}</div>
              <div class="readonly-user-value mt-2 text-base font-semibold">{{ draft.id }}</div>
            </div>

            <OfxToggleField
              v-model="draft.active"
              :label="t('active')"
              :description="t('activeHelp')"
            />

            <OfxTextField
              v-model="draft.newPassword"
              :label="t('passwordChange')"
              type="password"
              :placeholder="t('passwordKeep')"
            />

            <OfxTextField v-model="draft.firstName" :label="t('firstName')" :placeholder="t('firstName')" />
            <OfxTextField v-model="draft.lastName" :label="t('lastName')" :placeholder="t('lastName')" />
            <OfxTextField v-model="draft.email" :label="t('email')" placeholder="name@company.com" />
          </div>
        </OfxSectionCard>

        <OfxSectionCard :title="t('roles')">
          <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <OfxEntityMultiSelect
              :model-value="[COMMUNITY_ADMIN_ROLE]"
              :label="t('assignedRoles')"
              :options="roleOptions"
              :placeholder="t('noRoles')"
              :help-text="t('rolesHelp')"
              required-edition="Pro / Enterprise"
              disabled
            />

            <div class="role-summary-card rounded-[14px] border p-4">
              <div class="role-summary-label text-[11px] font-medium uppercase tracking-[0.16em]">{{ t('selectedRoles') }}</div>
              <div class="mt-3 flex flex-wrap gap-2">
                <span class="role-summary-pill inline-flex rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em]">
                  {{ t('roleAdmin') }}
                </span>
              </div>
              <p class="role-summary-copy mt-3 text-sm leading-6">
                {{ t('granularRoles') }}
              </p>
            </div>
          </div>
        </OfxSectionCard>
      </template>
    </template>

    <OfxConfirmDialog
      :open="createDialogOpen"
      confirm-tone="create"
      :title="t('createTitle')"
      :description="t('createHelp')"
      :confirm-label="t('create')"
      :cancel-label="t('cancel')"
      @cancel="createDialogOpen = false"
      @confirm="handleCreateUser"
    >
      <div class="space-y-4">
        <OfxTextField
          v-model="newUser.id"
          :label="t('userId')"
          :placeholder="t('idExample')"
          :help-text="t('required')"
        />
        <OfxTextField
          v-model="newUser.password"
          :label="t('password')"
          type="password"
          :placeholder="t('passwordRequired')"
          :help-text="t('required')"
        />
        <OfxTextField v-model="newUser.firstName" :label="t('firstName')" :placeholder="t('optional')" />
        <OfxTextField v-model="newUser.lastName" :label="t('lastName')" :placeholder="t('optional')" />
        <OfxTextField v-model="newUser.email" :label="t('email')" :placeholder="t('optionalEmail')" />
        <div v-if="isCreatingUser" class="text-sm text-white/58">{{ t('creating') }}</div>
      </div>
    </OfxConfirmDialog>
  </TaskPageLayout>
</template>

<style scoped>
.locked-action {
  cursor: not-allowed;
  opacity: 0.72;
}

.readonly-user-card,
.role-summary-card {
  border-color: var(--ofx-border);
  background: var(--ofx-surface-elevated);
}

.readonly-user-label,
.role-summary-label,
.role-summary-copy {
  color: var(--ofx-text-muted);
}

.readonly-user-value {
  color: var(--ofx-text);
}

.role-summary-pill {
  border-color: var(--ofx-border-strong);
  background: var(--ofx-surface);
  color: var(--ofx-text);
}

:global(:root[data-theme='light']) .admin-users-page [class*='bg-[linear-gradient(180deg'] {
  border-color: var(--ofx-border);
  background: var(--ofx-surface-elevated);
}

:global(:root[data-theme='light']) .admin-users-page [class*='border-[color:rgb(48_60_84'],
:global(:root[data-theme='light']) .admin-users-page [class*='border-[color:rgb(56_70_96'],
:global(:root[data-theme='light']) .admin-users-page [class*='border-[color:rgb(74_94_126'] {
  border-color: var(--ofx-border);
}

:global(:root[data-theme='light']) .admin-users-page [class*='text-white/92'],
:global(:root[data-theme='light']) .admin-users-page [class*='text-white/84'],
:global(:root[data-theme='light']) .admin-users-page [class*='text-white/72'] {
  color: var(--ofx-text);
}

:global(:root[data-theme='light']) .admin-users-page [class*='text-white/58'],
:global(:root[data-theme='light']) .admin-users-page [class*='text-white/48'],
:global(:root[data-theme='light']) .admin-users-page [class*='text-white/34'] {
  color: var(--ofx-text-muted);
}

:global(:root[data-theme='light']) .admin-users-page [class*='bg-[color:rgb(255_255_255'] {
  background: var(--ofx-surface);
}
</style>
