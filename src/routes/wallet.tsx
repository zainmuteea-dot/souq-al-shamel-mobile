import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Copy, Info, Plus, UploadCloud, User, Wallet, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { PageHeader, Screen, SignInPrompt } from "@/components/app-shell";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { date, money } from "@/lib/format";
import { pageHead } from "@/lib/meta";
import { cn } from "@/lib/utils";
import { WALLET_LOGOS, type WalletLogoKey } from "@/lib/wallet-logos";

export const Route = createFileRoute("/wallet")({
  head: () => pageHead("المحفظة", "رصيدك وسجل عملياتك وطلبات الشحن."),
  component: WalletPage,
});

type Tx = { id: string; amount: number; description: string | null; created_at: string };
type Topup = { id: string; amount: number; payment_method: string; status: string; created_at: string };

// نفس طرق الدفع وبيانات المستلم في صفحة المحفظة بالموقع.
const PAYMENT_METHODS: Array<{ name: string; logo: WalletLogoKey }> = [
  { name: "الكريمي", logo: "kuraimi" },
  { name: "ون كاش", logo: "onecash" },
  { name: "فلوسك", logo: "floosak" },
  { name: "جوالي", logo: "jawali" },
  { name: "جيب", logo: "jaib" },
  { name: "حوالة النجم", logo: "najm" },
];
const RECIPIENT_NAME = "زين العابدين مطيع حاتم الوصابي";
const RECIPIENT_NUMBER = "772399744";
const RECEIPT_BUCKET = "wallet-transfer-proofs";
const MAX_RECEIPT_BYTES = 2 * 1024 * 1024;
const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp"];

const TOPUP_STATUS: Record<string, { label: string; cls: string }> = {
  pending_review: { label: "قيد المراجعة", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  approved: { label: "معتمد", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { label: "مرفوض", cls: "bg-red-50 text-red-700 border-red-200" },
};

function logoFor(method: string) {
  const m = PAYMENT_METHODS.find((p) => p.name === method);
  return m ? WALLET_LOGOS[m.logo] : null;
}

function WalletPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const uid = user?.id ?? "";
  const [formOpen, setFormOpen] = useState(false);
  const txs = useQuery({
    queryKey: ["wallet-tx", uid],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase().from("wallet_transactions").select("id,amount,description,created_at").eq("user_id", uid).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((t) => ({ ...t, amount: Number(t.amount) })) as Tx[];
    },
  });
  const topups = useQuery({
    queryKey: ["wallet-topups", uid],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase().from("wallet_topup_requests").select("id,amount,payment_method,status,created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return (data ?? []) as Topup[];
    },
  });
  const balance = (txs.data ?? []).reduce((s, t) => s + t.amount, 0);

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) window.history.back();
    else navigate({ to: "/account" });
  };

  return (
    <>
      <PageHeader
        title="المحفظة"
        subtitle="رصيدك وطلبات الشحن"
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
        {!user ? (
          <SignInPrompt text="سجّل دخولك لمشاهدة محفظتك" />
        ) : (
          <>
            <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-primary to-primary/75 p-5 text-primary-foreground shadow-lg">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-bold opacity-90"><Wallet className="size-4" aria-hidden /> رصيدك الحالي</p>
                  <p className="mt-2 font-display text-3xl font-black">{txs.isLoading ? "…" : txs.error ? "—" : money(balance, "YER")}</p>
                </div>
                {!formOpen && (
                  <button type="button" onClick={() => setFormOpen(true)} aria-label="شحن الرصيد" className="grid size-11 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/40">
                    <Plus className="size-6" />
                  </button>
                )}
              </div>
              {txs.error && <p className="mt-2 text-xs opacity-90">تعذر التحقق من الرصيد، أعد المحاولة لاحقًا.</p>}
            </div>

            {formOpen ? (
              <TopupForm
                userId={uid}
                onClose={() => setFormOpen(false)}
                onDone={() => {
                  setFormOpen(false);
                  void qc.invalidateQueries({ queryKey: ["wallet-topups", uid] });
                }}
              />
            ) : (
              <button type="button" onClick={() => setFormOpen(true)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-l from-[#F26B0F] to-[#F58A3A] py-3.5 font-bold text-white shadow-md">
                <Plus className="size-5" /> شحن الرصيد
              </button>
            )}

            <section className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-display font-black">طلبات الشحن</h2>
                <button type="button" onClick={() => void topups.refetch()} className="text-xs font-bold text-[#F26B0F]" disabled={topups.isFetching}>
                  {topups.isFetching ? "جارٍ التحديث…" : "تحديث"}
                </button>
              </div>
              {topups.isLoading ? (
                <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
              ) : topups.error ? (
                <p className="text-sm text-destructive">تعذر تحميل طلبات الشحن.</p>
              ) : !topups.data?.length ? (
                <p className="rounded-2xl border bg-card p-4 text-center text-sm text-muted-foreground">لا توجد طلبات شحن بعد.</p>
              ) : (
                <ul className="space-y-2">
                  {topups.data.map((t) => {
                    const st = TOPUP_STATUS[t.status] ?? { label: t.status, cls: "bg-muted text-muted-foreground" };
                    const logo = logoFor(t.payment_method);
                    return (
                      <li key={t.id} className="flex items-center gap-3 rounded-2xl border bg-card p-3 text-sm shadow-sm">
                        {logo ? <img src={logo} alt="" className="size-10 shrink-0 rounded-xl border bg-white object-contain p-1" /> : <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#123F8C] text-white"><Wallet className="size-5" /></span>}
                        <div className="min-w-0 flex-1">
                          <p className="font-black">{money(Number(t.amount), "YER")}</p>
                          <p className="truncate text-xs text-muted-foreground">{t.payment_method} · {date(t.created_at)}</p>
                        </div>
                        <span className={cn("shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold", st.cls)}>{st.label}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="mt-6">
              <h2 className="mb-2 font-display font-black">سجل العمليات</h2>
              {!txs.data?.length ? (
                <p className="rounded-2xl border bg-card p-4 text-center text-sm text-muted-foreground">لا توجد عمليات بعد.</p>
              ) : (
                <ul className="divide-y rounded-2xl border bg-card">
                  {txs.data.map((t) => (
                    <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 p-3 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-bold">{t.description ?? "عملية"}</p>
                        <p className="text-xs text-muted-foreground">{date(t.created_at)}</p>
                      </div>
                      <span className={cn("self-center font-black", t.amount < 0 ? "text-destructive" : "text-primary")} dir="ltr">
                        {money(t.amount, "YER")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </Screen>
    </>
  );
}

function TopupForm({ userId, onDone, onClose }: { userId: string; onDone: () => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState(PAYMENT_METHODS[0]!.name);
  const [f, setF] = useState({ amount: "", phone: "", note: "" });
  const [proof, setProof] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!proof) { setPreview(""); return; }
    const url = URL.createObjectURL(proof);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [proof]);

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(RECIPIENT_NUMBER);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("تعذر النسخ، انسخ الرقم يدويًا.");
    }
  }

  function pickFile(file: File | null) {
    if (!file) { setProof(null); return; }
    if (!RECEIPT_TYPES.includes(file.type)) { toast.error("الإيصال يجب أن يكون صورة JPG أو PNG أو WebP."); return; }
    if (file.size > MAX_RECEIPT_BYTES) { toast.error("حجم الصورة أكبر من 2MB. اختر صورة أصغر."); return; }
    setProof(file);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const amount = Number(f.amount);
    if (!Number.isFinite(amount) || amount <= 0) { toast.error("أدخل مبلغًا صحيحًا."); return; }
    if (f.phone.trim().length < 7) { toast.error("أدخل رقم المرسل الصحيح."); return; }
    if (!proof) { toast.error("أرفق صورة إشعار التحويل."); return; }
    if (!RECEIPT_TYPES.includes(proof.type) || proof.size > MAX_RECEIPT_BYTES) { toast.error("الإيصال يجب أن يكون صورة JPG أو PNG أو WebP وحتى 2MB."); return; }
    setBusy(true);
    const ext = proof.type === "image/png" ? "png" : proof.type === "image/jpeg" ? "jpg" : "webp";
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const sb = supabase();
    const up = await sb.storage.from(RECEIPT_BUCKET).upload(path, proof, { contentType: proof.type, upsert: false });
    if (up.error) {
      setBusy(false);
      toast.error("تعذر رفع الإيصال.");
      return;
    }
    const { error } = await sb.from("wallet_topup_requests").insert({ user_id: userId, amount, currency: "YER", payment_method: method, sender_phone: f.phone.trim(), note: f.note.trim() || null, proof_path: path, status: "pending_review" });
    setBusy(false);
    if (error) {
      await sb.storage.from(RECEIPT_BUCKET).remove([path]);
      toast.error("تعذر إرسال طلب الشحن.");
      return;
    }
    toast.success("تم استلام طلب الشحن. سيُضاف الرصيد بعد اعتماده.");
    setF({ amount: "", phone: "", note: "" });
    setProof(null);
    onDone();
  }

  const inputCls = "mt-1.5 w-full rounded-xl border border-[#D6E4F5] bg-[#F8FBFE] px-3 py-3 text-sm font-bold outline-hidden focus:border-[#1E57B5] focus:bg-white";

  return (
    <form onSubmit={submit} className="mt-4 space-y-4 rounded-3xl border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display font-black">
          <span className="grid size-8 place-items-center rounded-xl bg-[#F26B0F] text-white"><Plus className="size-4" /></span>
          شحن الرصيد
        </h2>
        <button type="button" onClick={onClose} aria-label="إغلاق" className="grid size-8 place-items-center rounded-full border text-muted-foreground">
          <X className="size-4" />
        </button>
      </div>

      <div>
        <p className="mb-2 text-sm font-bold">اختر طريقة الدفع <span className="text-[#F26B0F]">*</span></p>
        <div className="grid grid-cols-3 gap-2">
          {PAYMENT_METHODS.map((m) => (
            <button
              key={m.name}
              type="button"
              onClick={() => setMethod(m.name)}
              aria-pressed={method === m.name}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-2xl border-2 bg-white p-2 text-xs font-bold transition",
                method === m.name ? "border-[#F26B0F] bg-[#FFF4EC] text-[#C2540A] shadow-sm" : "border-[#E3ECF7] text-[#0F3A66]",
              )}
            >
              <img src={WALLET_LOGOS[m.logo]} alt="" className="size-11 rounded-xl object-contain" />
              {m.name}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold leading-6 text-amber-800">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        حوّل المبلغ عبر «{method}» إلى بيانات المستلم أدناه، ثم ارفع صورة إشعار التحويل. يُراجع الطلب قبل إضافة أي مبلغ لرصيدك.
      </div>

      <div className="rounded-2xl bg-linear-to-l from-[#0F3A66] to-[#1E57B5] p-4 text-white">
        <p className="flex items-center gap-1.5 text-xs opacity-80"><Wallet className="size-4" aria-hidden /> بيانات المستلم</p>
        <p className="mt-1 font-black">{RECIPIENT_NAME}</p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="font-display text-xl font-black tracking-wider" dir="ltr">{RECIPIENT_NUMBER}</span>
          <button type="button" onClick={() => void copyNumber()} className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#123F8C]">
            {copied ? <CheckCircle2 className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
            {copied ? "تم النسخ" : "نسخ الرقم"}
          </button>
        </div>
      </div>

      <label className="block text-sm font-bold">
        مبلغ الشحن (ر.ي) <span className="text-[#F26B0F]">*</span>
        <input required type="number" min="1" step="1" inputMode="numeric" value={f.amount} placeholder="0" onChange={(e) => setF({ ...f, amount: e.target.value })} className={inputCls} />
      </label>
      <label className="block text-sm font-bold">
        رقم المرسِل <span className="text-[#F26B0F]">*</span>
        <input required type="tel" inputMode="tel" dir="ltr" minLength={7} maxLength={30} value={f.phone} placeholder="الرقم الذي أُرسل منه التحويل" onChange={(e) => setF({ ...f, phone: e.target.value })} className={cn(inputCls, "text-right")} />
      </label>
      <label className="block text-sm font-bold">
        ملاحظة (اختياري)
        <textarea rows={2} maxLength={500} value={f.note} placeholder="معلومة تساعد في مراجعة الطلب" onChange={(e) => setF({ ...f, note: e.target.value })} className={inputCls} />
      </label>

      <div>
        <p className="text-sm font-bold">صورة إشعار التحويل <span className="text-[#F26B0F]">*</span></p>
        <input ref={fileRef} id="wallet-receipt" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { pickFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
        {preview ? (
          <div className="relative mt-1.5 overflow-hidden rounded-2xl border">
            <img src={preview} alt="معاينة الإيصال" className="max-h-56 w-full bg-muted object-contain" />
            <div className="flex items-center justify-between gap-2 bg-white p-2 text-xs">
              <span className="truncate font-bold">{proof?.name}</span>
              <div className="flex shrink-0 gap-2">
                <button type="button" onClick={() => fileRef.current?.click()} className="font-bold text-[#1E57B5]">تغيير</button>
                <button type="button" onClick={() => setProof(null)} className="font-bold text-red-600">حذف</button>
              </div>
            </div>
          </div>
        ) : (
          <label htmlFor="wallet-receipt" className="mt-1.5 flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-[#B9CFEA] bg-[#F8FBFE] p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#123F8C] text-white"><UploadCloud className="size-5" /></span>
            <span>
              <span className="block text-sm font-bold text-[#0F3A66]">اختيار صورة إشعار التحويل</span>
              <span className="block text-xs text-muted-foreground">JPG / PNG / WEBP وحتى 2MB</span>
            </span>
          </label>
        )}
      </div>

      <div className="flex gap-2 pt-1">
        <button disabled={busy} className="flex-1 rounded-2xl bg-linear-to-l from-[#F26B0F] to-[#F58A3A] py-3.5 font-bold text-white shadow-md disabled:opacity-60">
          {busy ? "جارٍ الإرسال…" : "إرسال طلب الشحن للمراجعة"}
        </button>
        <button type="button" onClick={onClose} className="rounded-2xl border border-[#D6E4F5] bg-white px-4 font-bold text-[#0F3A66]">إلغاء</button>
      </div>
    </form>
  );
}
