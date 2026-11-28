/** Wallets fetch the manifest themselves, so it must be on a publicly reachable host. */
export const TON_MANIFEST_URL = "https://project--0efdfcf8-93c3-4fc3-83bd-f0fa8eeb063b-dev.lovable.app/tonconnect-manifest.json";

// Private preview hosts can return 403 to a wallet's servers.
// Use the publicly accessible app identity on both SSR and browser renders.
export const tonManifestUrl = () => TON_MANIFEST_URL;