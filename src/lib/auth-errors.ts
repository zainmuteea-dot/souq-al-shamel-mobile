// تمييز أخطاء الاتصال عن بيانات الدخول الخاطئة في رسائل تسجيل الدخول.
export type AuthErrorKind = "network" | "server" | "credentials" | "rate_limit" | "not_confirmed" | "banned" | "other";

type AnyErr = { name?: string; message?: string; status?: number; code?: string } | null | undefined;

export function classifyAuthError(err: unknown, online = typeof navigator === "undefined" ? true : navigator.onLine): AuthErrorKind {
  const e = (err ?? {}) as NonNullable<AnyErr>;
  const msg = String(e.message ?? "").toLowerCase();
  const code = String(e.code ?? "").toLowerCase();
  const status = typeof e.status === "number" ? e.status : undefined;
  if (!online) return "network";
  if (
    e.name === "AuthRetryableFetchError" ||
    status === 0 ||
    (e.name === "TypeError" && /fetch|network|load failed/.test(msg)) ||
    /failed to fetch|networkerror|network request failed|load failed|timeout|timed out/.test(msg)
  )
    return "network";
  if (code === "invalid_credentials" || /invalid login credentials/.test(msg)) return "credentials";
  if (code === "over_request_rate_limit" || code === "over_sms_send_rate_limit" || status === 429) return "rate_limit";
  if (code === "phone_not_confirmed" || /phone not confirmed/.test(msg)) return "not_confirmed";
  if (code === "user_banned" || /banned/.test(msg)) return "banned";
  if (status !== undefined && status >= 500) return "server";
  if (status === 400 && !code) return "credentials";
  return "other";
}

export const AUTH_ERROR_MESSAGES: Record<AuthErrorKind, string> = {
  network: "تعذر الاتصال بالخادم. تحقق من الإنترنت وحاول مرة أخرى.",
  server: "الخدمة لا تستجيب حاليًا. حاول بعد قليل.",
  credentials: "رقم الجوال أو كلمة المرور غير صحيحة.",
  rate_limit: "محاولات كثيرة خلال وقت قصير. انتظر قليلًا ثم حاول مرة أخرى.",
  not_confirmed: "رقم الجوال غير مفعّل بعد. تواصل مع خدمة العملاء لتفعيله.",
  banned: "هذا الحساب موقوف. تواصل مع خدمة العملاء.",
  other: "تعذر تسجيل الدخول. حاول مرة أخرى.",
};

export class AuthFlowError extends Error {
  constructor(public kind: AuthErrorKind) {
    super(AUTH_ERROR_MESSAGES[kind]);
    this.name = "AuthFlowError";
  }
}
