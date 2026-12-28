import { ORDER_STATUS_STEPS, normalizeOrderStatus } from "@/lib/order-status";

// تصنيف حالات الطلبات (الدولية والمحلية) إلى أزرار «متابعة الطلبات» في صفحة حسابي.
export type OrderFilter = "unpaid" | "review" | "buying" | "shipped" | "delivered";

export const ORDER_FILTERS: { key: OrderFilter; label: string }[] = [
  { key: "unpaid", label: "غير مدفوع" },
  { key: "review", label: "قيد المراجعة" },
  { key: "buying", label: "قيد الشراء" },
  { key: "shipped", label: "تم الشحن" },
  { key: "delivered", label: "تم التسليم" },
];

export function isOrderFilter(v: unknown): v is OrderFilter {
  return typeof v === "string" && ORDER_FILTERS.some((f) => f.key === v);
}

const GROUPS: Record<OrderFilter, string[]> = {
  unpaid: ["priced_waiting_pay", "awaiting_payment", "unpaid", "بانتظار الدفع", "غير مدفوع"],
  review: [
    "new",
    "accepted",
    "pricing",
    "pending",
    "جديد",
    "تم قبول الطلب",
    "جارٍ التسعير",
    "جارِ التسعير",
    "جاري التسعير",
    "قيد المراجعة",
    "بانتظار التأكيد",
  ],
  buying: [
    "purchased",
    "processing",
    "confirmed",
    "preparing",
    "ready",
    "تم الشراء",
    "قيد الشراء",
    "قيد التجهيز",
    "تم التأكيد",
    "جاهز للتسليم",
  ],
  shipped: [
    "international_ship",
    "shipped",
    "local_warehouse",
    "out_for_delivery",
    "شحن دولي",
    "تم الشحن",
    "وصل المستودع المحلي",
    "خرج للتوصيل",
  ],
  delivered: ["delivered", "completed", "تم التسليم", "مكتمل"],
};

export function orderGroup(status: string | null | undefined): OrderFilter | null {
  const s = String(status ?? "").trim();
  for (const f of ORDER_FILTERS) if (GROUPS[f.key].includes(s)) return f.key;
  // قيمة قديمة محفوظة بالقاعدة (مثل «الفرز والتوصيل») تُقرأ عبر المصدر الموحد.
  const key = normalizeOrderStatus(s);
  if (key) for (const f of ORDER_FILTERS) if (GROUPS[f.key].includes(key)) return f.key;
  return null;
}

// أسماء الحالات الدولية من المصدر الموحد، مع حالات الطلبات المحلية للتجار.
export const STATUS_LABEL: Record<string, string> = {
  ...Object.fromEntries(ORDER_STATUS_STEPS.map((st) => [st.key, st.label])),
  cancelled: "ملغي",
  pending: "بانتظار التأكيد",
  confirmed: "تم التأكيد",
  preparing: "قيد التجهيز",
  ready: "جاهز للتسليم",
};
