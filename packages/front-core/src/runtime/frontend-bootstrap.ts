import { createApp, type App, type Component } from 'vue';
import type { Pinia } from 'pinia';
import type { RouteRecordName, Router } from 'vue-router';

/** Session state required by the edition-neutral redirect decision. */
export interface FrontendBootstrapSession {
  isAuthenticated: boolean;
  hasRole: (requiredRole?: string) => boolean;
}

/**
 * Host-owned collaborators used to bootstrap the common Vue application flow.
 * Authentication, theme and backend runtime validation remain injected because
 * they are intentionally different between Community and Enterprise.
 */
export interface FrontendBootstrapDependencies {
  rootComponent: Component;
  createPinia: () => Pinia;
  createRouter: () => Router;
  installPrimeVue: (application: App) => void;
  installI18n?: (application: App) => void;
  bootstrapLocale?: () => Promise<void>;
  bootstrapTheme: () => void;
  bootstrapRuntimeInfo: () => Promise<unknown>;
  ensurePerspectiveViewerRuntime: () => Promise<void>;
  bootstrapSession: () => Promise<void>;
  getSession: () => FrontendBootstrapSession;
  loginRouteName: RouteRecordName;
  redirectToLogin?: (redirectPath: string) => void;
  mountSelector?: string;
}

/**
 * Performs the invariant SPA startup sequence shared by both product editions.
 *
 * The host supplies edition policy at the narrow seams above; this function
 * deliberately owns only Vue composition, runtime ordering and login-route
 * redirection so Enterprise extends Community instead of copying its launcher.
 */
export async function bootstrapFrontendApplication(dependencies: FrontendBootstrapDependencies): Promise<void> {

  const application = createApp(dependencies.rootComponent);
  const pinia = dependencies.createPinia();
  const router = dependencies.createRouter();

  application.use(pinia);
  dependencies.installPrimeVue(application);
  dependencies.installI18n?.(application);
  application.use(router);

  // Apply host appearance before the first application frame.
  dependencies.bootstrapTheme();
  await dependencies.bootstrapLocale?.();
  await dependencies.bootstrapRuntimeInfo();
  await dependencies.ensurePerspectiveViewerRuntime();
  await router.isReady();
  await dependencies.bootstrapSession();

  const session = dependencies.getSession();
  const currentRoute = router.currentRoute.value;

  if (!session.isAuthenticated && currentRoute.meta.requiresAuth !== false) {
    if (dependencies.redirectToLogin) {
      dependencies.redirectToLogin(currentRoute.fullPath);
      return;
    }

    await router.replace({
      name: dependencies.loginRouteName,
      query: {
        redirect: currentRoute.fullPath,
      },
    });
  } else if (session.isAuthenticated && currentRoute.name === dependencies.loginRouteName) {
    const redirectPath = typeof currentRoute.query.redirect === 'string' ? currentRoute.query.redirect : '/';
    await router.replace(redirectPath);
  } else if (session.isAuthenticated) {
    const requiredRole = typeof currentRoute.meta.requiredRole === 'string'
      ? currentRoute.meta.requiredRole
      : undefined;
    if (!session.hasRole(requiredRole)) {
      await router.replace('/');
    }
  }

  application.mount(dependencies.mountSelector ?? '#app');

}
