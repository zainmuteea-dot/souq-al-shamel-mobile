import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Bell, ChevronDown, Eye, EyeOff, LockKeyhole, Phone, Star } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { signIn, useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/account")({
  head: () => pageHead("تسجيل الدخول", "ادخل إلى حسابك في السوق الشامل برقم الجوال وكلمة المرور مباشرة."),
  component: AccountPage,
});

function MarketLogo() {
  return (
    <div className="flex flex-col items-center text-brand-cream" aria-label="السوق الشامل">
      <div className="relative">
        <Star className="absolute -top-1 -left-3 size-5 fill-brand-orange text-brand-orange" aria-hidden />
        <svg viewBox="0 0 220 150" className="h-32 w-48" role="img" aria-label="شعار السوق الشامل">
          <path d="M25 25h25l25 74h91l20-55H66" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M76 99l24-64h47l23 64M105 67h48" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M85 116h78" fill="none" stroke="var(--color-brand-orange)" strokeWidth="10" strokeLinecap="round" />
          <circle cx="88" cy="130" r="14" fill="var(--color-brand-orange)" />
          <circle cx="88" cy="130" r="6" fill="var(--color-brand-navy)" />
          <circle cx="157" cy="130" r="14" fill="var(--color-brand-orange)" />
          <circle cx="157" cy="130" r="6" fill="var(--color-brand-navy)" />
          <path d="M96 24h29" fill="none" stroke="var(--color-brand-orange)" strokeWidth="8" strokeLinecap="round" />
        </svg>
      </div>
      <p className="-mt-1 font-display text-4xl font-black tracking-tight">السوق الشامل</p>
    </div>
  );
}

function AccountPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await signIn(phone, password);
      toast.success("أهلًا بك في السوق الشامل!");
      void navigate({ to: "/" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذر تسجيل الدخول. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-brand-navy px-5 pt-[calc(env(safe-area-inset-top)+2rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-brand-ink">
      <div className="pointer-events-none absolute -top-28 -right-32 size-80 rounded-full border-[28px] border-brand-blue/50" aria-hidden />
      <div className="pointer-events-none absolute top-24 -left-40 size-80 rounded-full border-[18px] border-brand-orange/25" aria-hidden />
      <div className="pointer-events-none absolute top-44 -right-44 size-96 rounded-full border-[24px] border-brand-blue/40" aria-hidden />
      <div className="pointer-events-none absolute bottom-16 -left-32 size-72 rounded-full border-[16px] border-brand-orange/20" aria-hidden />

      <div className="relative mx-auto flex min-h-[calc(100vh-3.5rem)] w-full max-w-md flex-col justify-center">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-black text-brand-cream">حسابي</h1>
            <p className="text-sm text-brand-cream/75">إدارة حسابك وتفاصيلك</p>
          </div>
          <button
            type="button"
            aria-label="الإشعارات"
            aria-expanded={showNotifications}
            onClick={() => setShowNotifications((visible) => !visible)}
            className="flex size-12 shrink-0 items-center justify-center rounded-full border border-brand-ink/15 bg-brand-cream text-brand-orange shadow-md transition-colors hover:bg-brand-orange/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2"
          >
            <Bell className="size-5" aria-hidden />
          </button>
        </div>
        {showNotifications && (
          <p role="status" className="mb-4 rounded-xl bg-brand-cream px-4 py-3 text-center text-sm font-medium text-brand-ink shadow-md">
            {user ? "لا توجد إشعارات جديدة." : "سجّل الدخول لمتابعة إشعارات حسابك."}
          </p>
        )}
        <div className="mb-8">
          <MarketLogo />
        </div>

        <section className="relative overflow-hidden rounded-[2rem] bg-brand-cream px-5 py-7 shadow-2xl shadow-brand-navy/40">
          <div className="pointer-events-none absolute -bottom-16 -left-16 size-44 rounded-full bg-brand-orange/10" aria-hidden />
          {loading ? (
            <p className="py-20 text-center text-sm text-muted-foreground">جارٍ التحميل…</p>
          ) : user ? (
            <div className="relative text-center">
              <h1 className="font-display text-3xl font-black">أهلًا بك!</h1>
              <p className="mt-3 text-sm text-muted-foreground">أنت مسجّل الدخول برقم الجوال</p>
              <p className="mt-2 text-lg font-bold" dir="ltr">{user.phone || user.email}</p>
              <button
                type="button"
                onClick={() => void supabase().auth.signOut()}
                className="mt-7 w-full rounded-2xl border border-destructive/30 py-3.5 font-bold text-destructive"
              >
                تسجيل الخروج
              </button>
            </div>
          ) : (
            <div className="relative">
              <h1 className="text-center font-display text-3xl font-black">أهلًا بعودتك</h1>
              <p className="mt-2 text-center text-base text-brand-ink/75">سجّل دخولك برقم الجوال وكلمة المرور</p>

              <form onSubmit={submit} className="mt-7 space-y-5">
                <label className="block text-right text-sm font-bold">
                  رقم الجوال
                  <span className="mt-2 flex h-14 items-center rounded-2xl border border-brand-ink/20 bg-card px-3 shadow-sm focus-within:border-brand-orange focus-within:ring-2 focus-within:ring-brand-orange/20">
                    <Phone className="ml-2 size-5 shrink-0 text-brand-ink/45" aria-hidden />
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="77 000 0000"
                      aria-label="رقم الجوال"
                      className="min-w-0 flex-1 bg-transparent text-left text-lg font-medium outline-none placeholder:text-brand-ink/35"
                      dir="ltr"
                    />
                    <span className="mr-2 flex shrink-0 items-center gap-1 border-r border-brand-ink/15 pr-3 text-sm font-bold" dir="ltr">
                      +967
                      <ChevronDown className="size-4 text-brand-ink/45" aria-hidden />
                    </span>
                  </span>
                  <span className="mt-1.5 block text-xs font-normal text-brand-ink/55">9 أرقام يبدأ بـ 7، دون رمز تحقق</span>
                </label>

                <label className="block text-right text-sm font-bold">
                  كلمة المرور
                  <span className="mt-2 flex h-14 items-center rounded-2xl border border-brand-ink/20 bg-card px-3 shadow-sm focus-within:border-brand-orange focus-within:ring-2 focus-within:ring-brand-orange/20">
                    <LockKeyhole className="ml-2 size-5 shrink-0 text-brand-ink/45" aria-hidden />
                    <input
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      aria-label="كلمة المرور"
                      className="min-w-0 flex-1 bg-transparent text-left text-lg outline-none placeholder:text-brand-ink/35"
                      dir="ltr"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                      className="shrink-0 rounded-lg p-2 text-brand-ink/55 transition-colors hover:bg-brand-orange/10 hover:text-brand-orange"
                    >
                      {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                    </button>
                  </span>
                </label>

                <div className="text-left">
                  <a
                    href="https://alsouq-alshamel.vercel.app/forgot-password"
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-medium text-brand-ink/65 underline decoration-brand-ink/25 underline-offset-4"
                  >
                    نسيت كلمة المرور؟
                  </a>
                </div>

                <button
                  disabled={busy}
                  className="w-full rounded-2xl bg-brand-orange py-4 font-display text-xl font-black text-brand-navy shadow-lg shadow-brand-orange/25 transition-transform active:scale-[0.98] disabled:opacity-60"
                >
                  {busy ? "جارٍ الدخول…" : "تسجيل الدخول"}
                </button>
              </form>
            </div>
          )}
        </section>

        {!user && !loading && (
          <p className="mt-5 text-center text-sm text-brand-cream">
            ليس لديك حساب؟{" "}
            <a
              href="https://alsouq-alshamel.vercel.app/register"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-brand-orange underline underline-offset-4"
            >
              إنشاء حساب
            </a>
          </p>
        )}
      </div>
    </main>
  );
}
