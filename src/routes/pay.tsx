import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import {
  AlertCircle,
  ArrowRight,
  BellRing,
  Camera,
  Check,
  ClipboardList,
  Copy,
  CreditCard,
  Hash,
  Info,
  Loader2,
  Wallet as WalletIcon,
} from "lucide-react";
import { PageHeader, Screen, SignInPrompt } from "@/components/app-shell";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

// نفس منطق صفحة الدفع في الموقع: الدفعة تُحفظ في جدول payments بحالة pending
// وتراجعها الإدارة من لوحة المدفوعات.

const FIXED_YER_RATE = { SAR: 140, USD: 535 } as const;
const UNIFIED_PHONE = "772399744";
const UNIFIED_NAME = "زين العابدين مطيع حاتم الوصابي";
const MAX_RECEIPT_BYTES = 2 * 1024 * 1024;
const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp"];

type Wallet = { key: string; label: string; grad: [string, string]; logoUrl: string };

const WALLETS: Wallet[] = [
  {
    key: "kuraimi",
    label: "الكريمي جوال / حاسب",
    grad: ["#13b0cf", "#0e6f8e"],
    logoUrl:
      "https://play-lh.googleusercontent.com/6IZttTeyjm-9x0Do0AMsmTzFOIAYnLGO08ykQRkZfwd4d5YcTFyJFhsn6wNIToHBvHrK17wz--r3kmPwpR1tSw=w240-h240",
  },
  {
    key: "onecash",
    label: "ون كاش OneCash",
    grad: ["#9f67f0", "#6d28d9"],
    logoUrl:
      "https://play-lh.googleusercontent.com/WqrsU_pFeqT63UuvAH8vavDeee22oJWtrp6TuVyqbWddB8EtkSToVwPUzp-arwD_3em6VnzDHF-8STWhujko1Q=w240-h240",
  },
  {
    key: "floosak",
    label: "فلوسك Floosak",
    grad: ["#5b8def", "#1d4ed8"],
    logoUrl:
      "https://play-lh.googleusercontent.com/zFQM3P20sCb90Z6JHrp7vHAPJAPxXNDyMzVHxABxSMTWVA6i2mCKPQJhtLf3FUlV01jkVS87iDT_wa80NUaQLw=w240-h240",
  },
  {
    key: "jawali",
    label: "جوالي Jawali",
    grad: ["#ec4899", "#9d174d"],
    logoUrl:
      "https://play-lh.googleusercontent.com/cdKHQ0C8LHUZ957w5cNWEXtZzCwntobKsfM4cipF0KR9_1Tv9ys0_5oNh0RCSwjpTzosfJ5J-fQGFvBq3vH2YA=w240-h240",
  },
  {
    key: "jeeb",
    label: "جيب Jeeb",
    grad: ["#2bc0ea", "#0369a1"],
    logoUrl:
      "https://play-lh.googleusercontent.com/DD6sJ8x9gQZ0uu84r5xD7-yUR2Ckc8CotMJmAhTrTM5pl8NEUdZA0rqBtXUqOyzoSzWC0OfuMvyvoDRRO6EpjQ=w240-h240",
  },
  {
    key: "najm",
    label: "حوالة النجم",
    grad: ["#fb923c", "#ea580c"],
    logoUrl: "https://iconape.com/wp-content/files/uw/365504/png/alnajm-01.png",
  },
];

function resolveOrderTotalYER(storedTotal: unknown, notes: string | null | undefined): number {
  const m = (notes ?? "").match(/السعر المعلن:\s*([\d,]+(?:\.\d+)?)\s*([^|]*)/);
  if (m) {
    const amount = Number((m[1] ?? "").replace(/,/g, ""));
    const cur = (m[2] ?? "").trim().toLowerCase();
    if (Number.isFinite(amount) && amount > 0) {
      if (cur.includes("سعودي") || cur.includes("ر.س") || cur.includes("sar"))
        return Math.round(amount * FIXED_YER_RATE.SAR);
      if (cur.includes("$") || cur.includes("دولار") || cur.includes("usd"))
        return Math.round(amount * FIXED_YER_RATE.USD);
      if (cur.includes("يمني") || cur.includes("ر.ي") || cur.includes("yer"))
        return Math.round(amount);
    }
  }
  const saved = Number(storedTotal);
  return Number.isFinite(saved) && saved > 0 ? saved : 0;
}

function fmt(n: number) {
  if (!n || Number.isNaN(n)) return "0";
  return Math.round(n).toLocaleString("en-US");
}

export const Route = createFileRoute("/pay")({
  validateSearch: (s: Record<string, unknown>): { order: string } => ({
    order: typeof s["order"] === "string" ? (s["order"] as string) : "",
  }),
  head: () => ({
    meta: [
      { title: "الدفع — السوق الشامل" },
      { name: "description", content: "ادفع قيمة طلبك عبر طرق الدفع المعتمدة في السوق الشامل." },
    ],
  }),
  component: PayPage,
});

function Card({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-4 shadow-[0_4px_14px_rgba(20,35,60,0.06)]">
      <h2 className="mb-3 flex items-center gap-2 font-black text-[#14243D]">
        <span className="flex size-8 items-center justify-center rounded-lg bg-[#E3EEF8] text-[#004A8D]">
          {icon}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function WalletLogo({ w, size = 40 }: { w: Wallet; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        style={{
          width: size,
          height: size,
          background: `linear-gradient(135deg, ${w.grad[0]}, ${w.grad[1]})`,
        }}
        className="grid shrink-0 place-items-center rounded-xl text-[10px] font-black text-white"
      >
        {w.label.slice(0, 3)}
      </div>
    );
  }
  return (
    <img
      src={w.logoUrl}
      alt={w.label}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 rounded-xl border bg-white object-contain p-0.5"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

type OrderInfo = { id: string; tracking: string; customer: string; phone: string; product: string };

function PayPage() {
  const { order } = Route.useSearch();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [info, setInfo] = useState<OrderInfo | null>(null);
  const [total, setTotal] = useState(0);
  const [paid, setPaid] = useState(0);
  const [status, setStatus] = useState("بانتظار الدفع");
  const [isNotified, setIsNotified] = useState(false);
  const [walletKey, setWalletKey] = useState("kuraimi");
  const [receipt, setReceipt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const remaining = Math.max(total - paid, 0);
  const wallet = WALLETS.find((w) => w.key === walletKey) ?? WALLETS[0]!;
  const isPaid = total > 0 && paid >= total;

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    if (!order) {
      setLoadError("لم يصل رقم الطلب إلى صفحة الدفع. افتح الدفع من الطلب الصحيح.");
      setLoading(false);
      return;
    }
    try {
      const { data: o, error: oErr } = await supabase()
        .from("orders")
        .select(
          "id, tracking_code, customer_name, phone, product_name, notes, status, user_id, total_cost_yer",
        )
        .eq("tracking_code", order)
        .maybeSingle();
      if (oErr) throw new Error(`تعذر تحميل بيانات الطلب: ${oErr.message}`);
      if (!o) {
        setLoadError("لم نعثر على هذا الطلب. تحقق من رقم التتبع.");
        return;
      }
      const row = o as Record<string, unknown>;
      const { data: pays, error: pErr } = await supabase()
        .from("payments")
        .select("id, amount, status, receipt_image, currency")
        .eq("order_id", String(row["id"]));
      if (pErr) throw new Error(`تعذر تحميل سجل الدفعات: ${pErr.message}`);

      let approved = 0;
      let pending = false;
      let latestReceipt = "";
      for (const p of (pays ?? []) as Array<Record<string, unknown>>) {
        const st = String(p["status"] ?? "");
        if (st === "approved") {
          const cur = String(p["currency"] ?? "")
            .trim()
            .toUpperCase();
          if (!["YER", "ر.ي", "ريال يمني"].includes(cur))
            throw new Error("توجد دفعة بعملة مختلفة؛ تواصل مع الإدارة لتأكيد المتبقي قبل التحويل.");
          approved += Number(p["amount"]) || 0;
        } else if (st === "pending" || st === "بانتظار التأكيد") {
          pending = true;
          if (p["receipt_image"]) latestReceipt = String(p["receipt_image"]);
        }
      }

      const t = resolveOrderTotalYER(row["total_cost_yer"], row["notes"] as string | null);
      setInfo({
        id: String(row["id"]),
        tracking: String(row["tracking_code"] ?? order),
        customer: String(row["customer_name"] ?? ""),
        phone: String(row["phone"] ?? ""),
        product: String(row["product_name"] ?? "طلب متجر دولي"),
      });
      setTotal(t);
      setPaid(approved);
      if (t <= 0)
        setLoadError(
          "تم تحميل الطلب، لكن لم يُسجل إجمالي يمكن التحقق منه. لا تحوّل مبلغاً الآن؛ تواصل مع الإدارة لتأكيد المبلغ.",
        );
      if (t > 0 && approved >= t) {
        setStatus("مدفوع بالكامل");
        setIsNotified(false);
      } else if (approved > 0) {
        setStatus(pending ? "قيد مراجعة الدفعة الإضافية" : "مدفوع جزئياً");
        setIsNotified(pending);
      } else if (pending) {
        setStatus("قيد مراجعة الدفع والتأكيد");
        setIsNotified(true);
      } else {
        setStatus(String(row["status"] ?? "") || "بانتظار الدفع");
        setIsNotified(false);
      }
      if (latestReceipt) setReceipt(latestReceipt);
    } catch (e) {
      setLoadError(
        `${e instanceof Error ? e.message : "تعذر تحميل بيانات الدفع."} تحقق من الاتصال ثم أعد المحاولة.`,
      );
    } finally {
      setLoading(false);
    }
  }, [order]);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!RECEIPT_TYPES.includes(file.type)) {
      setError("نوع الصورة غير مدعوم. اختر صورة JPEG أو PNG أو WEBP.");
      input.value = "";
      return;
    }
    if (file.size > MAX_RECEIPT_BYTES) {
      setError("حجم صورة السند أكبر من 2MB. اختر صورة أصغر.");
      input.value = "";
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = (ev) => {
      const r = ev.target?.result;
      if (typeof r === "string") setReceipt(r);
      else setError("تعذر قراءة صورة السند. حاول مرة أخرى.");
    };
    reader.onerror = () => setError("تعذر قراءة صورة السند. حاول مرة أخرى.");
    reader.readAsDataURL(file);
  }

  async function copyAcc() {
    try {
      await navigator.clipboard.writeText(UNIFIED_PHONE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* optional */
    }
  }

  async function notifyAdmin() {
    if (!user || !info || isNotified || sending || loading || loadError) return;
    setSending(true);
    setError("");
    try {
      if (!receipt) throw new Error("أرفق صورة سند التحويل أولاً قبل إشعار الإدارة.");
      if (!Number.isFinite(remaining) || remaining <= 0)
        throw new Error("لا يوجد مبلغ متبقٍ صالح للدفع.");
      const { data: own, error: ownErr } = await supabase()
        .from("orders")
        .select("id, user_id")
        .eq("id", info.id)
        .maybeSingle();
      if (ownErr) throw new Error(`تعذر التحقق من ملكية الطلب: ${ownErr.message}`);
      if (!own || (own as Record<string, unknown>)["user_id"] !== user.id)
        throw new Error("هذا الطلب غير مرتبط بحسابك. سجّل الدخول بالحساب الذي أنشأ الطلب.");
      const { error: insErr } = await supabase()
        .from("payments")
        .insert({
          order_id: info.id,
          tracking_code: info.tracking,
          customer_name: info.customer || null,
          phone: info.phone || null,
          user_id: user.id,
          wallet: wallet.label,
          amount: remaining,
          currency: "ر.ي",
          receipt_image: receipt,
          status: "pending",
        } as never);
      if (insErr) throw new Error(`تعذر حفظ الدفعة: ${insErr.message}`);
      setSaved(true);
      setIsNotified(true);
      setStatus("قيد مراجعة الدفع والتأكيد");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر حفظ الدفعة. أعد المحاولة.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <PageHeader
        title="طرق الدفع"
        subtitle="أودِع بأمان"
        action={
          <Link
            to="/new-order"
            aria-label="رجوع"
            className="shrink-0 rounded-full bg-primary-foreground/15 p-2"
          >
            <ArrowRight className="size-5" />
          </Link>
        }
      />
      <Screen>
        {!user ? (
          authLoading ? null : (
            <SignInPrompt text="سجّل دخولك لإتمام الدفع" />
          )
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
            <Loader2 className="size-5 animate-spin" /> جارٍ تحميل بيانات الطلب…
          </div>
        ) : !info ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
            {loadError || "تعذر تحميل الطلب."}
            <button
              type="button"
              onClick={() => void load()}
              className="mt-3 block rounded-xl bg-[#004A8D] px-4 py-2 text-white"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <Card title="بيانات الطلب والتأكيد" icon={<ClipboardList className="size-4" />}>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border bg-[#F3F6FB] p-3">
                  <p className="text-[11px] text-muted-foreground">رقم الطلب / التتبع</p>
                  <p
                    dir="ltr"
                    className="mt-1 flex items-center justify-end gap-1 font-black text-[#14243D]"
                  >
                    <Hash className="size-4" />
                    {info.tracking}
                  </p>
                </div>
                <div className="rounded-xl border bg-[#F3F6FB] p-3">
                  <p className="text-[11px] text-muted-foreground">حالة السداد الحالية</p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-black ${isPaid ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
                  >
                    {status}
                  </span>
                </div>
              </div>
              <p className="mt-3 text-xs font-bold text-[#14243D]">
                {info.customer}
                {info.phone ? <span dir="ltr"> • {info.phone}</span> : null}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">{info.product}</p>
              {!isPaid && !isNotified && (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#F5C77E] bg-[#FFF6E5] px-3 py-2.5 text-xs font-bold text-[#9A5B00]">
                  <BellRing className="size-4 shrink-0" /> يرجى إيداع المبلغ وإشعار الإدارة للمراجعة
                  الفورية
                </div>
              )}
            </Card>

            <Card title="ملخص المبالغ المالية" icon={<WalletIcon className="size-4" />}>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-[#EEF4FB] p-2.5">
                  <p className="text-[11px] text-muted-foreground">الإجمالي المطلوب</p>
                  <p className="mt-1 text-lg font-black text-[#004A8D]">{fmt(total)}</p>
                  <p className="text-[10px] text-muted-foreground">ر.ي</p>
                </div>
                <div className="rounded-xl bg-[#EEF4FB] p-2.5">
                  <p className="text-[11px] text-muted-foreground">المدفوع حالياً</p>
                  <p className="mt-1 text-lg font-black text-emerald-600">{fmt(paid)}</p>
                  <p className="text-[10px] text-muted-foreground">ر.ي</p>
                </div>
                <div className="rounded-xl bg-[#EEF4FB] p-2.5">
                  <p className="text-[11px] text-muted-foreground">المتبقي عليكم</p>
                  <p className="mt-1 text-lg font-black text-red-600">{fmt(remaining)}</p>
                  <p className="text-[10px] text-muted-foreground">ر.ي</p>
                </div>
              </div>
              {loadError && (
                <p className="mt-3 rounded-xl bg-red-50 p-2.5 text-xs font-bold text-red-700">
                  {loadError}
                </p>
              )}
            </Card>

            {isPaid ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center text-sm font-black text-emerald-700">
                <Check className="mx-auto mb-1 size-6" /> تم سداد هذا الطلب بالكامل. شكراً لك!
              </div>
            ) : (
              <Card title="طريقة الدفع المعتمدة" icon={<CreditCard className="size-4" />}>
                <div className="grid grid-cols-2 gap-2">
                  {WALLETS.map((w) => {
                    const active = w.key === walletKey;
                    return (
                      <button
                        key={w.key}
                        type="button"
                        onClick={() => setWalletKey(w.key)}
                        disabled={isNotified}
                        aria-pressed={active}
                        className={`relative flex items-center gap-2 rounded-xl border-2 p-2.5 text-right text-xs font-black transition ${active ? "border-[#F2B34B] bg-[#FFF8EC]" : "border-transparent bg-[#F3F6FB]"} disabled:opacity-70`}
                      >
                        <WalletLogo w={w} size={36} />
                        <span className="leading-4 text-[#14243D]">{w.label}</span>
                        {active && (
                          <span className="absolute -left-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-emerald-500 text-white">
                            <Check className="size-3" strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#1B6C8C] to-[#0B3F63] p-4 text-white">
                  <div className="flex items-center gap-3">
                    <WalletLogo w={wallet} size={44} />
                    <div>
                      <p className="text-[11px] text-white/70">أودِع عبر</p>
                      <p className="font-black">{wallet.label}</p>
                    </div>
                  </div>
                  <div className="mt-3 space-y-3 rounded-xl bg-white/10 p-3">
                    <div>
                      <p className="text-[11px] text-white/70">اسم المستلم المعتمد:</p>
                      <p className="font-black">{UNIFIED_NAME}</p>
                    </div>
                    <div className="flex items-center justify-between border-t border-white/15 pt-3">
                      <div>
                        <p className="text-[11px] text-white/70">رقم الحساب / المحفظة:</p>
                        <p dir="ltr" className="text-right text-xl font-black tracking-wider">
                          {UNIFIED_PHONE}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void copyAcc()}
                        aria-label="نسخ رقم الحساب"
                        className="rounded-lg bg-white/15 p-2"
                      >
                        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                      </button>
                    </div>
                  </div>

                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={onFile}
                  />
                  <button
                    type="button"
                    disabled={isNotified}
                    onClick={() => fileRef.current?.click()}
                    className="mt-3 w-full rounded-xl border-2 border-dashed border-white/40 p-3 text-xs font-black disabled:opacity-80"
                  >
                    {receipt ? (
                      <span className="flex flex-col items-center gap-2">
                        <img
                          src={receipt}
                          alt="سند التحويل"
                          className="max-h-40 rounded-lg object-contain"
                        />
                        {!isNotified && "اضغط لتغيير صورة السند"}
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        <Camera className="size-4" /> اضغط هنا لتحميل صورة إشعار الدفع (سند التحويل)
                      </span>
                    )}
                  </button>
                  <p className="mt-3 flex gap-1.5 text-[11px] leading-5 text-white/80">
                    <Info className="mt-0.5 size-3.5 shrink-0" />
                    أودِع المبلغ المطلوب ({fmt(remaining)} ر.ي) إلى الرقم والاسم أعلاه، ثم ارفع صورة
                    الإشعار واضغط على الزر أدناه لتأكيد الإيداع.
                  </p>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="mt-3 flex items-start gap-1.5 rounded-xl bg-red-50 p-2.5 text-xs font-bold text-red-700"
                  >
                    <AlertCircle className="mt-0.5 size-4 shrink-0" /> {error}
                  </p>
                )}

                {isNotified ? (
                  <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-center text-sm font-black text-emerald-700">
                    {saved ? "تم إرسال إشعار الدفع للإدارة ✅" : "دفعتك قيد المراجعة"}
                    <p className="mt-1 text-xs font-bold">سنراجع السند ونؤكد الدفعة قريباً.</p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void notifyAdmin()}
                    disabled={sending || !!loadError || remaining <= 0}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-[#1E9E5A] to-[#34C77B] py-3.5 text-sm font-black text-white shadow-lg disabled:opacity-60"
                  >
                    {sending && <Loader2 className="size-4 animate-spin" />}
                    لقد أودعت المبلغ — إشعار الإدارة الآن
                  </button>
                )}
              </Card>
            )}
          </div>
        )}
      </Screen>
    </>
  );
}
