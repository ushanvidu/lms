import { describe, expect, it } from "vitest";
import { contrastRatio, ensureContrast, hexToOklch, isHex, mix, mostReadable, oklchToHex } from "@/lib/theme/color";

describe("color", () => {
  it("validates hex", () => {
    expect(isHex("#13203B")).toBe(true);
    expect(isHex("#fff")).toBe(false);
    expect(isHex("13203B")).toBe(false);
  });

  it("computes WCAG contrast", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
    // order doesn't matter
    expect(contrastRatio("#13203B", "#FBF7EE")).toBeCloseTo(contrastRatio("#FBF7EE", "#13203B"), 5);
  });

  it("picks the most readable text colour", () => {
    expect(mostReadable("#D4AF55", ["#FFFFFF", "#13203B"]).color).toBe("#13203B");
    expect(mostReadable("#0F1B33", ["#FFFFFF", "#13203B"]).color).toBe("#FFFFFF");
  });

  it("round-trips through OKLCH", () => {
    for (const hex of ["#13203B", "#D4AF55", "#FF6F59", "#C6FF3D", "#1D2B24"] as const) {
      const back = oklchToHex(hexToOklch(hex));
      expect(contrastRatio(back, hex)).toBeLessThan(1.02);
    }
  });

  it("ensureContrast moves lightness until the minimum is met", () => {
    const fixed = ensureContrast("#FFD400", "#FFFFFF", 3);
    expect(contrastRatio(fixed, "#FFFFFF")).toBeGreaterThanOrEqual(3);
    // already fine -> unchanged
    expect(ensureContrast("#13203B", "#FFFFFF", 4.5)).toBe("#13203B");
  });

  it("mixes colours", () => {
    expect(mix("#000000", "#FFFFFF", 0)).toBe("#000000");
    expect(mix("#000000", "#FFFFFF", 1)).toBe("#FFFFFF");
  });
});
