import { describe, expect, it } from "vitest";
import { classifyAuthError } from "./auth-errors";
import { merchantStatusOf } from "./merchant-access";

describe("classifyAuthError", () => {
  it("يميز انقطاع الاتصال", () => {
    expect(classifyAuthError({ name: "AuthRetryableFetchError", message: "Failed to fetch", status: 0 })).toBe("network");
    expect(classifyAuthError(new TypeError("Failed to fetch"))).toBe("network");
    expect(classifyAuthError({ message: "Invalid login credentials", status: 400 }, false)).toBe("network");
  });
  it("يميز بيانات الدخول الخاطئة", () => {
    expect(classifyAuthError({ message: "Invalid login credentials", status: 400, code: "invalid_credentials" })).toBe("credentials");
  });
  it("يميز الحد من المحاولات وأخطاء الخادم", () => {
    expect(classifyAuthError({ status: 429, code: "over_request_rate_limit" })).toBe("rate_limit");
    expect(classifyAuthError({ status: 503, message: "upstream" })).toBe("server");
  });
});

describe("merchantStatusOf", () => {
  it("يحدد حالة حساب التاجر", () => {
    expect(merchantStatusOf(null)).toBe("not_merchant");
    expect(merchantStatusOf({ id: "s1", status: "active" } as never)).toBe("active");
    expect(merchantStatusOf({ id: "s1", status: "suspended" } as never)).toBe("suspended");
  });
});
