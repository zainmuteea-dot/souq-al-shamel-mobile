// منطق موحد لمبلغ الطلب الدولي بالريال اليمني — مطابق لصفحتي الدفع والفواتير في الموقع.
// يعطي الأولوية للسعر المعلن في الملاحظات بأسعار الصرف الثابتة، وإلا يستخدم total_cost_yer المحفوظ.
export const FIXED_YER_RATE = { SAR: 140, USD: 535 } as const;

export function resolveOrderTotalYER(storedTotal: unknown, notes: string | null | undefined): number | null {
  const m = (notes ?? "").match(/السعر المعلن:\s*([\d,]+(?:\.\d+)?)\s*([^|]*)/);
  if (m) {
    const amount = Number((m[1] ?? "").replace(/,/g, ""));
    const cur = (m[2] ?? "").trim().toLowerCase();
    if (Number.isFinite(amount) && amount > 0) {
      if (cur.includes("سعودي") || cur.includes("ر.س") || cur.includes("sar")) return Math.round(amount * FIXED_YER_RATE.SAR);
      if (cur.includes("$") || cur.includes("دولار") || cur.includes("usd")) return Math.round(amount * FIXED_YER_RATE.USD);
      if (cur.includes("يمني") || cur.includes("ر.ي") || cur.includes("yer")) return Math.round(amount);
    }
  }
  const saved = Number(storedTotal);
  return Number.isFinite(saved) && saved > 0 ? saved : null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: string) => UUID_RE.test(v.trim());

/** يقبل روابط http/https فقط، ويضيف https:// للروابط التي تبدأ بـ www. يعيد null إذا كان الرابط غير صالح. */
export function normalizeProductUrl(raw: string): string | null {
  let v = raw.trim();
  if (!v || /\s/.test(v)) return null;
  if (/^www\./i.test(v)) v = `https://${v}`;
  try {
    const u = new URL(v);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}
