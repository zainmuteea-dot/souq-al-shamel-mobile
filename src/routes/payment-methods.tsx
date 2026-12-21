import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Copy, Info, Plus, User, Wallet } from "lucide-react";
import { PageHeader, Screen } from "@/components/app-shell";
import { pageHead } from "@/lib/meta";
import { WALLET_LOGOS, type WalletLogoKey } from "@/lib/wallet-logos";

export const Route = createFileRoute("/payment-methods")({
  head: () => pageHead("طرق الدفع", "طرق الدفع المتاحة وبيانات التحويل في السوق الشامل."),
  component: PaymentMethodsPage,
});

// نفس طرق الدفع وبيانات المستلم المعتمدة في صفحة المحفظة.
const METHODS: Array<{ name: string; logo: WalletLogoKey }> = [
  { name: "الكريمي", logo: "kuraimi" },
  { name: "ون كاش", logo: "onecash" },
  { name: "فلوسك", logo: "floosak" },
  { name: "جوالي", logo: "jawali" },
  { name: "جيب", logo: "jaib" },
  { name: "حوالة النجم", logo: "najm" },
];
const RECIPIENT_NAME = "زين العابدين مطيع حاتم الوصابي";
const RECIPIENT_NUMBER = "772399744";

function PaymentMethodsPage() {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) window.history.back();
    else navigate({ to: "/account" });
  };

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(RECIPIENT_NUMBER);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("تعذر النسخ، انسخ الرقم يدويًا.");
    }
  }

  return (
    <>
      <PageHeader
        title="طرق الدفع"
        subtitle="المحافظ المتاحة وبيانات التحويل"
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
        <section className="rounded-3xl border bg-card p-4 shadow-sm">
          <h2 className="mb-3 font-display font-black">المحافظ المتاحة</h2>
          <div className="grid grid-cols-3 gap-2">
            {METHODS.map((m) => (
              <div key={m.name} className="flex flex-col items-center gap-1.5 rounded-2xl border-2 border-[#E3ECF7] bg-white p-2 text-xs font-bold text-[#0F3A66]">
                <img src={WALLET_LOGOS[m.logo]} alt="" className="size-12 rounded-xl object-contain" />
                {m.name}
              </div>
            ))}
          </div>
        </section>

        <section className="mt-4 rounded-2xl bg-linear-to-l from-[#0F3A66] to-[#1E57B5] p-4 text-white shadow-md">
          <p className="flex items-center gap-1.5 text-xs opacity-80"><Wallet className="size-4" aria-hidden /> بيانات المستلم الموحد</p>
          <p className="mt-1 font-black">{RECIPIENT_NAME}</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="font-display text-xl font-black tracking-wider" dir="ltr">{RECIPIENT_NUMBER}</span>
            <button type="button" onClick={() => void copyNumber()} className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#123F8C]">
              {copied ? <CheckCircle2 className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
              {copied ? "تم النسخ" : "نسخ الرقم"}
            </button>
          </div>
        </section>

        <div className="mt-4 flex gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold leading-6 text-amber-800">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          حوّل المبلغ عبر أي محفظة من المحافظ أعلاه إلى بيانات المستلم، ثم ارفع صورة إشعار التحويل من صفحة المحفظة أو صفحة دفع الطلب. يُراجع التحويل قبل اعتماده.
        </div>

        <Link to="/wallet" className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-l from-[#F26B0F] to-[#F58A3A] py-3.5 font-bold text-white shadow-md">
          <Plus className="size-5" /> شحن الرصيد
        </Link>
      </Screen>
    </>
  );
}
