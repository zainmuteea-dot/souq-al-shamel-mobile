import { describe, expect, it } from "vitest";
import { signUpErrorMessage } from "./register";

describe("signUpErrorMessage", () => {
  it("يميز الرقم المسجل مسبقًا", () => {
    expect(signUpErrorMessage({ message: "User already registered" })).toContain("مسجل مسبقًا");
  });
  it("يميز خطأ الاتصال", () => {
    expect(signUpErrorMessage({ message: "Failed to fetch" })).toContain("الاتصال");
  });
  it("يعطي رسالة عامة لغير المعروف", () => {
    expect(signUpErrorMessage({ message: "boom" })).toBe("تعذر إنشاء الحساب. حاول مرة أخرى.");
  });
});
