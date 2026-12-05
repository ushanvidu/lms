import { describe, expect, it } from "vitest";
import { formatFee, formatNumber, formatSlot, formatTimeRange, seatsLabel } from "@/lib/format";
import { createCopy } from "@/lib/i18n/copy";

const en = createCopy("en");
const si = createCopy("si");
const ta = createCopy("ta");

describe("format", () => {
  it("groups numbers", () => {
    expect(formatNumber(9000)).toBe("9,000");
    expect(formatNumber(3.2147)).toBe("3.2147");
  });

  it("formats time ranges the Sri Lankan way", () => {
    expect(formatTimeRange("08:00", "12:00", en)).toBe("8.00 am – 12.00 pm");
    expect(formatTimeRange("18:30", "21:30", en)).toBe("6.30 – 9.30 pm");
    expect(formatTimeRange("08:00", "11:00", si)).toBe("පෙ.ව. 8.00 – 11.00");
    expect(formatTimeRange("00:30", "01:00", en)).toBe("12.30 – 1.00 am");
    expect(formatTimeRange("16:00", "18:00", ta)).toBe("பி.ப. 4.00 – 6.00");
  });

  it("formats a schedule slot", () => {
    expect(formatSlot({ day: 6, start: "08:00", end: "12:00" }, en)).toBe("Saturdays · 8.00 am – 12.00 pm");
  });

  it("formats fees", () => {
    expect(formatFee(3500, en)).toBe("LKR 3,500");
    expect(formatFee(2000, si)).toBe("රු. 2,000");
  });

  it("labels seats", () => {
    expect(seatsLabel(null, en)).toBeNull();
    expect(seatsLabel(0, en)).toBe("Class full");
    expect(seatsLabel(6, en)).toBe("Only 6 seats left");
    expect(seatsLabel(24, en)).toBe("24 seats left");
  });
});
