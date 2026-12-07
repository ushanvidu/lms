import { describe, expect, it } from "vitest";
import { TtlCache } from "@/lib/tenancy/ttl-cache";

describe("TtlCache", () => {
  it("expires entries after their TTL, including cached misses", () => {
    let now = 0;
    const c = new TtlCache<string, string | null>(10, () => now);
    c.set("a", "site-a", 1000);
    c.set("miss", null, 100);
    expect(c.get("a")).toBe("site-a");
    expect(c.get("miss")).toBeNull();
    now = 150;
    expect(c.get("miss")).toBeUndefined();
    expect(c.get("a")).toBe("site-a");
    now = 1000;
    expect(c.get("a")).toBeUndefined();
    expect(c.size).toBe(0);
  });

  it("evicts the least recently used entry when full", () => {
    const c = new TtlCache<string, number>(2, () => 0);
    c.set("a", 1, 1000);
    c.set("b", 2, 1000);
    c.get("a"); // a is now the most recent
    c.set("c", 3, 1000);
    expect(c.get("b")).toBeUndefined();
    expect(c.get("a")).toBe(1);
    expect(c.get("c")).toBe(3);
  });

  it("forgets entries on delete", () => {
    const c = new TtlCache<string, number>(2, () => 0);
    c.set("a", 1, 1000);
    c.delete("a");
    expect(c.get("a")).toBeUndefined();
  });
});
