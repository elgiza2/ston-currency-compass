import { describe, expect, it } from "vitest";
import { TASKS } from "./tasks";

describe("STONE tasks", () => {
  it("removes Play Talon and includes all requested Mikasa, Nors and STONE community tasks", () => {
    expect(TASKS.some((t) => t.id === "open-talon" || t.title.toLowerCase().includes("talon"))).toBe(false);
    const urls = TASKS.map((t) => t.url);
    expect(urls).toContain("https://t.me/stonerno");
    expect(urls).toContain("https://t.me/oraien");
    expect(urls).toContain("https://t.me/micaxabot?startapp");
    expect(urls).toContain("https://t.me/+k5_D5woQkGdkYzI0");
    expect(urls).toContain("https://t.me/sramaibot?startapp");
    expect(urls).toContain("https://t.me/norsiio");
  });
});