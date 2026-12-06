import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader, Screen, SignInPrompt } from "@/components/app-shell";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { date, money } from "@/lib/format";
import { pageHead } from "@/lib/meta";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/wallet")({
  head: () => pageHead("المحفظة", "رصيدك وسجل عملياتك وطلبات الشحن."),
  component: WalletPage,
});

type Tx = { id: string; amount: number; description: string | null; created_at: string };
type Topup = { id: string; amount: number; payment_method: string; status: string; created_at: string };

const TOPUP_STATUS: Record<string, string> = { pending_review: "قيد المراجعة", approved: "معتمد", rejected: "مرفوض" };

function WalletPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const uid = user?.id ?? "";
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

  return (
    <>
      <PageHeader title="المحفظة" />
      <Screen>
        {!user ? (
          <SignInPrompt text="سجّل دخولك لمشاهدة محفظتك" />
        ) : (
          <>
            <div className="rounded-3xl bg-linear-to-br from-primary to-primary/75 p-5 text-primary-foreground shadow-lg">
              <p className="text-sm opacity-80">رصيدك الحالي</p>
              <p className="mt-1 font-display text-3xl font-black">{txs.isLoading ? "…" : money(balance, "YER")}</p>
            </div>
            <TopupForm userId={uid} onDone={() => void qc.invalidateQueries({ queryKey: ["wallet-topups", uid] })} />
            {!!topups.data?.length && (
              <section className="mt-6">
                <h2 className="mb-2 font-display font-black">طلبات الشحن</h2>
                <ul className="divide-y rounded-2xl border bg-card">
                  {topups.data.map((t) => (
                    <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 p-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-bold">{money(Number(t.amount), "YER")}</p>
                        <p className="truncate text-xs text-muted-foreground">{t.payment_method} · {date(t.created_at)}</p>
                      </div>
                      <span className="self-center text-xs font-bold">{TOPUP_STATUS[t.status] ?? t.status}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section className="mt-6">
              <h2 className="mb-2 font-display font-black">سجل العمليات</h2>
              {!txs.data?.length ? (
                <p className="text-sm text-muted-foreground">لا توجد عمليات بعد.</p>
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

function TopupForm({ userId, onDone }: { userId: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ amount: "", method: "", phone: "", note: "" });
  const [proof, setProof] = useState<File | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const amount = Number(f.amount);
    if (!proof || !Number.isFinite(amount) || amount <= 0) { toast.error("أدخل مبلغًا صحيحًا وأرفق صورة الإيصال."); return; }
    if (!["image/jpeg", "image/png", "image/webp"].includes(proof.type)) { toast.error("الإيصال يجب أن يكون صورة JPG أو PNG أو WebP."); return; }
    setBusy(true);
    const ext = proof.type === "image/png" ? "png" : proof.type === "image/jpeg" ? "jpg" : "webp";
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const sb = supabase();
    const up = await sb.storage.from("wallet-transfer-proofs").upload(path, proof, { contentType: proof.type, upsert: false });
    if (up.error) {
      setBusy(false);
      { toast.error("تعذر رفع الإيصال."); return; }
    }
    const { error } = await sb.from("wallet_topup_requests").insert({ user_id: userId, amount, currency: "YER", payment_method: f.method.trim(), sender_phone: f.phone.trim(), note: f.note.trim() || null, proof_path: path, status: "pending_review" });
    setBusy(false);
    if (error) {
      await sb.storage.from("wallet-transfer-proofs").remove([path]);
      { toast.error("تعذر إرسال طلب الشحن."); return; }
    }
    toast.success("تم استلام طلب الشحن. سيُضاف الرصيد بعد اعتماده.");
    setF({ amount: "", method: "", phone: "", note: "" });
    setProof(null);
    setOpen(false);
    onDone();
  }

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-4 w-full rounded-xl border-2 border-primary py-3 font-bold text-primary">
        شحن الرصيد
      </button>
    );
  return (
    <form onSubmit={submit} className="mt-4 space-y-3 rounded-2xl border bg-card p-4">
      <h2 className="font-display font-black">طلب شحن رصيد</h2>
      <Field label="المبلغ (ر.ي)" value={f.amount} onChange={(v) => setF({ ...f, amount: v })} type="number" />
      <Field label="وسيلة التحويل" value={f.method} onChange={(v) => setF({ ...f, method: v })} placeholder="مثال: الكريمي" />
      <Field label="رقم المرسل" value={f.phone} onChange={(v) => setF({ ...f, phone: v })} type="tel" />
      <Field label="ملاحظة (اختياري)" value={f.note} onChange={(v) => setF({ ...f, note: v })} required={false} />
      <label className="block text-sm font-bold">
        صورة الإيصال
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setProof(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm" />
      </label>
      <div className="flex gap-2">
        <button disabled={busy} className="flex-1 rounded-xl bg-primary py-3 font-bold text-primary-foreground disabled:opacity-60">{busy ? "جارٍ الإرسال…" : "إرسال"}</button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-xl border px-4">إلغاء</button>
      </div>
    </form>
  );
}

function Field({ label, value, onChange, type = "text", placeholder, required = true }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; required?: boolean }) {
  return (
    <label className="block text-sm font-bold">
      {label}
      <input required={required} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-xl border bg-background px-3 py-2.5 font-normal" />
    </label>
  );
}
