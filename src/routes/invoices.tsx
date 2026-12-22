import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, CreditCard, Eye, Receipt, RefreshCw, User } from "lucide-react";
import { PageHeader, Screen } from "@/components/app-shell";
import { pageHead } from "@/lib/meta";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/invoices")({
  head: () => pageHead("الفواتير", "عرض فواتيرك وحالات الدفع في السوق الشامل."),
  component: InvoicesPage,
});

// نفس منطق صفحة «فواتيري» في الموقع: الطلبات + فواتير المبيعات + الدفعات المعتمدة فقط.
type InvoiceItem = {
  key: string;
  orderId: string | null;
  invoiceNumber: string;
  totalYer: number | null;
  paidYer: number | null;
  remainingYer: number | null;
  createdAt: string | null;
};

const FIXED_YER_RATE = { SAR: 140, USD: 535 } as const;
const cacheKey = (id: string) => `app-invoices:v1:${id}`;

function resolveOrderTotalYER(stored: unknown, notes: string | null | undefined): number | null {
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
  const saved = Number(stored);
  return Number.isFinite(saved) && saved > 0 ? saved : null;
}

const money = (v: number | null) => (v == null ? "غير مسجل" : `${Math.round(v).toLocaleString("en-US")} ر.ي`);

function formatDate(v: string | null) {
  if (!v) return "التاريخ غير متوفر";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? "التاريخ غير متوفر"
    : d.toLocaleDateString("ar-YE-u-nu-latn", { year: "numeric", month: "long", day: "numeric" });
}

function readCache(id: string): InvoiceItem[] {
  if (typeof window === "undefined") return [];
  try {
    const v = JSON.parse(window.localStorage.getItem(cacheKey(id)) ?? "null");
    return Array.isArray(v) ? (v as InvoiceItem[]).slice(0, 20) : [];
  } catch {
    return [];
  }
}

function InvoicesPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) window.history.back();
    else void navigate({ to: "/account" });
  };

  const load = useCallback(async (hasCache: boolean) => {
    if (!user) return;
    if (!hasCache) setLoading(true);
    setError("");
    const db = supabase() as any;
    try {
      const orderSelect = "id, tracking_code, user_id, total_cost_yer, notes, created_at";
      const orderMap = new Map<string, any>();
      const addOrders = (rows: any[] | null) => {
        for (const r of rows ?? []) if (r?.id) orderMap.set(String(r.id), r);
      };
      const own = await db.from("orders").select(orderSelect).eq("user_id", user.id).order("created_at", { ascending: false }).limit(20);
      if (own.error) throw own.error;
      addOrders(own.data);

      const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
      const phones = Array.from(
        new Set([user.phone, meta["phone"], meta["phone_number"]].map((v) => String(v ?? "").trim()).filter(Boolean)),
      );
      for (const phone of phones) {
        for (const col of ["phone", "customer_phone"]) {
          const { data, error: e } = await db.from("orders").select(orderSelect).eq(col, phone).order("created_at", { ascending: false }).limit(20);
          if (!e) addOrders(data);
        }
      }

      const orders = Array.from(orderMap.values())
        .sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")))
        .slice(0, 20);
      const orderIds = orders.map((o) => String(o.id));
      const codes = orders.map((o) => String(o.tracking_code ?? "").trim()).filter(Boolean);

      const invById = new Map<string, any>();
      const invByOrder = new Map<string, any>();
      const invByCode = new Map<string, any>();
      const addInv = (rows: any[] | null) => {
        for (const r of rows ?? []) {
          if (r?.id) invById.set(String(r.id), r);
          if (r?.order_id) invByOrder.set(String(r.order_id), r);
          const c = String(r?.tracking_code ?? "").trim();
          if (c && !invByCode.has(c)) invByCode.set(c, r);
        }
      };
      const invSelect = "id, invoice_number, total, total_yer, created_at, order_id, user_id, tracking_code";
      const mine = await db.from("sales_invoices").select(invSelect).eq("user_id", user.id).order("created_at", { ascending: false }).limit(20);
      if (!mine.error) addInv(mine.data);
      if (orderIds.length) {
        const r = await db.from("sales_invoices").select(invSelect).in("order_id", orderIds);
        if (!r.error) addInv(r.data);
      }
      if (codes.length) {
        const r = await db.from("sales_invoices").select(invSelect).in("tracking_code", codes);
        if (!r.error) addInv(r.data);
      }

      const paid = new Map<string, number>();
      const bad = new Set<string>();
      if (orderIds.length) {
        const { data, error: pe } = await db.from("payments").select("order_id, amount").in("order_id", orderIds).eq("status", "approved");
        if (pe) throw pe;
        for (const p of data ?? []) {
          const id = String(p.order_id ?? "");
          const amt = Number(p.amount);
          if (!id || !Number.isFinite(amt)) bad.add(id);
          else paid.set(id, (paid.get(id) ?? 0) + amt);
        }
      }

      const list: InvoiceItem[] = orders.map((o) => {
        const id = String(o.id);
        const inv = invByOrder.get(id) ?? invByCode.get(String(o.tracking_code ?? "").trim());
        const total = resolveOrderTotalYER(o.total_cost_yer, o.notes);
        const p = bad.has(id) ? null : (paid.get(id) ?? 0);
        return {
          key: `order-${id}`,
          orderId: id,
          invoiceNumber: String(inv?.invoice_number || o.tracking_code || `ORD-${id.slice(0, 8)}`),
          totalYer: total,
          paidYer: p,
          remainingYer: total == null || p == null ? null : Math.max(0, total - p),
          createdAt: o.created_at ?? inv?.created_at ?? null,
        };
      });
      const usedCodes = new Set(codes);
      for (const inv of invById.values()) {
        if (inv.order_id && orderMap.has(String(inv.order_id))) continue;
        if (usedCodes.has(String(inv.tracking_code ?? "").trim())) continue;
        const raw = inv.total_yer ?? inv.total;
        list.push({
          key: `invoice-${inv.id}`,
          orderId: inv.order_id ? String(inv.order_id) : null,
          invoiceNumber: String(inv.invoice_number || String(inv.id).slice(0, 8)),
          totalYer: raw == null || !Number.isFinite(Number(raw)) ? null : Number(raw),
          paidYer: null,
          remainingYer: null,
          createdAt: inv.created_at ?? null,
        });
      }
      list.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
      const top = list.slice(0, 20);
      try {
        window.localStorage.setItem(cacheKey(user.id), JSON.stringify(top));
      } catch {
        /* التخزين المحلي غير متاح */
      }
      setItems(top);
    } catch (cause) {
      console.error("Failed to load invoices:", cause);
      if (!hasCache) setError("تعذر تحميل فواتيرك. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }
    const cached = readCache(user.id);
    setItems(cached);
    void load(cached.length > 0);
  }, [authLoading, user, load]);

  const totalRemaining = useMemo<number | null>(() => {
    if (items.some((i) => i.remainingYer == null)) return null;
    return items.reduce((s, i) => s + (i.remainingYer ?? 0), 0);
  }, [items]);
  const activeCount = items.filter((i) => i.remainingYer == null || i.remainingYer > 0).length;

  const openPay = (orderId: string | null) => {
    if (orderId) void navigate({ to: "/pay", search: { order: orderId } });
  };

  return (
    <>
      <PageHeader
        title="الفواتير"
        subtitle="فواتيرك وحالات الدفع"
        action={
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/account" aria-label="حسابي" className="rounded-full bg-white/15 p-2">
              <User className="size-5" />
            </Link>
            <button type="button" onClick={goBack} aria-label="رجوع" className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-2 text-sm font-bold">
              رجوع
              <ArrowLeft className="size-5" aria-hidden />
            </button>
          </div>
        }
      />
      <Screen>
        {!authLoading && !user ? (
          <div className="mt-6 rounded-3xl border border-[#d8e6f7] bg-white p-8 text-center shadow-sm">
            <span className="icon-tile icon-tile-blue mx-auto size-16 rounded-2xl"><Receipt className="size-8" aria-hidden /></span>
            <p className="mt-4 font-display text-lg font-black text-brand-navy">سجّل الدخول لعرض فواتيرك</p>
            <Link to="/account" search={{ login: true }} className="btn-primary mt-5 inline-block rounded-xl bg-gradient-to-l from-[#FF8A3D] to-[#F26B1D] px-6 py-3 text-sm font-bold text-white">
              تسجيل الدخول
            </Link>
          </div>
        ) : (
          <>
            <section className="flex items-center gap-3 rounded-3xl bg-gradient-to-l from-[#0F3A66] via-[#123F8C] to-[#1E57B5] p-4 text-white shadow-md">
              <span className="icon-tile icon-tile-orange size-12 shrink-0 rounded-2xl"><CreditCard className="size-6" aria-hidden /></span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white/85">إجمالي المتبقي المسجل عليك</p>
                <p className="font-display text-2xl font-black">{money(totalRemaining)}</p>
                <p className="text-xs text-white/80">{activeCount} {activeCount === 1 ? "فاتورة نشطة" : "فواتير نشطة"}</p>
              </div>
            </section>

            {error && (
              <div role="alert" className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">
                <span>{error}</span>
                <button type="button" onClick={() => void load(false)} className="flex shrink-0 items-center gap-1">
                  <RefreshCw className="size-4" /> إعادة المحاولة
                </button>
              </div>
            )}

            <div className="mt-5 mb-2 flex items-center justify-between px-1">
              <h2 className="font-display text-lg font-black text-brand-navy">فواتيرك</h2>
              <span className="rounded-full border border-[#d8e6f7] bg-white px-3 py-1 text-xs font-bold text-[#123F8C]">{items.length} فاتورة</span>
            </div>

            {loading && items.length === 0 ? (
              <div className="space-y-3" role="status" aria-label="تحميل الفواتير">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-40 animate-pulse rounded-3xl border border-[#d8e6f7] bg-white" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-3xl border border-[#d8e6f7] bg-white p-8 text-center shadow-sm">
                <span className="icon-tile icon-tile-blue mx-auto size-14 rounded-2xl"><Receipt className="size-7" aria-hidden /></span>
                <p className="mt-3 font-display text-base font-black text-brand-navy">لا توجد فواتير مرتبطة بحسابك</p>
                <p className="mt-1 text-sm text-slate-500">ستظهر هنا فواتير طلباتك عند إصدارها.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((inv) => {
                  const pct = inv.totalYer != null && inv.totalYer > 0 && inv.paidYer != null
                    ? Math.max(0, Math.min(100, (inv.paidYer / inv.totalYer) * 100))
                    : null;
                  const isPaid = inv.remainingYer != null && inv.remainingYer <= 0 && inv.totalYer != null;
                  const status = isPaid
                    ? "مدفوعة بالكامل"
                    : inv.paidYer != null && inv.paidYer > 0
                      ? `مدفوعة جزئياً • ${Math.round(pct ?? 0)}٪`
                      : inv.paidYer === 0
                        ? "غير مدفوعة"
                        : "بيانات الدفع غير مكتملة";
                  const canPay = !!inv.orderId && inv.remainingYer != null && inv.remainingYer > 0;
                  return (
                    <article key={inv.key} className="rounded-3xl border border-[#d8e6f7] bg-white p-4 shadow-sm">
                      <div className="flex items-center gap-3">
                        <span className="icon-tile icon-tile-blue size-10 shrink-0"><Receipt className="size-5" aria-hidden /></span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-base font-black text-brand-navy">فاتورة {inv.invoiceNumber}</p>
                          <p className="text-xs text-slate-500">{formatDate(inv.createdAt)}</p>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${isPaid ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-[#E5631A]"}`}>
                          {status}
                        </span>
                      </div>

                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EAF1FA]">
                        <span className="block h-full rounded-full bg-gradient-to-l from-[#FF8A3D] to-[#F26B1D]" style={{ width: `${pct ?? 0}%` }} />
                      </div>

                      <div className="mt-3 grid grid-cols-3 overflow-hidden rounded-2xl border border-[#e4edf6] text-center">
                        <div className="p-2">
                          <p className="text-[11px] text-slate-500">الإجمالي</p>
                          <p className="text-sm font-black text-brand-navy">{money(inv.totalYer)}</p>
                        </div>
                        <div className="border-x border-[#e4edf6] p-2">
                          <p className="text-[11px] text-slate-500">المدفوع</p>
                          <p className="text-sm font-black text-emerald-700">{money(inv.paidYer)}</p>
                        </div>
                        <div className="p-2">
                          <p className="text-[11px] text-slate-500">المتبقي</p>
                          <p className="text-sm font-black text-[#E5631A]">{money(inv.remainingYer)}</p>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
                        {isPaid ? (
                          <span className="flex items-center justify-center gap-1 rounded-xl bg-emerald-50 py-2.5 text-sm font-bold text-emerald-700">
                            <Check className="size-4" /> تم السداد بالكامل
                          </span>
                        ) : canPay ? (
                          <button type="button" onClick={() => openPay(inv.orderId)} className="flex items-center justify-center gap-1 rounded-xl bg-gradient-to-l from-[#FF8A3D] to-[#F26B1D] py-2.5 text-sm font-bold text-white shadow-sm">
                            <CreditCard className="size-4" /> ادفع المتبقي {money(inv.remainingYer)}
                          </button>
                        ) : (
                          <span className="flex items-center justify-center rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-500">
                            {inv.orderId ? "بيانات المبلغ غير مكتملة" : "لا يتوفر طلب مرتبط للدفع"}
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={!inv.orderId}
                          onClick={() => openPay(inv.orderId)}
                          className="flex items-center gap-1 rounded-xl border border-[#cfe0f5] bg-white px-3 py-2.5 text-sm font-bold text-[#123F8C] disabled:opacity-50"
                        >
                          <Eye className="size-4" /> التفاصيل
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </Screen>
    </>
  );
}
