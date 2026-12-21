import { Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  Bell,
  ChevronLeft,
  CircleCheck,
  ContactRound,
  Headset,
  Hourglass,
  MapPin,
  Moon,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Truck,
  UserRound,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { signIn, useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { ORDER_STATUS_LABEL } from "@/lib/format";

type IconTone = "orange" | "blue";
type OrderStatus = "delivered" | "ready" | "preparing" | "confirmed" | "pending";

const orderStatuses: { label: string; status: OrderStatus; icon: LucideIcon; tone: IconTone }[] = [
  { label: ORDER_STATUS_LABEL.delivered, status: "delivered", icon: CircleCheck, tone: "orange" },
  { label: ORDER_STATUS_LABEL.ready, status: "ready", icon: Truck, tone: "blue" },
  { label: ORDER_STATUS_LABEL.preparing, status: "preparing", icon: ShoppingCart, tone: "orange" },
  { label: ORDER_STATUS_LABEL.confirmed, status: "confirmed", icon: BadgeCheck, tone: "blue" },
  { label: ORDER_STATUS_LABEL.pending, status: "pending", icon: Hourglass, tone: "orange" },
];

const managementItems: {
  label: string;
  icon: LucideIcon;
  tone: IconTone;
  destination: "profile" | "wallet" | "soon";
}[] = [
  { label: "الملف الشخصي", icon: ContactRound, tone: "orange", destination: "profile" },
  { label: "العناوين", icon: MapPin, tone: "blue", destination: "soon" },
  { label: "الرصيد", icon: WalletCards, tone: "orange", destination: "wallet" },
  { label: "كوبونات التخفيض", icon: Tag, tone: "blue", destination: "soon" },
];

const supportItems: {
  label: string;
  icon: LucideIcon;
  tone: IconTone;
  detail?: string;
  action: "contact" | "theme" | "privacy";
}[] = [
  {
    label: "تواصل معنا",
    icon: Headset,
    tone: "blue",
    detail: "الدعم والمساعدة",
    action: "contact",
  },
  { label: "مظهر التطبيق", icon: Moon, tone: "orange", detail: "فاتح", action: "theme" },
  { label: "سياسة الخصوصية", icon: ShieldCheck, tone: "blue", action: "privacy" },
];

function accountName(user: User) {
  const metadata = user.user_metadata;
  const name = metadata.display_name ?? metadata.full_name ?? metadata.name;
  return typeof name === "string" && name.trim() ? name.trim() : "مرحبًا بك";
}

function GlowIcon({
  icon: Icon,
  tone,
  compact = false,
}: {
  icon: LucideIcon;
  tone: IconTone;
  compact?: boolean;
}) {
  return (
    <span
      className={`account-icon-glow account-icon-glow-${tone} flex shrink-0 items-center justify-center rounded-2xl ${compact ? "size-12 rounded-xl" : "size-14"} ${tone === "orange" ? "bg-brand-orange text-brand-navy" : "bg-brand-blue text-white"}`}
      aria-hidden="true"
    >
      <Icon className={compact ? "size-5" : "size-6"} strokeWidth={2} />
    </span>
  );
}

function AccountRow({
  label,
  icon,
  tone,
  detail,
  onClick,
  to,
}: {
  label: string;
  icon: LucideIcon;
  tone: IconTone;
  detail?: string;
  onClick?: () => void;
  to?: "/wallet";
}) {
  const content = (
    <>
      <span
        className="flex size-9 items-center justify-center rounded-full border border-brand-blue/20 text-brand-orange"
        aria-hidden="true"
      >
        <ChevronLeft className="size-4" />
      </span>
      <span className="flex min-w-0 flex-1 items-center justify-end gap-3">
        {detail && <span className="truncate text-xs text-muted-foreground">{detail}</span>}
        <span className="font-bold text-brand-ink">{label}</span>
        <GlowIcon icon={icon} tone={tone} compact />
      </span>
    </>
  );

  const rowClassName =
    "flex min-h-[72px] w-full items-center justify-between gap-3 border-b border-brand-blue/15 px-4 text-right last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-orange";

  if (to) {
    return (
      <Link to={to} className={rowClassName}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={rowClassName}>
      {content}
    </button>
  );
}

function SignInForm({ onComplete }: { onComplete: () => void }) {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      await signIn(phone, password);
      toast.success("أهلًا بك في السوق الشامل!");
      onComplete();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذر تسجيل الدخول. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="mt-4 flex flex-col gap-3 rounded-2xl bg-brand-cream p-4 text-brand-ink"
    >
      <label className="flex flex-col gap-2 text-sm font-bold">
        رقم الجوال
        <input
          required
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="77 000 0000"
          dir="ltr"
          className="h-12 rounded-xl border border-brand-ink/15 bg-white px-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
        />
      </label>
      <label className="flex flex-col gap-2 text-sm font-bold">
        كلمة المرور
        <span className="flex h-12 items-center rounded-xl border border-brand-ink/15 bg-white px-3 focus-within:ring-2 focus-within:ring-brand-orange">
          <input
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            dir="ltr"
            className="min-w-0 flex-1 bg-transparent text-left outline-none"
          />
          <button
            type="button"
            aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((shown) => !shown)}
            className="rounded-lg px-2 py-1 text-xs text-brand-blue"
          >
            {showPassword ? "إخفاء" : "إظهار"}
          </button>
        </span>
      </label>
      <button
        disabled={busy}
        className="min-h-12 rounded-xl bg-brand-orange px-4 font-black text-brand-navy disabled:opacity-60"
      >
        {busy ? "جارٍ الدخول…" : "تسجيل الدخول"}
      </button>
      <a
        href="https://alsouq-alshamel.vercel.app/register"
        target="_blank"
        rel="noreferrer"
        className="text-center text-sm font-bold text-brand-blue underline underline-offset-4"
      >
        إنشاء حساب
      </a>
    </form>
  );
}

export function AccountDashboard() {
  const { user, loading } = useAuth();
  const [showSignIn, setShowSignIn] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  function showComingSoon() {
    toast.info("هذا القسم قيد التجهيز.");
  }

  async function signOut() {
    const { error } = await supabase().auth.signOut();
    if (error) toast.error("تعذر تسجيل الخروج. حاول مرة أخرى.");
    else toast.success("تم تسجيل الخروج.");
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-brand-blue/5 px-4 pb-28 pt-[calc(env(safe-area-inset-top)+1.5rem)] text-brand-ink"
    >
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <header className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-black text-brand-navy">حسابي</h1>
            <p className="text-sm text-brand-blue">إدارة حسابك وتفاصيلك</p>
          </div>
          <button
            type="button"
            aria-label="الإشعارات"
            aria-expanded={showNotifications}
            onClick={() => setShowNotifications((shown) => !shown)}
            className="account-icon-glow account-icon-glow-orange flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-brand-orange shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
          >
            <Bell className="size-5" aria-hidden="true" />
          </button>
        </header>

        {showNotifications && (
          <p
            role="status"
            className="-mt-4 rounded-xl border border-brand-blue/15 bg-white px-4 py-3 text-sm text-brand-ink"
          >
            ستظهر إشعارات الحساب هنا عند توفرها.
          </p>
        )}

        <section
          id="profile"
          className="flex flex-col gap-4 rounded-[2rem] bg-linear-to-bl from-brand-blue to-brand-navy p-5 text-white shadow-xl shadow-brand-navy/20"
        >
          <div className="flex items-center gap-4">
            <span className="flex size-20 shrink-0 items-center justify-center rounded-full border-4 border-white/25 bg-brand-orange text-white shadow-lg">
              <UserRound className="size-9" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              {loading ? (
                <p className="font-bold">جارٍ تحميل الحساب…</p>
              ) : user ? (
                <>
                  <h2 className="truncate text-xl font-black">{accountName(user)}</h2>
                  <p className="mt-1 truncate text-sm text-white/80" dir="ltr">
                    {user.phone || user.email || "حساب السوق الشامل"}
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-xl font-black">أنت تتصفح كزائر</h2>
                  <p className="mt-1 text-sm leading-relaxed text-white/80">
                    سجّل الدخول لمتابعة طلباتك وإدارة حسابك.
                  </p>
                </>
              )}
            </div>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => void signOut()}
              className="self-start rounded-full bg-white px-5 py-2.5 font-bold text-brand-navy transition-colors hover:bg-brand-cream"
            >
              تسجيل الخروج
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowSignIn((shown) => !shown)}
              className="flex min-h-14 items-center justify-center gap-3 rounded-full bg-brand-orange px-5 py-3 text-center font-display text-lg font-black text-brand-navy shadow-lg shadow-brand-orange/25"
            >
              <span>{showSignIn ? "إخفاء تسجيل الدخول" : "تسجيل الدخول / إنشاء حساب"}</span>
              <UserRound className="size-5" aria-hidden="true" />
            </button>
          )}
          {showSignIn && !user && <SignInForm onComplete={() => setShowSignIn(false)} />}
        </section>

        <section aria-labelledby="orders-heading">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="orders-heading" className="font-display text-xl font-black text-brand-navy">
              متابعة الطلبات
            </h2>
            <Link
              to="/orders"
              className="flex items-center gap-1 text-sm font-bold text-brand-orange"
            >
              عرض الكل <ChevronLeft className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="rounded-[1.75rem] border border-brand-blue/15 bg-white p-3 shadow-md shadow-brand-blue/5">
            <ul className="grid grid-cols-5 gap-2">
              {orderStatuses.map(({ label, status, icon, tone }) => (
                <li key={status}>
                  <Link
                    to="/orders"
                    aria-label={`طلبات: ${label}`}
                    className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl px-1 py-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
                  >
                    <GlowIcon icon={icon} tone={tone} compact />
                    <span className="text-[10px] font-bold leading-tight text-brand-navy">
                      {label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <AccountSection
          title="إدارة الحساب"
          items={managementItems}
          onUnavailable={showComingSoon}
        />

        <AccountSection
          title="التطبيق والدعم"
          items={supportItems}
          onUnavailable={showComingSoon}
        />
      </div>
    </main>
  );
}

function AccountSection({
  title,
  items,
  onUnavailable,
}: {
  title: string;
  items: typeof managementItems | typeof supportItems;
  onUnavailable: () => void;
}) {
  return (
    <section aria-label={title}>
      <h2 className="mb-3 font-display text-xl font-black text-brand-navy">{title}</h2>
      <div className="overflow-hidden rounded-[1.75rem] border border-brand-blue/15 bg-white shadow-md shadow-brand-blue/5">
        {items.map((item) => {
          const action = "action" in item ? item.action : undefined;
          if (action === "theme") {
            return (
              <AccountRow
                key={item.label}
                label={item.label}
                icon={item.icon}
                tone={item.tone}
                detail={item.detail}
                onClick={onUnavailable}
              />
            );
          }
          if (action === "privacy") {
            return (
              <AccountRow
                key={item.label}
                label={item.label}
                icon={item.icon}
                tone={item.tone}
                onClick={onUnavailable}
              />
            );
          }
          if (action === "contact") {
            return (
              <AccountRow
                key={item.label}
                label={item.label}
                icon={item.icon}
                tone={item.tone}
                detail={item.detail}
                onClick={onUnavailable}
              />
            );
          }
          if ("destination" in item && item.destination === "wallet") {
            return (
              <AccountRow
                key={item.label}
                label={item.label}
                icon={item.icon}
                tone={item.tone}
                to="/wallet"
              />
            );
          }
          if ("destination" in item && item.destination === "profile") {
            return (
              <AccountRow
                key={item.label}
                label={item.label}
                icon={item.icon}
                tone={item.tone}
                onClick={() =>
                  document.getElementById("profile")?.scrollIntoView({ behavior: "smooth" })
                }
              />
            );
          }
          return (
            <AccountRow
              key={item.label}
              label={item.label}
              icon={item.icon}
              tone={item.tone}
              onClick={onUnavailable}
            />
          );
        })}
      </div>
    </section>
  );
}
