import { describe, expect, it } from "vitest";
import { TON_MANIFEST_URL, tonManifestUrl } from "./tonconnect";

describe("wallet manifest", () => {
  it("uses the accessible manifest URL rather than a private preview host", () => {
    expect(tonManifestUrl()).toBe(TON_MANIFEST_URL);
    expect(tonManifestUrl()).toMatch(/^https:\/\/.*\/tonconnect-manifest\.json$/);
  });
});