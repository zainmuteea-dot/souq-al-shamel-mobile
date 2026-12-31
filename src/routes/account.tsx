import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  ChevronDown,
  ChevronLeft,
  CircleCheck,
  Contact,
  CreditCard,
  Eye,
  EyeOff,
  Headset,
  Hourglass,
  Loader2,
  LockKeyhole,
  LogIn,
  LogOut,
  Pencil,
  Receipt,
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
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { signIn, useAuth } from "@/lib/auth";
import { avatarUrlOf, uploadAvatar } from "@/lib/avatar";
import { fetchMyStore } from "@/lib/marketplace";
import { merchantStatusOf } from "@/lib/merchant-access";
import { supabase } from "@/lib/supabase";
import { pageHead } from "@/lib/meta";
import { isDarkTheme, setDarkTheme } from "@/lib/theme";
import { BlueRobotMascot, ShamelBotChat } from "@/components/shamel-bot";
import { NotificationBell } from "@/components/notification-bell";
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
      <h2 className="font-display text-lg font-black text-brand-navy">{children}</h2>
      {action}
    </div>
  );
}

function RowIcon({ icon: Icon, tone = "orange" }: { icon: LucideIcon; tone?: "orange" | "blue" | undefined }) {
  return (
    <span className={`icon-tile size-11 ${tone === "orange" ? "icon-tile-orange" : "icon-tile-blue"}`}>
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

function Chevron() {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-white text-brand-orange">
      <ChevronLeft className="size-4" aria-hidden />
    </span>
  );
}

function MenuRow({ icon, label, onClick, href, extra, tone }: { icon: LucideIcon; label: string; onClick?: () => void; href?: string; extra?: ReactNode; tone?: "orange" | "blue" }) {
  const body = (
    <>
      <RowIcon icon={icon} tone={tone} />
      <span className="min-w-0 flex-1 truncate text-right text-base font-bold text-brand-navy">{label}</span>
      {extra}
      <Chevron />
    </>
  );
  const cls = "flex w-full items-center gap-3 px-4 py-3.5 transition-colors active:bg-accent";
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
  const avatarUrl = avatarUrlOf(meta);
  const avatarInput = useRef<HTMLInputElement>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);
  useEffect(() => setAvatarBroken(false), [avatarUrl]);

  const onAvatarPicked = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;
    setAvatarBusy(true);
    try {
      await uploadAvatar(user.id, file, avatarUrl);
      toast.success("تم تحديث صورتك");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر رفع الصورة، حاول مرة أخرى.");
    } finally {
      setAvatarBusy(false);
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-md bg-background px-4 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-32 text-foreground">
      <div className="flex items-start justify-between gap-3 px-1">
        <div>
          <h1 className="font-display text-3xl font-black text-brand-navy">حسابي</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">إدارة حسابك وتفضيلاتك</p>
        </div>
        <div className="rounded-full bg-white text-brand-navy shadow-md ring-1 ring-border">
          <NotificationBell variant="light" />
        </div>
      </div>

      <section className="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-l from-[#0B2A5C] via-[#123F8C] to-[#1E57B5] p-4 text-white shadow-lg shadow-[#0F3A66]/25">
        <div className="pointer-events-none absolute -top-12 -left-10 size-40 rounded-full bg-white/10" aria-hidden />
        <div className="pointer-events-none absolute -bottom-16 left-24 size-40 rounded-full bg-brand-orange/20 blur-2xl" aria-hidden />
        {loading ? (
          <p className="relative py-6 text-center text-sm text-white/80">جارٍ التحميل…</p>
        ) : user ? (
          <div className="relative flex items-center gap-3">
            <button
              type="button"
              onClick={() => avatarInput.current?.click()}
              disabled={avatarBusy}
              className="relative flex size-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FFA048] to-[#E8620A] font-display text-2xl font-black text-white ring-4 ring-white/25 transition-transform active:scale-95 disabled:opacity-80"
              aria-label={avatarUrl ? "تغيير الصورة الشخصية" : "إضافة صورة شخصية"}
            >
              {avatarUrl && !avatarBroken ? (
                <img
                  src={avatarUrl}
                  alt=""
                  width={64}
                  height={64}
                  className="size-full rounded-full object-cover"
                  onError={() => setAvatarBroken(true)}
                />
              ) : (
                (name || "؟").charAt(0).toUpperCase()
              )}
              {avatarBusy ? (
                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45">
                  <Loader2 className="size-6 animate-spin" aria-hidden />
                </span>
              ) : null}
              <BadgeCheck className="absolute -bottom-1 -left-1 size-6 rounded-full bg-white p-0.5 text-[#123F8C]" aria-hidden />
              <span className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full bg-brand-orange text-white ring-2 ring-white">
                <Camera className="size-3.5" aria-hidden />
              </span>
            </button>
            <input
              ref={avatarInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => void onAvatarPicked(e)}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-xl font-black">{name || "أهلًا بك"}</p>
              <p className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-sm font-bold" dir="ltr">
                <Phone className="size-3.5 shrink-0" aria-hidden />
                <span className="truncate">{user.phone ? `+${user.phone.replace(/^\+/, "")}` : user.email}</span>
              </p>
            </div>
            <Link to="/profile" className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-black text-brand-navy shadow-md" aria-label="الملف الشخصي">
              <Pencil className="size-4" aria-hidden />
              تعديل
            </Link>
          </div>
        ) : (
          <>
            <div className="relative flex items-center gap-3">
              <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FFA048] to-[#E8620A] text-white ring-4 ring-white/25">
                <User className="size-7" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-black">أنت تتصفح كزائر</p>
                <p className="text-sm text-white/80">سجّل الدخول لمتابعة طلباتك وإدارة حسابك.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={goLogin}
              className="relative mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3.5 font-black text-primary-foreground shadow-md transition-transform active:scale-[0.98]"
            >
              <LogIn className="size-5" aria-hidden />
              تسجيل الدخول / إنشاء حساب
            </button>
          </>
        )}
      </section>

      <SectionTitle
        action={
          <Link to="/orders" search={{}} className="flex items-center gap-0.5 text-sm font-black text-brand-orange">
            عرض الكل
            <ChevronLeft className="size-4" aria-hidden />
          </Link>
        }
      >
        متابعة الطلبات
      </SectionTitle>
      <section className="grid grid-cols-5 gap-1 rounded-3xl border border-border bg-card px-2 py-4 shadow-sm">
        {ORDER_STATES.map(({ label, icon: Icon, status }, i) => (
          <Link key={label} to="/orders" search={{ status }} className="flex flex-col items-center gap-2 text-center">
            <span className={`icon-tile size-12 rounded-2xl ${i % 2 === 0 ? "icon-tile-orange" : "icon-tile-blue"}`}>
              <Icon className="size-6" aria-hidden />
            </span>
            <span className="text-[11px] font-bold leading-tight text-brand-navy">{label}</span>
          </Link>
        ))}
      </section>

      <SectionTitle>إدارة الحساب</SectionTitle>
      <section className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <MenuRow icon={Contact} label="الملف الشخصي" tone="orange" onClick={requireUser(() => void navigate({ to: "/profile" }))} />
        <MenuRow icon={MapPin} label="العناوين" tone="blue" onClick={requireUser(() => void navigate({ to: "/addresses" }))} />
        <MenuRow icon={Wallet} label="الرصيد" tone="orange" onClick={requireUser(() => void navigate({ to: "/wallet" }))} />
        <MenuRow icon={CreditCard} label="طرق الدفع" tone="blue" onClick={() => void navigate({ to: "/payment-methods" })} />
        <MenuRow icon={Receipt} label="الفواتير" tone="orange" onClick={requireUser(() => void navigate({ to: "/invoices" }))} />
        <MenuRow icon={Tag} label="كوبونات التخفيض" tone="blue" onClick={() => void navigate({ to: "/coupons" })} />
      </section>

      <SectionTitle>التطبيق والدعم</SectionTitle>
      <section className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <MenuRow
          icon={Headset}
          tone="blue"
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
          tone="orange"
          label="مظهر التطبيق"
          onClick={() => {
            const next = !dark;
            setDarkTheme(next);
            setDark(next);
          }}
          extra={<span className="shrink-0 text-xs font-bold text-muted-foreground">{dark ? "داكن" : "فاتح"}</span>}
        />
        <MenuRow icon={ShieldCheck} tone="blue" label="سياسة الخصوصية" onClick={() => void navigate({ to: "/privacy" })} />
      </section>

      {user && (
        <button
          type="button"
          onClick={() => void supabase().auth.signOut().then(() => toast.success("تم تسجيل الخروج."))}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#F5B5BC] bg-[#FFEEF0] py-3.5 font-display text-lg font-black text-[#D61F33] shadow-sm"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-white text-[#D61F33]">
            <LogOut className="size-4.5" aria-hidden />
          </span>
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
      <img
        src="/images/al-shamel-logo-mark-clear.png"
        alt="شعار السوق الشامل"
        className="h-36 w-auto object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.35)]"
      />
      <p className="mt-3 font-display text-[42px] font-black leading-none tracking-tight">السوق الشامل</p>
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
  const [accountType, setAccountType] = useState<"customer" | "merchant">("customer");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await signIn(phone, password);
      if (accountType === "merchant") {
        // نتحقق من وجود متجر مرتبط قبل الترحيب بالتاجر؛ لوحة التاجر تعرض الشاشة المناسبة لغير المؤهلين.
        let status: "active" | "suspended" | "not_merchant" | "unknown" = "unknown";
        try {
          status = merchantStatusOf(await fetchMyStore());
        } catch {
          status = "unknown";
        }
        if (status === "active") toast.success("أهلًا بك في لوحة التاجر!");
        else if (status === "suspended") toast.warning("متجرك موقوف حاليًا. تواصل مع الإدارة لإعادة تفعيله.");
        else if (status === "not_merchant") toast.info("تم تسجيل الدخول، لكن هذا الحساب غير مسجل كتاجر.");
        void navigate({ to: "/merchant", replace: true });
      } else {
        toast.success("أهلًا بك في السوق الشامل!");
        void navigate({ to: "/account", search: {}, replace: true });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذر تسجيل الدخول. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-b from-[#123A82] via-brand-navy to-[#0B1E4A] px-5 pt-[calc(env(safe-area-inset-top)+2rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-brand-ink">
      <div className="pointer-events-none absolute -top-28 -right-32 size-80 rounded-full border-[28px] border-brand-blue/50" aria-hidden />
      <div className="pointer-events-none absolute top-24 -left-40 size-80 rounded-full border-[18px] border-brand-orange/25" aria-hidden />
      <div className="pointer-events-none absolute top-44 -right-44 size-96 rounded-full border-[24px] border-brand-blue/40" aria-hidden />
      <div className="pointer-events-none absolute bottom-16 -left-32 size-72 rounded-full border-[16px] border-brand-orange/20" aria-hidden />
      <div className="pointer-events-none absolute top-[38%] -right-20 size-56 rounded-full bg-brand-orange/25 blur-3xl" aria-hidden />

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
              <h1 className="text-right font-display text-[34px] font-black leading-tight">أهلًا بعودتك</h1>
              <p className="mt-2 text-right text-lg text-brand-ink/80">سجّل دخولك برقم الجوال وكلمة المرور</p>

              <form onSubmit={submit} className="mt-7 space-y-5">
                <label className="block text-right text-base font-bold">
                  رقم الجوال
                  <span className="mt-2 flex h-14 items-center rounded-full border border-brand-ink/20 bg-[#F1F6FD] px-3 shadow-sm focus-within:border-brand-orange focus-within:ring-2 focus-within:ring-brand-orange/20">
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
                  <span className="mt-1.5 block text-xs font-normal text-brand-ink/55">9 أرقام يبدأ بـ 7، دون رمز تحقق</span>
                </label>

                <label className="block text-right text-base font-bold">
                  كلمة المرور
                  <span className="mt-2 flex h-14 items-center rounded-full border border-brand-ink/20 bg-[#F1F6FD] px-3 shadow-sm focus-within:border-brand-orange focus-within:ring-2 focus-within:ring-brand-orange/20">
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

                <div className="-mt-2 flex items-center justify-between gap-3">
                  <Link to="/register" className="text-sm font-black text-brand-orange">
                    إنشاء حساب
                  </Link>
                  <a
                    href="https://alsouq-alshamel.vercel.app/forgot-password"
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-bold text-brand-ink/60"
                  >
                    نسيت كلمة المرور؟
                  </a>
                </div>

                <button
                  disabled={busy}
                  className="w-full rounded-full bg-gradient-to-b from-[#FF9A3D] to-[#F57C12] py-4 font-display text-2xl font-black text-brand-navy shadow-lg shadow-brand-orange/25 transition-transform active:scale-[0.98] disabled:opacity-60"
                >
                  {busy ? "جارٍ الدخول…" : "تسجيل الدخول"}
                </button>

                <fieldset className="pt-1">
                  <legend className="sr-only">نوع الحساب</legend>
                  <div className="flex items-center justify-center gap-10">
                    {([
                      ["customer", "عميل"],
                      ["merchant", "تاجر"],
                    ] as const).map(([value, label]) => (
                      <label key={value} className="flex cursor-pointer items-center gap-2 text-lg font-bold">
                        <input
                          type="radio"
                          name="account-type"
                          value={value}
                          checked={accountType === value}
                          onChange={() => setAccountType(value)}
                          className="peer sr-only"
                        />
                        <span
                          aria-hidden
                          className="flex size-6 items-center justify-center rounded-full border-2 border-brand-ink/35 bg-white peer-checked:border-brand-orange peer-focus-visible:ring-2 peer-focus-visible:ring-brand-orange/40"
                        >
                          <span className={`size-3 rounded-full ${accountType === value ? "bg-brand-orange" : "bg-transparent"}`} />
                        </span>
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </form>
            </div>
          )}
        </section>

        {!user && !loading && (
          <p className="mt-5 text-center text-base text-brand-cream">
            ليس لديك حساب؟{" "}
            <Link to="/register" className="font-bold text-brand-orange underline underline-offset-4">
              إنشاء حساب
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
