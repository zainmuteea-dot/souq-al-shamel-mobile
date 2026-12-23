// إنشاء طلب مع إعادة المحاولة عند تعارض رمز التتبع مع رمز موجود.
// تعارض المفتاح الفريد (23505) يعني أن الصف لم يُحفظ، لذلك إعادة المحاولة برمز جديد آمنة ولا تكرر الطلب.

export type DbError = { code?: string; message?: string; details?: string | null; hint?: string | null } | null;
export type InsertResult<T> = { data: T | null; error: DbError };

export const MAX_TRACKING_ATTEMPTS = 5;

export function isTrackingConflict(error: DbError): boolean {
  if (!error || error.code !== "23505") return false;
  const text = `${error.message ?? ""} ${error.details ?? ""} ${error.hint ?? ""}`;
  return /tracking_code|order_number/i.test(text);
}

export async function insertWithUniqueTracking<T>(
  insert: (code: string) => PromiseLike<InsertResult<T>>,
  generateCode: () => string,
  maxAttempts = MAX_TRACKING_ATTEMPTS,
): Promise<InsertResult<T> & { code: string; attempts: number }> {
  const tried = new Set<string>();
  let last: InsertResult<T> = { data: null, error: null };
  let code = "";
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    code = generateCode();
    // لا نعيد تجربة رمز سبق أن تعارض.
    for (let i = 0; tried.has(code) && i < 10; i++) code = generateCode();
    tried.add(code);
    last = await insert(code);
    if (!isTrackingConflict(last.error)) return { ...last, code, attempts: attempt };
  }
  return {
    data: null,
    error: { code: "23505", message: "تعذر إنشاء رمز تتبع فريد بعد عدة محاولات. حاول مرة ثانية." },
    code,
    attempts: maxAttempts,
  };
}
