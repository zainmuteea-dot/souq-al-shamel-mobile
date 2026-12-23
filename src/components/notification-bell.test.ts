import { describe, expect, it } from "vitest";
import { parseNotificationText } from "./notification-bell";

describe("parseNotificationText", () => {
  it("يقسم إشعار الدفع إلى حقول", () => {
    const r = parseNotificationText("تم اعتماد المبلغ بنجاح: 41,996 ر.ي. المتبقي عليكم: 0 ر.ي. الطلب: SQ-931929");
    expect(r.fields).toEqual([
      { label: "المبلغ المعتمد", value: "41,996 ر.ي.", kind: "money" },
      { label: "المتبقي عليكم", value: "0 ر.ي.", kind: "money" },
      { label: "رقم الطلب", value: "SQ-931929", kind: "code" },
    ]);
    expect(r.code).toBe("SQ-931929");
  });
  it("يقسم إشعار تحديث الشحنة ويستخرج الرمز", () => {
    const r = parseNotificationText(
      "مرحباً zain، تحديث شحنتك SQ-440122 المتجر: متجر دولي المرحلة: التدقيق المالي والدفع حساب التكلفة والعملات وتأكيد استلام الدفعة. رابط التتبع: https://alsouq-alshamel.vercel.app/track?x=1",
    );
    expect(r.intro).toBe("مرحباً zain، تحديث شحنتك SQ-440122");
    expect(r.fields.map((f) => f.label)).toEqual(["المتجر", "المرحلة", "رابط التتبع"]);
    expect(r.fields[1]!.value).toBe("التدقيق المالي والدفع حساب التكلفة والعملات وتأكيد استلام الدفعة");
    expect(r.code).toBe("SQ-440122");
  });
  it("يعيد النص كما هو عند عدم وجود حقول", () => {
    expect(parseNotificationText("وصلك عرض جديد")).toEqual({ intro: "وصلك عرض جديد", fields: [], code: null });
  });
});
