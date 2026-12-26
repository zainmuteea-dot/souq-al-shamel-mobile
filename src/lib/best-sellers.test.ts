import { describe, expect, it } from "vitest";
import { salesMap, sortByBestSelling } from "./best-sellers";

const p = (id: string, created_at: string, sold?: number) => ({ id, created_at, sold });

describe("best sellers", () => {
  it("sorts by quantity sold, most first, ties by newest", () => {
    const out = sortByBestSelling([p("a", "2026-11-01", 1), p("b", "2026-11-05", 0), p("c", "2026-10-01", 3), p("d", "2026-11-03", 1)]);
    expect(out.map((x) => x.id)).toEqual(["c", "d", "a", "b"]);
  });
  it("falls back to newest when every product has zero sales", () => {
    const out = sortByBestSelling([p("a", "2026-11-01"), p("b", "2026-11-05"), p("c", "2026-10-01")]);
    expect(out.map((x) => x.id)).toEqual(["b", "a", "c"]);
  });
  it("builds a sales map from RPC rows, ignoring invalid values", () => {
    const m = salesMap([{ product_id: "a", quantity_sold: "2" }, { product_id: "b", quantity_sold: null }, { product_id: "c", quantity_sold: 5 }]);
    expect([...m]).toEqual([["a", 2], ["c", 5]]);
  });
});
