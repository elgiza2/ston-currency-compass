import { describe, expect, it } from "vitest";
import { MINI_APP_URL, COMMUNITY_URL, inviteLink } from "./bot";
import { buildStartMessage, channelPosts } from "./bot-messages";

describe("Telegram invitation destinations", () => {
  it("uses the new bot and preserves the inviter's Telegram id", () => {
    expect(inviteLink(6657246146)).toBe("https://t.me/Noveaibot?start=r6657246146");
    expect(inviteLink(null)).toBe("https://t.me/Noveaibot?start=ston");
    expect(COMMUNITY_URL).toBe("https://t.me/stonerno");
  });
  it("shares the current user's bot invitation in both keyboard variants", () => {
    const message = buildStartMessage("Omar", 999, 6657246146);
    for (const keyboard of [message.keyboard, message.fallbackKeyboard]) {
      const button = keyboard[2]?.[0];
      if (!button || !("url" in button)) throw new Error("Invite button missing");
      expect(new URL(button.url).searchParams.get("url")).toBe("https://t.me/Noveaibot?start=r6657246146");
    }
  });
  it("opens the published app from both start buttons", () => {
    expect(MINI_APP_URL).toBe("https://ston-currency-compass.lovable.app");
    expect(buildStartMessage("Omar", null).fallbackKeyboard[0]?.[0]).toMatchObject({ url: "https://ston-currency-compass.lovable.app" });
    expect(buildStartMessage("Omar", null).keyboard[0]?.[0]).toMatchObject({ web_app: { url: "https://ston-currency-compass.lovable.app" } });
  });
  it("all public post URLs stay in Telegram", () => {
    for (const post of channelPosts) {
      const urls = post.caption.match(/https:\/\/[^\s<]+/g) ?? [];
      expect(urls.length).toBeGreaterThan(0);
      for (const url of urls) expect(new URL(url).hostname).toBe("t.me");
    }
  });
});