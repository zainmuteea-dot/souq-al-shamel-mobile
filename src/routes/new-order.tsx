import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Check, ChevronLeft, Copy, CreditCard, Plus, CircleDollarSign, Link2, MapPin, MessageSquare, Phone, Rocket, ShoppingCart, Truck, User } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Screen, SignInPrompt } from "@/components/app-shell";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { normalizeProductUrl } from "@/lib/order-total";
import { insertWithUniqueTracking, type InsertResult } from "@/lib/order-insert";
import { loadCartCustomer, readCartCustomer, saveCartCustomer } from "@/lib/cart-customer";

type Currency = "SAR" | "USD" | "YER";
const RATES: Record<Currency, number> = { SAR: 140, USD: 535, YER: 1 };
const CURRENCY_LABEL: Record<Currency, string> = { SAR: "ر.س سعودي", USD: "$ دولار", YER: "ر.ي يمني" };

const STORES = [
  { key: "shein", label: "SHEIN", test: /shein\./i },
  { key: "aliexpress", label: "AliExpress", test: /aliexpress\./i },
  { key: "amazon", label: "Amazon", test: /amazon\.|amzn\./i },
  { key: "noon", label: "Noon", test: /noon\./i },
  { key: "temu", label: "TEMU", test: /temu\./i },
  { key: "ebay", label: "eBay", test: /ebay\./i },
  { key: "trendyol", label: "Trendyol", test: /trendyol\./i },
] as const;

function storeLabel(url: string, fallback?: string): string {
  const found = STORES.find((s) => s.test.test(url.trim()));
  if (found) return found.label;
  return STORES.find((s) => s.key === fallback?.toLowerCase())?.label ?? "متجر دولي";
}

function isUrlLike(value: string): boolean {
  const v = value.trim();
  return /^(?:https?:\/\/|www\.)/i.test(v) || /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[/:?#]|$)/i.test(v);
}

function trackingCode(): string {
  const random = new Uint32Array(1);
  crypto.getRandomValues(random);
  return `SQ-${100000 + ((random[0] ?? 0) % 900000)}`;
}

export const Route = createFileRoute("/new-order")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { store?: string | undefined; url?: string | undefined; price?: string | number | undefined; currency?: string | undefined } => ({
    store: typeof search["store"] === "string" ? (search["store"] as string) : undefined,
    url: typeof search["url"] === "string" ? (search["url"] as string) : undefined,
    price:
      typeof search["price"] === "number" || (typeof search["price"] === "string" && search["price"] !== "")
        ? (search["price"] as string | number)
        : undefined,
    currency: typeof search["currency"] === "string" ? (search["currency"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "طلب جديد — السوق الشامل" },
      { name: "description", content: "أرسل رابط منتجك من أي متجر عالمي ونوصله لباب بيتك." },
      { property: "og:title", content: "طلب جديد — السوق الشامل" },
      { property: "og:description", content: "أرسل رابط منتجك من أي متجر عالمي ونوصله لباب بيتك." },
    ],
  }),
  component: NewOrderPage,
});

function Section({ n, title, icon, children }: { n: number; title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-4 shadow-[0_4px_14px_rgba(20,35,60,0.06)]">
      <h2 className="mb-3 flex items-center gap-2 font-black text-[#14243D]">
        <span className="flex size-7 items-center justify-center rounded-lg bg-[#0F3A66] text-sm text-white">{n}</span>
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

type SmsOutcome = "pending" | "accepted" | "failed" | "unknown";

const inputCls = "w-full rounded-xl border bg-[#F3F6FB] px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-[#4169E1]";

function NewOrderPage() {
  const { store, url: presetUrl, price: presetPrice, currency: presetCurrency } = Route.useSearch();
  const { user } = useAuth();
  const [url, setUrl] = useState(presetUrl ?? "");
  const [price, setPrice] = useState(presetPrice != null ? String(presetPrice) : "");
  const [currency, setCurrency] = useState<Currency>(
    presetCurrency === "USD" || presetCurrency === "YER" || presetCurrency === "SAR" ? presetCurrency : "SAR",
  );
  const [address, setAddress] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [sms, setSms] = useState<{ outcome: SmsOutcome; message: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const edited = useRef(new Set<string>());

  // Fill name, phone and address automatically from the customer's account.
  useEffect(() => {
    if (!user) return;
    let active = true;
    const apply = (c: { name: string; phone: string; city: string; address: string }) => {
      if (!active) return;
      const addr = [c.city, c.address].filter(Boolean).join("، ");
      if (!edited.current.has("name") && c.name && !isUrlLike(c.name)) setName(c.name);
      if (!edited.current.has("phone") && c.phone) setPhone(c.phone);
      if (!edited.current.has("address") && addr) setAddress(addr);
    };
    apply(readCartCustomer(user.id));
    void loadCartCustomer(user.id).then(apply).catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  const edit = (field: string, set: (v: string) => void) => (v: string) => {
    edited.current.add(field);
    set(v);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!user || busy) return;
    const amount = Number(price);
    if (!url.trim()) return void toast.error("ضع رابط السلة أو المنتج.");
    const productUrl = normalizeProductUrl(url);
    if (!productUrl) return void toast.error("ضع رابطًا صحيحًا يبدأ بـ https:// من المتجر.");
    if (!price.trim() || !Number.isFinite(amount) || amount <= 0) return void toast.error("اكتب سعر السلة الصحيح (أكبر من صفر).");
    if (address.trim().length < 5) return void toast.error("اكتب عنوان التوصيل بالتفصيل (5 أحرف على الأقل).");
    if (name.trim().length < 2 || isUrlLike(name)) return void toast.error("اكتب اسم المستلم.");
    if (phone.trim().length < 7 || phone.includes("@") || isUrlLike(phone)) return void toast.error("اكتب رقم هاتف صحيح.");

    setBusy(true);
    try {
      const sb = supabase();
      // getSession يقرأ الجلسة المحفوظة على الجهاز، فلا يظهر «انتهت جلستك» عند ضعف الإنترنت.
      const { data: sess } = await sb.auth.getSession();
      const authUser = sess.session?.user ?? user;
      if (!authUser) return void toast.error("انتهت جلستك، سجّل الدخول مرة ثانية.");
      const label = storeLabel(productUrl, store);
      const notesSummary = [
        `العنوان: ${address.trim()}`,
        `السعر المعلن: ${price.trim()} ${CURRENCY_LABEL[currency]}`,
        notes.trim() ? `ملاحظات: ${notes.trim()}` : "",
      ].filter(Boolean).join(" | ");
      const { data, error, code } = await insertWithUniqueTracking<{ id: string; tracking_code: string }>(
        (trackingValue) =>
          sb
            .from("orders")
            .insert({
              tracking_code: trackingValue,
              order_number: trackingValue,
              customer_name: name.trim(),
              phone: phone.trim(),
              product_link: productUrl,
              product_name: `طلب ${label}`,
              notes: notesSummary,
              total_cost_usd: currency === "USD" ? amount : null,
              total_cost_sar: currency === "SAR" ? amount : null,
              total_cost_yer: Math.round(amount * RATES[currency]),
              quote_currency: currency,
              original_currency: currency,
              status: "جديد",
              user_id: authUser.id,
              sms_status: "pending",
            })
            .select("id, tracking_code")
            .single() as unknown as PromiseLike<InsertResult<{ id: string; tracking_code: string }>>,
        trackingCode,
      );
      if (error || !data) {
        console.error("order insert failed", error);
        return void toast.error(`تعذر حفظ الطلب: ${error?.message ?? "لم يصل تأكيد الحفظ"}`);
      }
      saveCartCustomer(authUser.id, { name: name.trim(), phone: phone.trim(), city: "", address: address.trim() });
      setDone(String(data.tracking_code || code));
      window.scrollTo({ top: 0, behavior: "smooth" });
      // Same order confirmation as the website; the order is already saved whatever happens here.
      setSms({ outcome: "pending", message: "" });
      void sendConfirmation(data.id as string, String(data.tracking_code || code));
    } catch (err) {
      console.error(err);
      toast.error("تعذر الاتصال بالخادم، تأكد من الإنترنت وحاول مرة ثانية.");
    } finally {
      setBusy(false);
    }
  }

  async function sendConfirmation(orderId: string, code: string) {
    try {
      const { data, error } = await supabase().functions.invoke("send-sms", { body: { orderId } });
      if (error) {
        let detail = error.message || "تعذر الاتصال بخدمة الرسائل.";
        let status: string | undefined;
        const context = (error as unknown as { context?: unknown }).context;
        if (context instanceof Response) {
          try {
            const body = await context.clone().json();
            if (typeof body?.error === "string") detail = body.error;
            if (typeof body?.status === "string") status = body.status;
          } catch {
            /* keep the generic message */
          }
        }
        setSms({ outcome: status === "failed" ? "failed" : "unknown", message: detail });
      } else if (data?.accepted === true) {
        setSms({ outcome: "accepted", message: `قبل مزود الخدمة رسالة تأكيد تتضمن رقم التتبع ${code}. هذا لا يؤكد وصولها للهاتف.` });
      } else {
        setSms({
          outcome: data?.status === "failed" ? "failed" : "unknown",
          message: typeof data?.error === "string" ? data.error : "لم تصل نتيجة مؤكدة من خدمة الرسائل. لا تعِد تقديم الطلب.",
        });
      }
    } catch {
      setSms({ outcome: "unknown", message: "تعذّر تأكيد نتيجة رسالة التأكيد. لا تعِد تقديم الطلب." });
    }
  }

  function copyCode() {
    if (!done) return;
    void navigator.clipboard?.writeText(done).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }).catch(() => {});
  }

  function resetForm() {
    setDone(null);
    setSms(null);
    setUrl("");
    setPrice("");
    setNotes("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const amount = Number(price);
  const yer = Number.isFinite(amount) && amount > 0 ? Math.round(amount * RATES[currency]) : 0;

  return (
    <>
      <PageHeader
        title="طلب جديد"
        subtitle="تسوّق عالميًا واستلم محليًا"
        action={
          <Link to="/" aria-label="رجوع" className="shrink-0 rounded-full bg-primary-foreground/15 p-2">
            <ArrowRight className="size-5" />
          </Link>
        }
      />
      <Screen>
        {!user ? (
          <SignInPrompt text="سجّل دخولك لتقديم الطلب" />
        ) : done ? (
          <>
            <section className="rounded-3xl border bg-card px-5 py-7 text-center shadow-[0_8px_24px_rgba(20,35,60,0.08)]">
              <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-gradient-to-b from-[#34C77B] to-[#1E9E5A] text-white shadow-[0_6px_16px_rgba(30,158,90,0.35)]">
                <Check className="size-9" strokeWidth={3} />
              </div>
              <h2 className="mt-4 text-lg font-black text-[#14243D]">تم إرسال واستلام طلبك بنجاح! 🎉</h2>
              <p className="mt-2 text-xs text-muted-foreground">تم تسجيل طلبك في النظام. احتفظ برقم التتبع لمراجعة الطلب والدفع.</p>
              {sms && (
                <div role="status" aria-live="polite" className="mt-4 rounded-xl border border-[#F5C77E] bg-[#FFF6E5] px-3 py-2.5 text-right text-xs font-bold leading-5 text-[#9A5B00]">
                  {sms.message || "جارٍ تسجيل نتيجة رسالة التأكيد…"}
                </div>
              )}
              <div className="mx-auto mt-5 max-w-[260px] rounded-2xl border-2 border-dashed border-[#9DB6E0] bg-[#F3F7FD] px-4 py-3">
                <p className="text-xs text-muted-foreground">رقم تتبع طلبك:</p>
                <div className="mt-1 flex items-center justify-center gap-2">
                  <span dir="ltr" className="text-2xl font-black tracking-wide text-[#0F3A66]">{done}</span>
                  <button type="button" onClick={copyCode} aria-label="نسخ رقم التتبع" className="rounded-lg bg-[#E1EAF8] p-1.5 text-[#0F3A66]">
                    {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                  </button>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button type="button" onClick={resetForm} className="flex items-center justify-center gap-2 rounded-2xl border-2 border-[#F2B34B] bg-card py-3 text-sm font-black text-[#14243D]">
                  طلب منتج آخر
                  <Plus className="size-4" strokeWidth={2.6} />
                </button>
                <Link to="/pay" search={{ order: done }} className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-[#0F3A66] to-[#2E62B5] py-3 text-sm font-black text-white shadow-lg">
                  <CreditCard className="size-4" />
                  طرق الدفع
                </Link>
              </div>
            </section>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-bold text-[#0F3A66]">
              <span className="flex items-center gap-1"><Check className="size-3.5 text-emerald-600" /> فحص ومطابقة أصلية</span>
              <span className="flex items-center gap-1"><Truck className="size-3.5 text-[#FF7F16]" /> توصيل لكافة المدن</span>
              <span className="flex items-center gap-1"><Check className="size-3.5 text-emerald-600" /> تأكيد بالواتساب</span>
            </div>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <Section n={1} title="تفاصيل السلة" icon={<ShoppingCart className="size-5 text-[#0F3A66]" />}>
              <label className="block text-xs font-bold">
                رابط السلة / المنتج <span className="text-destructive">*</span>
                <div className="relative mt-1">
                  <input dir="ltr" type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="الصق رابط المنتج من أي متجر عالمي (SHEIN، Amazon، AliExpress)" className={`${inputCls} pl-9 text-right`} />
                  <Link2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                </div>
              </label>
            </Section>

            <Section n={2} title="سعر السلعة في المتجر الأصلي" icon={<CircleDollarSign className="size-5 text-[#0F3A66]" />}>
              <label className="block text-xs font-bold">
                سعر السلعة في المتجر الأصلي <span className="text-destructive">*</span>
                <div className="mt-1 flex gap-2">
                  <input dir="ltr" type="number" inputMode="decimal" min="0" step="any" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" className={`${inputCls} flex-1 text-right`} />
                  <select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} className="rounded-xl border bg-card px-3 text-sm font-bold">
                    <option value="SAR">ر.س سعودي</option>
                    <option value="USD">$ دولار</option>
                    <option value="YER">ر.ي يمني</option>
                  </select>
                </div>
              </label>
              <p className="mt-2 border-r-2 border-[#FF7F16] pr-2 text-xs leading-6 text-muted-foreground">
                أدخل السعر الظاهر في المتجر بالريال السعودي أو الدولار؛ يحوَّل تلقائيًا إلى الريال اليمني بسعر ثابت: السعودي 140 والدولار 535.
                {yer > 0 && <span className="block font-bold text-[#0F3A66]">≈ {yer.toLocaleString("ar")} ريال يمني</span>}
              </p>
            </Section>

            <Section n={3} title="عنوان التوصيل وبيانات المستلم" icon={<Truck className="size-5 text-[#0F3A66]" />}>
              <div className="space-y-3">
                <label className="block text-xs font-bold">
                  عنوان التوصيل بالتفصيل (المدينة، الحي، أقرب معلم) <span className="text-destructive">*</span>
                  <div className="relative mt-1">
                    <input value={address} onChange={(e) => edit("address", setAddress)(e.target.value)} className={`${inputCls} pl-12`} />
                    <MapPin className="pointer-events-none absolute left-2 top-1/2 size-7 -translate-y-1/2 rounded-lg bg-[#0F3A66] p-1.5 text-white" />
                  </div>
                </label>
                <label className="block text-xs font-bold">
                  اسم المستلم الكريم <span className="text-destructive">*</span>
                  <div className="relative mt-1">
                    <input value={name} onChange={(e) => edit("name", setName)(e.target.value)} className={`${inputCls} pl-9`} />
                    <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                </label>
                <label className="block text-xs font-bold">
                  رقم الهاتف / الواتساب <span className="text-destructive">*</span>
                  <div className="relative mt-1">
                    <input dir="ltr" type="tel" value={phone} onChange={(e) => edit("phone", setPhone)(e.target.value)} className={`${inputCls} pl-9 text-right`} />
                    <Phone className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                </label>
              </div>
            </Section>

            <Section n={4} title="ملاحظات إضافية (اختياري)" icon={<MessageSquare className="size-5 text-[#FF7F16]" />}>
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="اكتب أي ملاحظات خاصة بطلبك هنا (مقاسات، ألوان، تعليمات خاصة)..." className={inputCls} />
            </Section>

            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#0F3A66] to-[#2E62B5] py-3.5 font-black text-white shadow-lg disabled:opacity-60">
              <Rocket className="size-5" />
              {busy ? "جارٍ الإرسال…" : "تقديم الطلب"}
            </button>
            <Link to="/" className="flex w-full items-center justify-center gap-1 rounded-xl border bg-card py-3 text-sm font-bold text-[#0F3A66]">
              <ChevronLeft className="size-4" />
              الرجوع للصفحة الرئيسية
            </Link>
          </form>
        )}
      </Screen>
    </>
  );
}
