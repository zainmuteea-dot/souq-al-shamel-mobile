import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, Eye, EyeOff, LockKeyhole, Phone, User } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { normalizeYemenPhone, useAuth } from "@/lib/auth";
import { useGoBack } from "@/lib/use-go-back";
import { pageHead } from "@/lib/meta";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/register")({
  head: () => pageHead("إنشاء حساب", "أنشئ حسابك في السوق الشامل برقم الجوال وكلمة المرور."),
  component: RegisterPage,
});

/** رسائل عربية لأخطاء التسجيل الشائعة (نفس منطق صفحة التسجيل في الموقع). */
export function signUpErrorMessage(error: { message?: string; code?: string | number } | null | undefined): string {
  const message = String(error?.message ?? "").toLowerCase();
  const code = String(error?.code ?? "").toLowerCase();
  if (message.includes("failed to fetch") || message.includes("network")) {
    return "تعذر الاتصال بالإنترنت. تحقق من الاتصال وحاول مرة أخرى.";
  }
  if (message.includes("already registered") || message.includes("already exists") || message.includes("user already") || code === "user_already_exists") {
    return "هذا الرقم مسجل مسبقًا. سجّل الدخول أو استعد كلمة المرور.";
  }
  if (code === "signup_disabled" || code === "phone_provider_disabled" || message.includes("disabled")) {
    return "إنشاء الحسابات متوقف مؤقتًا. تواصل مع الدعم.";
  }
  if (code === "weak_password" || message.includes("password")) {
    return "كلمة المرور ضعيفة. استخدم 6 خانات على الأقل.";
  }
  if (code === "over_request_rate_limit" || message.includes("rate limit")) {
    return "محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.";
  }
  return "تعذر إنشاء الحساب. حاول مرة أخرى.";
}

const fieldCls =
  "mt-2 flex h-14 items-center rounded-full border border-brand-ink/20 bg-[#F1F6FD] px-3 shadow-sm focus-within:border-brand-orange focus-within:ring-2 focus-within:ring-brand-orange/20";

function RegisterPage() {
  const navigate = useNavigate();
  const goBack = useGoBack("/account");
  const { user, loading } = useAuth();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const name = fullName.trim();
    if (name.length < 3) return void toast.error("أدخل الاسم الكامل (3 أحرف على الأقل).");
    let normalized: string;
    try {
      normalized = normalizeYemenPhone(phone);
    } catch (err) {
      return void toast.error(err instanceof Error ? err.message : "تحقق من رقم الجوال.");
    }
    if (password.length < 6) return void toast.error("كلمة المرور يجب ألا تقل عن 6 خانات.");
    if (password !== confirm) return void toast.error("كلمتا المرور غير متطابقتين.");
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return void toast.error("لا يوجد اتصال بالإنترنت. تحقق من الاتصال وحاول مرة أخرى.");
    }

    setBusy(true);
    try {
      const { data, error } = await supabase().auth.signUp({
        phone: normalized,
        password,
        options: { data: { full_name: name, phone: normalized, role: "client" } },
      });
      if (error) throw error;
      if (!data.user) throw new Error("signup_incomplete");
      if (!data.session) {
        toast.success("تم إنشاء الحساب. سجّل دخولك برقمك وكلمة المرور.");
        void navigate({ to: "/account", search: { login: true }, replace: true });
        return;
      }
      toast.success("تم إنشاء حسابك، أهلًا بك في السوق الشامل!");
      void navigate({ to: "/account", search: {}, replace: true });
    } catch (err) {
      toast.error(signUpErrorMessage(err as { message?: string; code?: string }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-b from-[#123A82] via-brand-navy to-[#0B1E4A] px-5 pt-[calc(env(safe-area-inset-top)+2rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-brand-ink">
      <div className="pointer-events-none absolute -top-28 -right-32 size-80 rounded-full border-[28px] border-brand-blue/50" aria-hidden />
      <div className="pointer-events-none absolute top-24 -left-40 size-80 rounded-full border-[18px] border-brand-orange/25" aria-hidden />
      <div className="pointer-events-none absolute bottom-16 -left-32 size-72 rounded-full border-[16px] border-brand-orange/20" aria-hidden />

      <button
        type="button"
        onClick={goBack}
        aria-label="رجوع"
        className="absolute top-[calc(env(safe-area-inset-top)+1rem)] right-4 z-10 flex size-10 items-center justify-center rounded-full bg-white/10 text-brand-cream"
      >
        <ArrowRight className="size-5" aria-hidden />
      </button>

      <div className="relative mx-auto flex min-h-[calc(100vh-3.5rem)] w-full max-w-md flex-col justify-center">
        <div className="mb-6 flex flex-col items-center text-brand-cream" aria-label="السوق الشامل">
          <img
            src="/images/al-shamel-logo-mark-clear.png"
            alt="شعار السوق الشامل"
            className="h-28 w-auto object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.35)]"
          />
          <p className="mt-2 font-display text-[36px] font-black leading-none tracking-tight">السوق الشامل</p>
        </div>

        <section className="relative overflow-hidden rounded-[2rem] bg-brand-cream px-5 py-7 shadow-2xl shadow-brand-navy/40">
          {!loading && user ? (
            <div className="text-center">
              <h1 className="font-display text-3xl font-black">أنت مسجّل الدخول</h1>
              <p className="mt-3 text-sm text-muted-foreground">لا حاجة لإنشاء حساب جديد.</p>
              <Link to="/account" search={{}} className="mt-6 block w-full rounded-full bg-gradient-to-b from-[#FF9A3D] to-[#F57C12] py-3.5 font-display text-xl font-black text-brand-navy">
                الذهاب إلى حسابي
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-right font-display text-[32px] font-black leading-tight">إنشاء حساب</h1>
              <p className="mt-2 text-right text-lg text-brand-ink/80">سجّل برقم الجوال وكلمة المرور، دون رمز تحقق</p>

              <form onSubmit={submit} className="mt-6 space-y-4">
                <label className="block text-right text-base font-bold">
                  الاسم الكامل
                  <span className={fieldCls}>
                    <User className="ml-2 size-5 shrink-0 text-brand-ink/45" aria-hidden />
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      autoComplete="name"
                      placeholder="الاسم الكامل"
                      aria-label="الاسم الكامل"
                      className="min-w-0 flex-1 bg-transparent text-right text-lg font-medium outline-none placeholder:text-brand-ink/40"
                    />
                  </span>
                </label>

                <label className="block text-right text-base font-bold">
                  رقم الجوال
                  <span className={fieldCls}>
                    <Phone className="ml-2 size-5 shrink-0 text-brand-ink/45" aria-hidden />
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="رقم الجوال"
                      aria-label="رقم الجوال"
                      className="min-w-0 flex-1 bg-transparent text-right text-lg font-medium outline-none placeholder:text-brand-ink/40"
                      dir="ltr"
                    />
                    <span className="mr-2 flex shrink-0 items-center gap-1 border-r border-brand-ink/15 pr-3 text-base font-bold" dir="ltr">
                      +967
                      <ChevronDown className="size-4 text-brand-ink/45" aria-hidden />
                    </span>
                  </span>
                  <span className="mt-1.5 block text-xs font-normal text-brand-ink/55">9 أرقام يبدأ بـ 7</span>
                </label>

                <label className="block text-right text-base font-bold">
                  كلمة المرور
                  <span className={fieldCls}>
                    <LockKeyhole className="ml-2 size-5 shrink-0 text-brand-ink/45" aria-hidden />
                    <input
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="6 خانات على الأقل"
                      aria-label="كلمة المرور"
                      className="min-w-0 flex-1 bg-transparent text-left text-lg outline-none placeholder:text-brand-ink/35"
                      dir="ltr"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                      className="shrink-0 rounded-lg p-2 text-brand-ink/55 transition-colors hover:bg-brand-orange/10 hover:text-brand-orange"
                    >
                      {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                    </button>
                  </span>
                </label>

                <label className="block text-right text-base font-bold">
                  تأكيد كلمة المرور
                  <span className={fieldCls}>
                    <LockKeyhole className="ml-2 size-5 shrink-0 text-brand-ink/45" aria-hidden />
                    <input
                      required
                      minLength={6}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="أعد كتابة كلمة المرور"
                      aria-label="تأكيد كلمة المرور"
                      className="min-w-0 flex-1 bg-transparent text-left text-lg outline-none placeholder:text-brand-ink/35"
                      dir="ltr"
                    />
                  </span>
                </label>

                <button
                  disabled={busy}
                  className="w-full rounded-full bg-gradient-to-b from-[#FF9A3D] to-[#F57C12] py-4 font-display text-2xl font-black text-brand-navy shadow-lg shadow-brand-orange/25 transition-transform active:scale-[0.98] disabled:opacity-60"
                >
                  {busy ? "جارٍ إنشاء الحساب…" : "إنشاء حساب"}
                </button>
              </form>
            </>
          )}
        </section>

        {!user && (
          <p className="mt-5 text-center text-base text-brand-cream">
            لديك حساب؟{" "}
            <Link to="/account" search={{ login: true }} className="font-bold text-brand-orange underline underline-offset-4">
              تسجيل الدخول
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
