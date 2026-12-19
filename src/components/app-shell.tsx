import { Link, useRouterState } from "@tanstack/react-router";
import { Home, ShoppingCart, Package, Store, User } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { useSignedImage } from "@/lib/images";
import { cn } from "@/lib/utils";

const tabs = [
  { to: "/", label: "الرئيسية", icon: Home },
  { to: "/stores", label: "المتجر", icon: Store },
  { to: "/cart", label: "السلة", icon: ShoppingCart },
  { to: "/account", label: "حسابي", icon: User },
] as const;

const WARM_IMAGES = [
  "/images/stores-global.webp",
  "/images/stores-local.webp",
  "/images/stores-header.webp",
  "/images/stores-offers.webp",
];
let imagesWarmed = false;

export function BottomNav() {
  // تحميل صور صفحة المتجر مسبقًا حتى تظهر فورًا عند فتحها
  useEffect(() => {
    if (imagesWarmed || typeof window === "undefined") return;
    imagesWarmed = true;
    const warm = () => WARM_IMAGES.forEach((src) => { const img = new Image(); img.decoding = "async"; img.src = src; });
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(warm); else setTimeout(warm, 800);
  }, []);

  const path = useRouterState({ select: (s) => s.location.pathname });
  const { items } = useCart();
  const count = items.reduce((n, i) => n + i.quantity, 0);
  // الرئيسية تعرض شريطها السفلي الخاص
  const search = useRouterState({ select: (s) => s.location.search as { login?: boolean } });
  if (path === "/" || (path === "/account" && search.login)) return null;
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md rounded-t-[15px] border-t-[3px] border-[#ffad67] bg-[#def0fc] pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-8px_28px_rgba(7,30,75,0.18)]"
    >
      <ul className="grid grid-cols-4">
        {tabs.map(({ to, label, icon: Icon }) => {
          const active =
            to === "/" ? path === "/" : to === "/stores" ? path.startsWith("/stores") || path.startsWith("/store/") || path.startsWith("/local") || path.startsWith("/international") : path.startsWith(to);
          return (
            <li key={to}>
              <Link
                to={to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[55px] flex-col items-center justify-center gap-0.5 rounded-xl text-[15px] font-bold leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4169E1]",
                  active ? "text-[#b75100]" : "text-[#123b54]",
                )}
              >
                <span className={cn("relative flex items-center justify-center", active && "text-[#ec790d]")}>
                  <Icon className="size-[24px]" strokeWidth={active ? 2 : 1.7} aria-hidden />
                  {to === "/cart" && count > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FF8940] px-1 text-[10px] text-[#17315A] ring-2 ring-[#F3F9FF]">
                      <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
                      <span className="sr-only">{count} قطعة في السلة</span>
                    </span>
                  )}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string | undefined; action?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 rounded-b-3xl bg-gradient-to-l from-[#0F3A66] via-[#123F8C] to-[#1E57B5] px-4 pt-[calc(env(safe-area-inset-top)+0.9rem)] pb-4 text-white shadow-md">
      <div className="mx-auto grid max-w-md grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h1 className="truncate font-display text-xl font-black">{title}</h1>
          {subtitle && <p className="truncate text-xs opacity-80">{subtitle}</p>}
        </div>
        {action ?? (
          <Link to="/account" aria-label="حسابي" className="shrink-0 rounded-full bg-white/15 p-2">
            <User className="size-5" />
          </Link>
        )}
      </div>
    </header>
  );
}

export function ProductImage({ path, alt, className, width = 400 }: { path: string | null; alt: string; className?: string; width?: 400 | 800 }) {
  const { data } = useSignedImage(path, width);
  return (
    <div className={cn("overflow-hidden bg-muted", className)}>
      {data ? (
        <img src={data} alt={alt} loading="lazy" className="size-full object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground">
          <Package className="size-8 opacity-40" aria-hidden />
        </div>
      )}
    </div>
  );
}

export function SignInPrompt({ text }: { text: string }) {
  const { loading } = useAuth();
  if (loading) return <p className="p-8 text-center text-sm text-muted-foreground">جارٍ التحميل…</p>;
  return (
    <div className="mx-auto mt-10 max-w-sm rounded-3xl border border-border bg-card p-6 text-center">
      <p className="mb-4 font-bold">{text}</p>
      <Link to="/account" search={{ login: true }} className="inline-block rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground">
        تسجيل الدخول
      </Link>
    </div>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  return <main className="mx-auto max-w-md px-4 pt-4 pb-28">{children}</main>;
}
