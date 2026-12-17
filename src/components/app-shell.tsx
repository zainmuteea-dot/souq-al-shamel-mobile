import { Link, useRouterState } from "@tanstack/react-router";
import { Home, ShoppingCart, Package, Store, User } from "lucide-react";
import type { ReactNode } from "react";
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

export function BottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { items } = useCart();
  const count = items.reduce((n, i) => n + i.quantity, 0);
  // الرئيسية تعرض شريطها السفلي الخاص
  const search = useRouterState({ select: (s) => s.location.search as { login?: boolean } });
  if (path === "/" || (path === "/account" && search.login)) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 rounded-t-3xl border-t border-border bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(15,58,102,0.12)]">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {tabs.map(({ to, label, icon: Icon }) => {
          const active =
            to === "/" ? path === "/" : to === "/stores" ? path.startsWith("/stores") || path.startsWith("/store/") || path.startsWith("/local") || path.startsWith("/international") : path.startsWith(to);
          return (
            <li key={to}>
              <Link
                to={to}
                className={cn(
                  "relative flex flex-col items-center gap-0.5 py-1.5 text-xs font-bold",
                  active ? "text-brand-orange" : "text-brand-ink",
                )}
              >
                <span className={cn("flex size-10 items-center justify-center rounded-full transition-colors", active && "bg-brand-orange/15")}>
                  <Icon className="size-6" strokeWidth={active ? 2.4 : 2} aria-hidden />
                </span>
                {label}
                {to === "/cart" && count > 0 && (
                  <span className="absolute top-0.5 left-1/2 ml-2 min-w-5 rounded-full bg-brand-orange px-1 text-center text-[10px] font-black text-white ring-2 ring-white">
                    {count}
                  </span>
                )}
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
