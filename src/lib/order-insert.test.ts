import { describe, expect, it, vi } from "vitest";
import { insertWithUniqueTracking, isTrackingConflict, MAX_TRACKING_ATTEMPTS } from "./order-insert";

const conflict = {
  code: "23505",
  message: 'duplicate key value violates unique constraint "orders_tracking_code_key"',
  details: "Key (tracking_code)=(SQ-111111) already exists.",
};

describe("insertWithUniqueTracking", () => {
  it("يعيد المحاولة برمز جديد عند تعارض رمز التتبع وينجح", async () => {
    const existing = new Set(["SQ-111111"]);
    const saved: string[] = [];
    const codes = ["SQ-111111", "SQ-222222"];
    const insert = vi.fn(async (code: string) => {
      if (existing.has(code)) return { data: null, error: conflict };
      saved.push(code);
      return { data: { id: "order-1", tracking_code: code }, error: null };
    });
    const r = await insertWithUniqueTracking(insert, () => codes.shift()!);
    expect(r.error).toBeNull();
    expect(r.data?.tracking_code).toBe("SQ-222222");
    expect(r.attempts).toBe(2);
    expect(insert).toHaveBeenCalledTimes(2);
    expect(saved).toEqual(["SQ-222222"]); // طلب واحد فقط حُفظ
  });

  it("يتعامل مع التعارض في order_number أيضًا", async () => {
    let n = 0;
    const insert = async () =>
      ++n === 1
        ? { data: null, error: { code: "23505", message: 'violates unique constraint "orders_order_number_key"' } }
        : { data: { id: "x" }, error: null };
    let i = 0;
    const r = await insertWithUniqueTracking(insert, () => `SQ-${100000 + i++}`);
    expect(r.error).toBeNull();
    expect(r.attempts).toBe(2);
  });

  it("لا يعيد المحاولة عند أخطاء أخرى", async () => {
    const insert = vi.fn(async () => ({ data: null, error: { code: "42501", message: "permission denied" } }));
    let i = 0;
    const r = await insertWithUniqueTracking(insert, () => `SQ-${100000 + i++}`);
    expect(insert).toHaveBeenCalledTimes(1);
    expect(r.error?.code).toBe("42501");
  });

  it("يتوقف بعد الحد الأقصى ويعيد رسالة واضحة", async () => {
    const insert = vi.fn(async () => ({ data: null, error: conflict }));
    let i = 0;
    const r = await insertWithUniqueTracking(insert, () => `SQ-${100000 + i++}`);
    expect(insert).toHaveBeenCalledTimes(MAX_TRACKING_ATTEMPTS);
    expect(r.data).toBeNull();
    expect(r.error?.message).toContain("رمز تتبع فريد");
  });

  it("لا يكرر رمزًا تعارض سابقًا", async () => {
    const seen: string[] = [];
    const seq = ["SQ-1", "SQ-1", "SQ-2"];
    const insert = async (code: string) => {
      seen.push(code);
      return code === "SQ-1" ? { data: null, error: conflict } : { data: { id: "ok" }, error: null };
    };
    const r = await insertWithUniqueTracking(insert, () => seq.shift() ?? "SQ-3");
    expect(seen).toEqual(["SQ-1", "SQ-2"]);
    expect(r.error).toBeNull();
  });

  it("يميّز تعارض رمز التتبع عن أي تعارض آخر", () => {
    expect(isTrackingConflict(conflict)).toBe(true);
    expect(isTrackingConflict({ code: "23505", message: 'unique constraint "profiles_phone_key"' })).toBe(false);
    expect(isTrackingConflict(null)).toBe(false);
  });
});
