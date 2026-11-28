/** Wallets fetch the manifest themselves, so it must be on a publicly reachable host. */
export const PUBLISHED_APP_ORIGIN = "https://ston-currency-compass.lovable.app";

/** The manifest the wallet is handed when the current host cannot serve it. */
export const TON_MANIFEST_URL = `${PUBLISHED_APP_ORIGIN}/tonconnect-manifest.json`;

/** Lovable preview hosts answer 401/403 to a wallet's own servers, and a phone cannot reach a dev machine. */
const isPublicHost = (host: string) => {
  const [hostname = ""] = host.split(":");
  if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0" || hostname === "[::1]") {
    return false;
  }
  return !/(^|\.)(project--|id-preview--)/.test(hostname);
};

/**
 * The manifest URL a wallet should fetch.
 * On a public host (the published site) it mirrors that host so the wallet's
 * `url` check matches the dApp origin; on a private preview or dev host it
 * falls back to the published site, which a wallet can actually reach.
 */
export const tonManifestUrl = () => {
  if (typeof window !== "undefined" && isPublicHost(window.location.host)) {
    return `${window.location.origin}/tonconnect-manifest.json`;
  }
  return TON_MANIFEST_URL;
};
