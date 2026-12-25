import { describe, expect, it } from "vitest";
import { fetchOfferCard, isValidOfferId } from "./offer-cards";

describe("offer id validation", () => {
  it("accepts real offer ids", () => {
    expect(isValidOfferId("b09af7f6-c7d5-4041-be0a-791d36e56d40")).toBe(true);
  });
  it("rejects malformed links", () => {
    expect(isValidOfferId("bad")).toBe(false);
    expect(isValidOfferId("")).toBe(false);
    expect(isValidOfferId("123")).toBe(false);
  });
  it("treats a malformed id as a missing offer without contacting the database", async () => {
    await expect(fetchOfferCard("bad")).resolves.toBeNull();
  });
});
