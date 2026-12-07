import { describe, expect, it } from "vitest";
import { normalizeYemenPhone } from "@/lib/auth";

describe("normalizeYemenPhone", () => {
  it("formats a local 9-digit number for direct phone password sign-in", () => {
    expect(normalizeYemenPhone("770000000")).toBe("+967770000000");
  });

  it("accepts the country code and a leading zero", () => {
    expect(normalizeYemenPhone("+967 770 000 000")).toBe("+967770000000");
    expect(normalizeYemenPhone("0770000000")).toBe("+967770000000");
  });

  it("accepts Arabic-Indic digits", () => {
    expect(normalizeYemenPhone("٧٧٠٠٠٠٠٠٠")).toBe("+967770000000");
  });

  it("rejects numbers that are not 9 digits starting with 7", () => {
    expect(() => normalizeYemenPhone("670000000")).toThrow("رقمًا يمنيًا صحيحًا");
    expect(() => normalizeYemenPhone("77000000")).toThrow("رقمًا يمنيًا صحيحًا");
  });
});
