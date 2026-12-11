import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ChevronLeft,
  Home,
  Link2,
  Package,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  Store,
  Truck,
  User,
} from "lucide-react";
import { useCart } from "@/lib/cart";
type StoreName = "shein" | "aliexpress";
type SouqHomeProps = {
  logoSrc?: string;
  heroSrc?: string;
  sheinSrc?: string;
  aliexpressSrc?: string;
  onOrder: (store: StoreName) => void;
};
const steps = [
  { label: "اختر المتجر", icon: Store, to: "/international" },
  { label: "أرسل الرابط", icon: Link2, to: "/new-order" },
  { label: "تابع الطلب", icon: Truck, to: "/track" },
] as const;
const navItems = [
  { to: "/", label: "الرئيسية", icon: Home },
  { to: "/stores", label: "المتجر", icon: Store },
  { to: "/cart", label: "السلة", icon: ShoppingCart },
  { to: "/account", label: "حسابي", icon: User },
] as const;
export default function SouqHome({
  logoSrc,
  heroSrc,
  sheinSrc,
  aliexpressSrc,
  onOrder,
}: SouqHomeProps) {
  const reduceMotion = useReducedMotion();
  const { items } = useCart();
  const count = items.reduce(
    (total, item) => total + item.quantity,
    0,
  );
  return (
    <div
      dir="rtl"
      className="
        min-h-[100svh]
        bg-gradient-to-br
        from-[#4169E1] via-[#2054B5] to-[#123B82]
        text-white
      "
    >
      <div className="mx-auto max-w-md">
        {/* رأس الصفحة */}
        <header
          className="
            flex items-center gap-3 px-5 pb-4
            pt-[calc(env(safe-area-inset-top,0px)+1rem)]
          "
        >
          <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1">
            {logoSrc ? (
              <img
                src={logoSrc}
                alt="شعار السوق الشامل"
                width={48}
                height={48}
                className="size-full object-contain"
              />
            ) : (
              <ShoppingBasket
                className="size-10 text-[#FF8940]"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[22px] font-black">
              السوق الشامل
            </h1>
            <p className="mt-1 text-[11px] text-blue-100">
              تسوّق عالميًا • استلم محليًا
            </p>
          </div>
          <Link
            to="/account"
            aria-label="حسابي"
            className="
              flex size-11 shrink-0 items-center justify-center
              rounded-2xl border border-white/20 bg-white/10
              transition-colors hover:bg-white/20
              focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-white
            "
          >
            <User className="size-5" aria-hidden="true" />
          </Link>
        </header>
        <main
          className="
            px-4 pt-2
            pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))]
          "
        >
          {/* البانر الرئيسي */}
          <section
            className="
              relative isolate overflow-hidden rounded-[30px]
              border border-white/20
              bg-gradient-to-bl from-[#204FAA] to-[#102F70]
              p-5 shadow-[0_14px_35px_rgba(5,29,78,0.24)]
              sm:p-6
            "
          >
            <div
              aria-hidden="true"
              className="
                pointer-events-none absolute -left-14 -top-16
                size-56 rounded-full border-[24px] border-white/5
              "
            />
            <div className="relative grid grid-cols-[1.2fr_1fr] items-center gap-2">
              <div className="min-w-0">
                <p className="mb-3 text-[11px] font-bold text-[#FFB681]">
                  عالم من الخيارات
                </p>
                <h2 className="text-[27px] font-black leading-[1.5] sm:text-[31px]">
                  تسوّق عالميًا
                  <br />
                  <span className="text-[#FFB681]">
                    واستلم محليًا
                  </span>
                </h2>
                <p className="mt-3 text-xs leading-7 text-blue-100">
                  اختر متجرك واترك الباقي علينا
                </p>
              </div>
              <div className="flex min-w-0 items-center justify-center">
                {heroSrc ? (
                  <img
                    src={heroSrc}
                    alt="أكياس تسوّق وطرد"
                    className="
                      aspect-square w-full object-contain
                      drop-shadow-[0_12px_12px_rgba(0,0,0,0.2)]
                    "
                    decoding="async"
                  />
                ) : (
                  <div className="relative flex h-36 w-full items-center justify-center">
                    <ShoppingBag
                      className="
                        absolute left-2 top-2 size-24
                        -rotate-12 text-[#FF8940]
                      "
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <Package
                      className="
                        absolute bottom-0 right-0 size-20
                        rotate-6 text-[#B8CEFF]
                      "
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </div>
                )}
              </div>
            </div>
          </section>
          {/* خطوات الطلب */}
          <section
            aria-label="خطوات الطلب"
            className="
              mt-4 flex items-center
              rounded-2xl border border-white/15
              bg-white/10 px-2 py-4
            "
          >
            {steps.map(({ label, icon: Icon, to }, index) => (
              <div
                key={label}
                className="flex min-w-0 flex-1 items-center"
              >
                <Link to={to} className="flex flex-1 flex-col items-center gap-2 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:scale-95">
                  <Icon
                    className="size-[21px] text-[#FFB681]"
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-bold">
                    {label}
                  </span>
                </Link>
                {index < steps.length - 1 && (
                  <ChevronLeft
                    className="size-4 shrink-0 text-white/40"
                    aria-hidden="true"
                  />
                )}
              </div>
            ))}
          </section>
          <div className="mb-4 mt-7 flex items-center justify-between">
            <h2 className="text-[23px] font-black">
              المتاجر العالمية
            </h2>
            <Link
              to="/stores"
              className="
                flex items-center gap-1 rounded-lg
                px-2 py-1 text-xs text-blue-100
                hover:text-white
              "
            >
              عرض الكل
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="space-y-4">
            <StoreCard
              name="SHEIN"
              description="أرسل رابط سلة SHEIN"
              imageSrc={sheinSrc}
              tone="warm"
              delay={0}
              reduceMotion={Boolean(reduceMotion)}
              onOrder={() => onOrder("shein")}
            />
            <StoreCard
              name="AliExpress"
              description="اطلب منتجاتك بسهولة"
              imageSrc={aliexpressSrc}
              tone="cool"
              delay={0.07}
              reduceMotion={Boolean(reduceMotion)}
              onOrder={() => onOrder("aliexpress")}
            />
          </div>
        </main>
      </div>
      {/* التنقل السفلي */}
      <nav
        aria-label="التنقل الرئيسي"
        className="
          fixed inset-x-0 bottom-0 z-40
          rounded-t-[26px] border-t border-white/80
          bg-[#F3F9FF]
          pb-[env(safe-area-inset-bottom,0px)]
          shadow-[0_-8px_28px_rgba(7,30,75,0.18)]
        "
      >
        <ul className="mx-auto grid max-w-md grid-cols-4 px-2 py-2">
          {navItems.map(({ to, label, icon: Icon }) => {
            const active = to === "/";
            return (
              <li key={to}>
                <Link
                  to={to}
                  aria-current={active ? "page" : undefined}
                  className={`
                    flex min-h-[64px] flex-col
                    items-center justify-center gap-1.5
                    rounded-2xl text-[11px] font-bold
                    focus-visible:outline-none
                    focus-visible:ring-2 focus-visible:ring-[#4169E1]
                    ${active ? "text-[#E97419]" : "text-[#55708F]"}
                  `}
                >
                  <motion.span
                    whileTap={
                      reduceMotion ? {} : { scale: 0.9 }
                    }
                    className={`
                      relative flex h-8 w-11
                      items-center justify-center rounded-xl
                      ${active ? "bg-[#FF8940]/15" : ""}
                    `}
                  >
                    <Icon
                      className="size-[24px]"
                      strokeWidth={active ? 2 : 1.7}
                      aria-hidden="true"
                    />
                    {to === "/cart" && count > 0 && (
                      <span
                        className="
                          absolute -right-1 -top-1
                          flex h-[18px] min-w-[18px]
                          items-center justify-center
                          rounded-full bg-[#FF8940] px-1
                          text-[10px] text-[#17315A]
                          ring-2 ring-[#F3F9FF]
                        "
                      >
                        <span aria-hidden="true">
                          {count > 99 ? "99+" : count}
                        </span>
                        <span className="sr-only">
                          {count} قطعة في السلة
                        </span>
                      </span>
                    )}
                  </motion.span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
type StoreCardProps = {
  name: string;
  description: string;
  imageSrc?: string | undefined;
  tone: "warm" | "cool";
  delay: number;
  reduceMotion: boolean;
  onOrder: () => void;
};
function StoreCard({
  name,
  description,
  imageSrc,
  tone,
  delay,
  reduceMotion,
  onOrder,
}: StoreCardProps) {
  return (
    <motion.article
      initial={
        reduceMotion ? false : { opacity: 0, y: 14 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduceMotion ? 0 : 0.3,
        delay: reduceMotion ? 0 : delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`
        overflow-hidden rounded-[28px]
        border border-white/80 p-5
        shadow-[0_10px_24px_rgba(7,28,67,0.16)]
        ${
          tone === "warm"
            ? "bg-gradient-to-br from-[#FFF9F2] to-[#FFF0DF]"
            : "bg-gradient-to-br from-[#F8FCFF] to-[#E5F1FF]"
        }
      `}
    >
      <div className="flex min-h-[96px] items-center gap-4">
        <div className="flex size-[84px] shrink-0 items-center justify-center">
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={`رسم متجر ${name}`}
              loading="lazy"
              decoding="async"
              className="size-full object-contain"
            />
          ) : tone === "warm" ? (
            <ShoppingBag
              className="size-16 text-[#D79D69]"
              strokeWidth={1.4}
              aria-hidden="true"
            />
          ) : (
            <Package
              className="size-16 text-[#4169E1]"
              strokeWidth={1.4}
              aria-hidden="true"
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3
            dir="ltr"
            className="
              text-right text-[28px] font-black
              tracking-tight text-[#14243D]
            "
          >
            {name}
          </h3>
          <p className="mt-2 text-[13px] leading-6 text-[#66748B]">
            {description}
          </p>
        </div>
      </div>
      <motion.button
        type="button"
        onClick={onOrder}
        whileTap={reduceMotion ? {} : { scale: 0.98 }}
        className="
          mt-4 flex min-h-[50px] w-full
          items-center justify-center gap-3
          rounded-2xl
          bg-gradient-to-l from-[#FF7F16] to-[#FF9B50]
          px-5 py-3 text-base font-black text-[#17315A]
          shadow-[0_5px_12px_rgba(255,137,64,0.2)]
          transition-[filter] hover:brightness-105
          focus-visible:outline-none
          focus-visible:ring-2 focus-visible:ring-[#4169E1]
          focus-visible:ring-offset-2
        "
      >
        اطلب الآن
        <ArrowLeft className="size-5" aria-hidden="true" />
      </motion.button>
    </motion.article>
  );
}
