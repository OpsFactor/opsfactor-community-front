type NavigationBrowser = {
    location: Pick<Location, 'origin' | 'assign'>;
    navigator: Pick<Navigator, 'onLine'>;
    sessionStorage: Pick<Storage, 'getItem' | 'setItem'>;
};
/** Use a fresh document when a route still points to assets from a previous build. */
export declare function recoverRouteAssetLoad(error: unknown, href: string, browser?: NavigationBrowser): boolean;
export {};
//# sourceMappingURL=route-asset-recovery.d.ts.map