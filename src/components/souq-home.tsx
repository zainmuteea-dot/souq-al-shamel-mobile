import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Bell,
  Bot,
  CreditCard,
  MapPin,
  Plane,
  ShieldCheck,
  Wallet,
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
            flex items-center justify-between gap-3 px-5 pb-3
            pt-[calc(env(safe-area-inset-top,0px)+1rem)]
          "
        >
          <div className="flex min-w-0 items-center gap-2">
            {logoSrc ? (
              <img
                src={logoSrc}
                alt="شعار السوق الشامل"
                width={44}
                height={44}
                className="size-11 shrink-0 rounded-xl bg-white object-contain p-0.5"
              />
            ) : (
              <ShoppingBasket className="size-10 text-[#FF8940]" aria-hidden="true" />
            )}
            <h1 className="truncate text-[24px] font-black">
              السوق <span className="text-[#9CC3FF]">الشامل</span>
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Link
              to="/account"
              aria-label="المساعد وحسابي"
              className="relative flex size-11 items-center justify-center rounded-full transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Bot className="size-7" strokeWidth={1.7} aria-hidden="true" />
              <span className="absolute right-1.5 top-1.5 flex size-3.5 items-center justify-center rounded-full bg-white text-[10px] font-black leading-none text-[#123B82]" aria-hidden="true">+</span>
            </Link>
            <Link
              to="/orders"
              aria-label="التنبيهات والطلبات"
              className="flex size-11 items-center justify-center rounded-full transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Bell className="size-6" strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </div>
        </header>
        <main
          className="
            px-4 pt-2
            pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))]
          "
        >
          {/* البانر الرئيسي المتقلب */}
          <HeroCarousel reduceMotion={Boolean(reduceMotion)} />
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

type Slide = {
  title: string;
  accent: string;
  subtitle: string;
  to: "/international" | "/track" | "/wallet";
  art: ReactNode;
};
const slides: Slide[] = [
  {
    title: "تسوّق عالميًا",
    accent: "واستلم محليًا",
    subtitle: "اختر متجرك واترك الباقي علينا",
    to: "/international",
    art: (
      <img
        src="/images/home-hero-box.png"
        alt="صندوق شحن وأكياس متاجر عالمية"
        className="size-full object-contain [mask-image:radial-gradient(circle,black_58%,transparent_74%)]"
        decoding="async"
      />
    ),
  },
  {
    title: "تتبّع شحنتك",
    accent: "لحظة بلحظة",
    subtitle: "من المتجر لين باب بيتك",
    to: "/track",
    art: (
      <div className="relative size-full">
        <div className="absolute inset-[14%] rounded-full bg-[#4169E1]/25 blur-xl" />
        <Plane className="absolute right-[6%] top-[8%] size-[46%] -rotate-12 text-white" strokeWidth={1.4} aria-hidden="true" />
        <Truck className="absolute bottom-[10%] left-[4%] size-[52%] text-[#FF8940]" strokeWidth={1.4} aria-hidden="true" />
        <MapPin className="absolute bottom-[38%] right-[12%] size-[26%] text-[#9CC3FF]" strokeWidth={1.6} aria-hidden="true" />
      </div>
    ),
  },
  {
    title: "ادفع بسهولة",
    accent: "وبأمان تام",
    subtitle: "محافظ وطرق دفع محلية معتمدة",
    to: "/wallet",
    art: (
      <div className="relative size-full">
        <div className="absolute inset-[14%] rounded-full bg-[#FF8940]/20 blur-xl" />
        <Wallet className="absolute left-[6%] top-[14%] size-[56%] text-[#FF8940]" strokeWidth={1.4} aria-hidden="true" />
        <CreditCard className="absolute bottom-[8%] right-[6%] size-[44%] rotate-6 text-[#9CC3FF]" strokeWidth={1.4} aria-hidden="true" />
        <ShieldCheck className="absolute right-[12%] top-[6%] size-[30%] text-[#4ADE80]" strokeWidth={1.6} aria-hidden="true" />
      </div>
    ),
  },
];

function HeroCarousel({ reduceMotion }: { reduceMotion: boolean }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused]);

  const go = (step: number) =>
    setIndex((current) => (current + step + slides.length) % slides.length);
  const slide = slides[index] ?? slides[0]!;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="عروض السوق الشامل"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      <div
        className="
          relative isolate h-[178px] overflow-hidden rounded-[26px]
          border border-white/10
          bg-[linear-gradient(110deg,#25386B_0%,#172135_55%,#22293D_100%)]
          shadow-[0_14px_35px_rgba(5,20,50,0.35)]
        "
      >
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 size-48 rounded-full bg-[#FF8940]/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-24 size-64 rounded-full border border-[#FF8940]/25" />
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={index}
            initial={reduceMotion ? false : { opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 40 }}
            transition={{ duration: reduceMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
            drag={reduceMotion ? false : "x"}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={(_, info) => {
              if (info.offset.x > 50) go(1);
              else if (info.offset.x < -50) go(-1);
            }}
            className="absolute inset-0"
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} من ${slides.length}`}
          >
            <Link
              to={slide.to}
              draggable={false}
              className="grid size-full grid-cols-[1.15fr_1fr] items-center gap-1 px-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70"
            >
              <div className="min-w-0">
                <h2 className="text-[28px] font-black leading-[1.35]">
                  {slide.title}
                  <br />
                  <span className="font-bold text-[#E6EDF8]">{slide.accent}</span>
                </h2>
                <p className="mt-2 text-xs text-blue-100/80">{slide.subtitle}</p>
              </div>
              <div className="pointer-events-none h-[150px] min-w-0 select-none">{slide.art}</div>
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-3 flex items-center justify-center gap-1.5">
        {slides.map((item, dot) => (
          <button
            key={item.title}
            type="button"
            onClick={() => setIndex(dot)}
            aria-label={`الشريحة ${dot + 1}`}
            aria-current={dot === index ? "true" : undefined}
            className={`h-2 rounded-full transition-all duration-300 ${
              dot === index ? "w-6 bg-[#FF8940]" : "w-2 bg-white/40"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
