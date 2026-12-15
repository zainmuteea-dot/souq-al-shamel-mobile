import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  ChevronLeft,
  CircleCheck,
  Contact,
  CreditCard,
  Eye,
  EyeOff,
  Headset,
  Hourglass,
  LockKeyhole,
  LogIn,
  LogOut,
  MapPin,
  Moon,
  Phone,
  PlaneLanding,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tag,
  User,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { signIn, useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { pageHead } from "@/lib/meta";
import { isDarkTheme, setDarkTheme } from "@/lib/theme";
import { BlueRobotMascot, ShamelBotChat } from "@/components/shamel-bot";
import type { OrderFilter } from "@/lib/order-filters";

type AccountSearch = { login?: boolean };

export const Route = createFileRoute("/account")({
  head: () => pageHead("حسابي", "تابع طلباتك وأدر حسابك في السوق الشامل."),
  validateSearch: (search: Record<string, unknown>): AccountSearch =>
    [true, 1, "1", "true"].includes(search["login"] as never) ? { login: true } : {},
  component: AccountPage,
});

const SITE = "https://alsouq-alshamel.vercel.app";
const APP_VERSION = "1.0.4";

function AccountPage() {
  const { login } = Route.useSearch();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const showLogin = !!login && !user && !loading;
  if (showLogin) {
    return <LoginView onBack={() => void navigate({ to: "/account", search: {}, replace: true })} />;
  }
  return <AccountHub />;
}

const ORDER_STATES: { label: string; icon: LucideIcon; status: OrderFilter }[] = [
  { label: "غير مدفوع", icon: CreditCard, status: "unpaid" },
  { label: "قيد المراجعة", icon: Hourglass, status: "review" },
  { label: "قيد الشراء", icon: ShoppingCart, status: "buying" },
  { label: "تم الشحن", icon: PlaneLanding, status: "shipped" },
  { label: "تم التسليم", icon: CircleCheck, status: "delivered" },
];

function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mt-6 mb-2 flex items-center justify-between px-1">
      <h2 className="text-sm font-bold text-muted-foreground">{children}</h2>
      {action}
    </div>
  );
}

function RowIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

function Chevron() {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground">
      <ChevronLeft className="size-4" aria-hidden />
    </span>
  );
}

function MenuRow({ icon, label, onClick, href, extra }: { icon: LucideIcon; label: string; onClick?: () => void; href?: string; extra?: ReactNode }) {
  const body = (
    <>
      <RowIcon icon={icon} />
      <span className="min-w-0 flex-1 truncate text-right text-base font-bold">{label}</span>
      {extra}
      <Chevron />
    </>
  );
  const cls = "flex w-full items-center gap-3 px-4 py-3.5 transition-colors active:bg-accent/60";
  if (href) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cls}>
        {body}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

function AccountHub() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [chatOpen, setChatOpen] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(isDarkTheme()), []);

  const goLogin = () => void navigate({ to: "/account", search: { login: true } });
  const requireUser = (action: () => void) => () => (user ? action() : goLogin());
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const name = String(meta["full_name"] ?? meta["name"] ?? "").trim();

  return (
    <main className="mx-auto min-h-screen max-w-md bg-background px-4 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-32 text-foreground">
      <h1 className="px-1 font-display text-3xl font-black">حسابي</h1>

      <section className="mt-4 rounded-3xl border border-border bg-card p-4 shadow-sm">
        {loading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">جارٍ التحميل…</p>
        ) : user ? (
          <Link to="/profile" className="flex items-center gap-3" aria-label="الملف الشخصي">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
              <BadgeCheck className="size-6" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-black">{name || "أهلًا بك"}</p>
              <p className="truncate text-sm text-muted-foreground" dir="ltr">{user.phone ? `+${user.phone.replace(/^\+/, "")}` : user.email}</p>
            </div>
            <Chevron />
          </Link>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
                <User className="size-6" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-black">أنت تتصفح كزائر</p>
                <p className="text-sm text-muted-foreground">سجّل الدخول لمتابعة طلباتك وإدارة حسابك.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={goLogin}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3.5 font-bold text-primary-foreground shadow-md transition-transform active:scale-[0.98]"
            >
              <LogIn className="size-5" aria-hidden />
              تسجيل الدخول / إنشاء حساب
            </button>
          </>
        )}
      </section>

      <SectionTitle
        action={
          <Link to="/orders" search={{}} className="flex items-center gap-0.5 text-sm font-bold text-primary">
            عرض الكل
            <ChevronLeft className="size-4" aria-hidden />
          </Link>
        }
      >
        متابعة الطلبات
      </SectionTitle>
      <section className="grid grid-cols-5 gap-1 rounded-3xl border border-border bg-card px-2 py-4 shadow-sm">
        {ORDER_STATES.map(({ label, icon: Icon, status }) => (
          <Link key={label} to="/orders" search={{ status }} className="flex flex-col items-center gap-2 text-center">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-accent text-primary">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="text-[11px] font-bold leading-tight">{label}</span>
          </Link>
        ))}
      </section>

      <SectionTitle>إدارة الحساب</SectionTitle>
      <section className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <MenuRow icon={Contact} label="الملف الشخصي" onClick={requireUser(() => void navigate({ to: "/profile" }))} />
        <MenuRow icon={MapPin} label="العناوين" onClick={requireUser(() => void navigate({ to: "/addresses" }))} />
        <MenuRow icon={Wallet} label="الرصيد" onClick={requireUser(() => void navigate({ to: "/wallet" }))} />
        <MenuRow icon={Tag} label="كوبونات التخفيض" onClick={() => void navigate({ to: "/coupons" })} />
      </section>

      <SectionTitle>التطبيق والدعم</SectionTitle>
      <section className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <MenuRow
          icon={Headset}
          label="تواصل معنا"
          onClick={() => setChatOpen(true)}
          extra={
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent" aria-hidden>
              <BlueRobotMascot size={30} />
            </span>
          }
        />
        <MenuRow
          icon={Moon}
          label="مظهر التطبيق"
          onClick={() => {
            const next = !dark;
            setDarkTheme(next);
            setDark(next);
          }}
          extra={<span className="shrink-0 text-xs font-bold text-muted-foreground">{dark ? "داكن" : "فاتح"}</span>}
        />
        <MenuRow icon={ShieldCheck} label="سياسة الخصوصية" href={`${SITE}/privacy`} />
      </section>

      {user && (
        <button
          type="button"
          onClick={() => void supabase().auth.signOut().then(() => toast.success("تم تسجيل الخروج."))}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-destructive/30 bg-card py-3.5 font-bold text-destructive"
        >
          <LogOut className="size-5" aria-hidden />
          تسجيل الخروج
        </button>
      )}

      <p className="mt-6 text-center text-xs text-muted-foreground">الإصدار {APP_VERSION}</p>

      {chatOpen && <ShamelBotChat onClose={() => setChatOpen(false)} />}
    </main>
  );
}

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

function LoginView({ onBack }: { onBack: () => void }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await signIn(phone, password);
      toast.success("أهلًا بك في السوق الشامل!");
      void navigate({ to: "/account", search: {}, replace: true });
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

      <button
        type="button"
        onClick={onBack}
        aria-label="رجوع إلى حسابي"
        className="absolute top-[calc(env(safe-area-inset-top)+1rem)] right-4 z-10 flex size-10 items-center justify-center rounded-full bg-white/10 text-brand-cream"
      >
        <ArrowRight className="size-5" aria-hidden />
      </button>
      <div className="relative mx-auto flex min-h-[calc(100vh-3.5rem)] w-full max-w-md flex-col justify-center">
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
