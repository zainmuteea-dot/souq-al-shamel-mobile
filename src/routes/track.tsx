import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Check, Hash, Loader2, Phone, Search } from "lucide-react";
import { PageHeader, Screen } from "@/components/app-shell";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { loadCartCustomer, readCartCustomer } from "@/lib/cart-customer";
import {
  ORDER_STATUS_STEPS,
  normalizeOrderStatus,
  orderStatusIndex,
  orderStatusLabel,
} from "@/lib/order-status";

// نفس طريقة البحث في صفحة التتبع بالموقع: رقم التتبع + رقم الهاتف معًا.

function normalizeDigits(v: string) {
  return v.replace(/[٠-٩۰-۹]/g, (d) => {
    const c = d.charCodeAt(0);
    return String(c >= 0x06f0 ? c - 0x06f0 : c - 0x0660);
  });
}

function phoneCandidates(value: string): string[] {
  let digits = normalizeDigits(value).replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("967")) digits = digits.slice(3);
  if (digits.startsWith("0")) digits = digits.slice(1);
  if (!/^7\d{8}$/.test(digits)) return [];
  const intl = `967${digits}`;
  return [...new Set([digits, `0${digits}`, intl, `+${intl}`, `00${intl}`])];
}

type Found = {
  tracking: string;
  customer: string;
  product: string;
  status: string;
  createdAt: string;
};

export const Route = createFileRoute("/track")({
  validateSearch: (s: Record<string, unknown>): { order?: string | undefined } => ({
    order: typeof s["order"] === "string" ? (s["order"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "تتبع الشحنة — السوق الشامل" },
      { name: "description", content: "استعلم عن حالة طلبك وتتبع شحنتك برقم الطلب ورقم الهاتف." },
    ],
  }),
  component: TrackPage,
});

const inputCls =
  "w-full rounded-xl border bg-[#F3F6FB] py-3 pl-3 pr-12 text-sm outline-none focus:ring-2 focus:ring-[#4169E1]";

function TrackPage() {
  const { order: initialOrder } = Route.useSearch();
  const { user } = useAuth();
  const [code, setCode] = useState(initialOrder ?? "");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [found, setFound] = useState<Found | null>(null);

  useEffect(() => {
    if (!user) return;
    const apply = (c: { phone: string }) => setPhone((p) => p || c.phone || "");
    apply(readCartCustomer(user.id));
    void loadCartCustomer(user.id)
      .then(apply)
      .catch(() => {});
  }, [user]);

  async function search(e: FormEvent) {
    e.preventDefault();
    const q = normalizeDigits(code).trim().toUpperCase();
    const phones = phoneCandidates(phone);
    setSearched(false);
    setError("");
    setFound(null);
    if (!q || !phone.trim())
      return setError("لخصوصية حسابك، أدخل رقم التتبع ورقم الهاتف المسجل معًا.");
    if (!/^[A-Z0-9-]{3,80}$/.test(q))
      return setError("تحقق من كتابة رقم التتبع بشكل صحيح، ثم حاول مرة أخرى.");
    if (phones.length === 0)
      return setError("أدخل رقم هاتف يمني صحيحًا يبدأ بـ 7 أو بمفتاح اليمن +967.");
    setLoading(true);
    try {
      const { data, error: qErr } = await supabase()
        .from("orders")
        .select("tracking_code, customer_name, product_name, status, created_at")
        .ilike("tracking_code", q)
        .in("phone", phones)
        .order("created_at", { ascending: false })
        .limit(2);
      if (qErr) throw qErr;
      const rows = (data ?? []) as Array<Record<string, unknown>>;
      if (rows.length > 1) {
        setError("تعذّر تحديد طلب واحد بهذا الرقم. تواصل مع خدمة العملاء للمساعدة.");
        return;
      }
      const r = rows[0];
      if (r) {
        setFound({
          tracking: String(r["tracking_code"] ?? q),
          customer: String(r["customer_name"] ?? ""),
          product: String(r["product_name"] ?? "طلب متجر دولي"),
          status: String(r["status"] ?? "new"),
          createdAt: String(r["created_at"] ?? ""),
        });
      }
      setSearched(true);
    } catch {
      setError("تعذّر إكمال البحث الآن. تحقق من الاتصال ثم حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }

  // الحالة المحفوظة قد تكون مفتاحًا جديدًا أو اسمًا قديمًا؛ نقرأها من المصدر الموحد.
  const statusKey = found ? normalizeOrderStatus(found.status) : null;
  const cancelled = statusKey === "cancelled";
  const stepIndex = found ? orderStatusIndex(found.status) : -1;
  const statusLabel = found ? orderStatusLabel(found.status) : "";

  return (
    <>
      <PageHeader
        title="تتبع الشحنة"
        subtitle="استعلم عن حالة طلبك"
        action={
          <Link
            to="/"
            aria-label="رجوع"
            className="shrink-0 rounded-full bg-primary-foreground/15 p-2"
          >
            <ArrowRight className="size-5" />
          </Link>
        }
      />
      <Screen>
        <form
          onSubmit={search}
          className="rounded-2xl border bg-card p-4 shadow-[0_4px_14px_rgba(20,35,60,0.06)]"
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b pb-3">
            <h2 className="flex items-center gap-2 font-black text-[#14243D]">
              <span className="flex size-8 items-center justify-center rounded-lg bg-[#0F3A66] text-white">
                <Search className="size-4" />
              </span>
              استعلام وتتبع الشحنة
            </h2>
            <span className="rounded-lg border border-[#F5C77E] bg-[#FFF6E5] px-2 py-1 text-[10px] font-bold text-[#9A5B00]">
              تحديث مباشر للحالة ⚡
            </span>
          </div>
          <label className="block text-xs font-bold">
            رقم الطلب أو الشحنة
            <div className="relative mt-1">
              <input
                dir="ltr"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="أدخل كود التتبع أو رقم الطلب"
                className={`${inputCls} text-right`}
              />
              <Hash className="pointer-events-none absolute right-2 top-1/2 size-8 -translate-y-1/2 rounded-lg bg-[#E3EEF8] p-2 text-[#0F3A66]" />
            </div>
          </label>
          <label className="mt-3 block text-xs font-bold">
            رقم الهاتف أو الواتساب
            <div className="relative mt-1">
              <input
                dir="ltr"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="967777777777"
                className={`${inputCls} text-right`}
              />
              <Phone className="pointer-events-none absolute right-2 top-1/2 size-8 -translate-y-1/2 rounded-lg bg-[#FFF1E3] p-2 text-[#E97419]" />
            </div>
          </label>
          <button
            type="submit"
            disabled={loading}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-[#0F3A66] to-[#2E62B5] py-3.5 text-sm font-black text-white shadow-lg disabled:opacity-60"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
            تتبع طلبك الآن 🔍
          </button>
          {error && (
            <p
              role="alert"
              className="mt-3 flex items-start gap-1.5 rounded-xl bg-red-50 p-2.5 text-xs font-bold text-red-700"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" /> {error}
            </p>
          )}
        </form>

        {searched && !found && !error && (
          <div className="mt-3 rounded-2xl border bg-card p-4 text-center text-sm font-bold text-muted-foreground">
            لم نجد طلبًا بهذا الرقم ورقم الهاتف. تأكد من البيانات وحاول مرة أخرى.
          </div>
        )}

        {found && (
          <section className="mt-3 rounded-2xl border bg-card p-4 shadow-[0_4px_14px_rgba(20,35,60,0.06)]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] text-muted-foreground">رقم التتبع</p>
                <p dir="ltr" className="text-right text-lg font-black text-[#0F3A66]">
                  {found.tracking}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-black ${cancelled ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}
              >
                {statusLabel}
              </span>
            </div>
            <p className="mt-2 text-xs font-bold text-[#14243D]">{found.product}</p>
            {found.createdAt && (
              <p className="mt-1 text-[11px] text-muted-foreground">
                تاريخ الطلب: {new Date(found.createdAt).toLocaleDateString("ar")}
              </p>
            )}
            {!cancelled && (
              <ol className="mt-4 space-y-2.5 border-r-2 border-[#E3EEF8] pr-4">
                {ORDER_STATUS_STEPS.map((s, i) => {
                  const done = stepIndex >= 0 && i < stepIndex;
                  const current = i === stepIndex;
                  const finished = current && s.key === "delivered";
                  return (
                    <li
                      key={s.key}
                      aria-current={current ? "step" : undefined}
                      className="relative flex items-center gap-2 text-xs"
                    >
                      <span
                        className={`absolute -right-[23px] grid size-4 place-items-center rounded-full ${
                          done || finished
                            ? "bg-emerald-500 text-white"
                            : current
                              ? "bg-[#F97316] text-white ring-4 ring-[#FFE3CC]"
                              : "bg-[#E3EEF8]"
                        }`}
                      >
                        {(done || finished) && <Check className="size-2.5" strokeWidth={3} />}
                        {current && !finished && (
                          <span className="size-1.5 rounded-full bg-white" />
                        )}
                      </span>
                      <span
                        className={
                          current
                            ? "font-black text-[#E97419]"
                            : done
                              ? "font-black text-[#14243D]"
                              : "text-muted-foreground"
                        }
                      >
                        {s.label}
                      </span>
                      {current && (
                        <span className="rounded-full bg-[#FFF1E3] px-2 py-0.5 text-[10px] font-black text-[#E97419]">
                          الحالية
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
            {statusKey === "priced_waiting_pay" && (
              <Link
                to="/pay"
                search={{ order: found.tracking }}
                className="mt-4 block rounded-2xl bg-gradient-to-l from-[#1E9E5A] to-[#34C77B] py-3 text-center text-sm font-black text-white"
              >
                ادفع الآن
              </Link>
            )}
          </section>
        )}
      </Screen>
    </>
  );
}
