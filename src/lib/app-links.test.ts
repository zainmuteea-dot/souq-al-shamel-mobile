import { describe, expect, it } from "vitest";
import { toAppLink } from "./app-links";

describe("toAppLink", () => {
  it("يحوّل صفحات حساب الموقع إلى صفحات التطبيق", () => {
    expect(toAppLink("/my-account")).toEqual({ to: "/account" });
    expect(toAppLink("/dashboard")).toEqual({ to: "/orders" });
    expect(toAppLink("/account/wallet")).toEqual({ to: "/wallet" });
    expect(toAppLink("/account/invoices")).toEqual({ to: "/invoices" });
  });
  it("يحافظ على رقم الطلب في التتبع والدفع", () => {
    expect(toAppLink("/track/SH-123")).toEqual({ to: "/track", search: { order: "SH-123" } });
    expect(toAppLink("/track?order=SH-9")).toEqual({ to: "/track", search: { order: "SH-9" } });
    expect(toAppLink("/pay?order=SH-7")).toEqual({ to: "/pay", search: { order: "SH-7" } });
    expect(toAppLink("/pay")).toEqual({ to: "/orders" });
  });
  it("يقبل روابط الموقع الكاملة ويرفض الروابط الخارجية والمجهولة", () => {
    expect(toAppLink("https://alsouq-alshamel.vercel.app/offers/winter")).toEqual({ to: "/offers" });
    expect(toAppLink("https://evil.example/track")).toBeNull();
    expect(toAppLink("/admin")).toBeNull();
    expect(toAppLink(null)).toBeNull();
  });
});
