export function money(amount: number, currency = "YER") {
  try {
    return new Intl.NumberFormat("ar-YE", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${amount.toLocaleString("ar-YE")} ${currency}`;
  }
}
export function date(iso: string) {
  return new Intl.DateTimeFormat("ar-YE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

export const ORDER_STEPS = ["pending", "confirmed", "preparing", "ready", "delivered"] as const;
export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "بانتظار التأكيد",
  confirmed: "تم التأكيد",
  preparing: "قيد التجهيز",
  ready: "جاهز للتسليم",
  delivered: "تم التسليم",
  cancelled: "ملغي",
};
/** Next status a merchant can move an order to (mirrors the website). */
export const NEXT_STATUS: Record<string, { status: string; label: string }> = {
  pending: { status: "confirmed", label: "تأكيد الطلب" },
  confirmed: { status: "preparing", label: "بدء التجهيز" },
  preparing: { status: "ready", label: "جاهز" },
  ready: { status: "delivered", label: "تم التسليم" },
};
export const PRODUCT_STATUS_LABEL: Record<string, string> = {
  draft: "مسودة",
  pending: "بانتظار المراجعة",
  pending_review: "بانتظار المراجعة",
  approved: "معتمد",
  rejected: "مرفوض",
};
