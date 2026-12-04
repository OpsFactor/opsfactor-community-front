const ROUTE_ASSET_RETRY_AT = 'opsfactor:route-asset-retry-at';
const ROUTE_ASSET_RETRY_DELAY = 30_000;
const ROUTE_ASSET_LOAD_FAILURE =
  /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|unable to preload CSS for/i;

type NavigationBrowser = {
  location: Pick<Location, 'origin' | 'assign'>;
  navigator: Pick<Navigator, 'onLine'>;
  sessionStorage: Pick<Storage, 'getItem' | 'setItem'>;
};

/** Use a fresh document when a route still points to assets from a previous build. */
export function recoverRouteAssetLoad(error: unknown, href: string, browser: NavigationBrowser = window): boolean {
  if (!(error instanceof Error) || !ROUTE_ASSET_LOAD_FAILURE.test(error.message) || !browser.navigator.onLine) return false;

  const target = new URL(href, browser.location.origin);
  if (target.origin !== browser.location.origin) return false;

  const timestamp = Date.now();
  try {
    const lastAttempt = Number(browser.sessionStorage.getItem(ROUTE_ASSET_RETRY_AT));
    if (lastAttempt > 0 && timestamp - lastAttempt < ROUTE_ASSET_RETRY_DELAY) return false;
    browser.sessionStorage.setItem(ROUTE_ASSET_RETRY_AT, String(timestamp));
  } catch {
    // Without storage the next document cannot prevent a repeated reload.
    return false;
  }

  browser.location.assign(target.href);
  return true;
}
