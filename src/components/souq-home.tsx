import { HomeTicker } from "@/components/home-ticker";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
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
import { ShamelBotButton } from "@/components/shamel-bot";
import { NotificationBell } from "@/components/notification-bell";
import { useQuery } from "@tanstack/react-query";
import { fetchIntlProducts, INTL_CURRENCY_LABEL, INTL_STORE_LABEL, type IntlProduct } from "@/lib/intl-products";
type StoreName = "shein" | "aliexpress" | "noon" | "temu" | "ebay" | "amazon";
type SouqHomeProps = {
  logoSrc?: string;
  heroSrc?: string;
  sheinSrc?: string;
  aliexpressSrc?: string;
  onOrder: (store: StoreName) => void;
};
const steps = [
  { label: "اطلب الآن", icon: ShoppingBag, to: "/international" },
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
        min-h-[100svh] text-[#f7f5f0]
        bg-[linear-gradient(180deg,#0b5689_0%,#0b345f_45%,#12183f_100%)]
      "
    >
      <div className="mx-auto max-w-md">
        {/* رأس الصفحة */}
        <header
          className="
            flex min-h-[64px] items-center justify-between gap-3 px-3.5 pb-2.5
            pt-[calc(env(safe-area-inset-top,0px)+10px)] sm:px-5
          "
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {logoSrc ? (
              <img
                src={logoSrc}
                alt="شعار السوق الشامل"
                width={44}
                height={44}
                className="h-[42px] w-[48px] shrink-0 object-contain [mask-image:radial-gradient(ellipse,black_62%,transparent_92%)]"
              />
            ) : (
              <ShoppingBasket className="size-10 text-[#FF8940]" aria-hidden="true" />
            )}
            <h1 className="whitespace-nowrap font-display text-[18px] leading-tight min-[360px]:text-[21px] min-[400px]:text-[23px] sm:text-[24px] font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]">السوق الشامل</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2 min-[380px]:gap-3">
            <ShamelBotButton />
            <NotificationBell />
          </div>
        </header>
        <HomeTicker />
        <main
          className="
            px-4 pt-[18px]
            pb-[calc(4.25rem+env(safe-area-inset-bottom,0px))]
          "
        >
          {/* البانر الرئيسي المتقلب */}
          <HeroCarousel reduceMotion={Boolean(reduceMotion)} />
          {/* خطوات الطلب */}
          <section
            aria-label="خطوات الطلب"
            className="
              mx-1 mt-4 grid grid-cols-3 rounded-[10px] border border-white/20
              bg-[#d6eeff]/15
            "
          >
            {steps.map(({ label, icon: Icon, to }) => (
              <Link key={label} to={to} className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-[9px] px-0.5 text-center text-[clamp(11px,3.45vw,15px)] font-medium hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70">
                <Icon className="size-[17px] shrink-0 text-[#ff8b25]" strokeWidth={1.65} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            ))}
          </section>
          <div className="mx-1 mb-2 mt-[17px] flex items-center justify-between">
            <h2 className="text-[21px] font-bold">
              المتاجر العالمية
            </h2>
            <Link
              to="/stores"
              className="
                flex items-center gap-1 rounded-lg
                px-1 py-1 text-[11px] text-blue-100/80
                hover:text-white
              "
            >
              عرض الكل
              <ChevronLeft className="size-3" aria-hidden="true" />
            </Link>
          </div>
          <div className="mx-1 space-y-[27px]">
            <StoreCard
              name="SHEIN"
              description="أرسل رابط سلة SHEIN"
              imageSrc={sheinSrc ?? "/images/home-shein.webp"}
              tone="warm"
              delay={0}
              reduceMotion={Boolean(reduceMotion)}
              onOrder={() => onOrder("shein")}
            />
            <StoreCard
              name="AliExpress"
              description="اطلب منتجاتك بسهولة"
              imageSrc={aliexpressSrc ?? "/images/home-aliexpress.webp"}
              tone="cool"
              delay={0.07}
              reduceMotion={Boolean(reduceMotion)}
              onOrder={() => onOrder("aliexpress")}
            />
            <StoreCard
              name="Amazon"
              description="تسوق من أمازون العالمي"
              imageSrc="/images/home-amazon.webp"
              tone="warm"
              delay={0.14}
              reduceMotion={Boolean(reduceMotion)}
              onOrder={() => onOrder("amazon")}
            />
            <StoreCard
              name="Noon"
              description="منتجات نون بأسعار مميزة"
              imageSrc="/images/home-noon.webp"
              tone="cool"
              delay={0.21}
              reduceMotion={Boolean(reduceMotion)}
              onOrder={() => onOrder("noon")}
            />
            <StoreCard
              name="TEMU"
              description="عروض TEMU توصلك لين بابك"
              imageSrc="/images/home-temu.webp"
              tone="warm"
              delay={0.28}
              reduceMotion={Boolean(reduceMotion)}
              onOrder={() => onOrder("temu")}
            />
            <StoreCard
              name="eBay"
              description="اطلب من eBay بسهولة"
              imageSrc="/images/home-ebay.webp"
              tone="cool"
              delay={0.35}
              reduceMotion={Boolean(reduceMotion)}
              onOrder={() => onOrder("ebay")}
            />
          </div>
          <IntlProductsSection />
        </main>
      </div>
      {/* التنقل السفلي */}
      <nav
        aria-label="التنقل الرئيسي"
        className="
          fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md
          rounded-t-[15px] border-t-[3px] border-[#ffad67]
          bg-[#def0fc]
          pb-[env(safe-area-inset-bottom,0px)]
          shadow-[0_-8px_28px_rgba(7,30,75,0.18)]
        "
      >
        <ul className="grid grid-cols-4">
          {navItems.map(({ to, label, icon: Icon }) => {
            const active = to === "/";
            return (
              <li key={to}>
                <Link
                  to={to}
                  aria-current={active ? "page" : undefined}
                  className={`
                    flex min-h-[55px] flex-col
                    items-center justify-center gap-0.5
                    rounded-xl text-[15px] font-bold leading-none
                    focus-visible:outline-none
                    focus-visible:ring-2 focus-visible:ring-[#4169E1]
                    ${active ? "text-[#b75100]" : "text-[#123b54]"}
                  `}
                >
                  <motion.span
                    whileTap={
                      reduceMotion ? {} : { scale: 0.9 }
                    }
                    className={`relative flex items-center justify-center ${active ? "text-[#ec790d]" : ""}`}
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
        glass-card relative isolate overflow-hidden rounded-[28px] border border-white/60 px-5 pt-[17px] pb-5
        text-[#143957] backdrop-blur-xl backdrop-saturate-150
        ${
          tone === "warm"
            ? "bg-[radial-gradient(circle_at_12%_84%,rgba(251,226,198,0.75)_0_74px,transparent_75px),radial-gradient(circle_at_88%_24%,rgba(249,226,200,0.7)_0_67px,transparent_68px),linear-gradient(115deg,rgba(255,250,244,0.86),rgba(253,240,226,0.78))]"
            : "bg-[radial-gradient(circle_at_12%_82%,rgba(190,223,248,0.75)_0_72px,transparent_73px),radial-gradient(circle_at_88%_22%,rgba(196,226,250,0.7)_0_67px,transparent_68px),linear-gradient(115deg,rgba(236,248,255,0.86),rgba(220,239,255,0.78))]"
        }
      `}
      style={{ ["--glass-delay" as string]: `${delay * 10}s` }}
    >
      <span aria-hidden="true" className="glass-shine pointer-events-none absolute inset-0 -z-0" />
      <span aria-hidden="true" className="absolute top-[18px] left-[18px] h-1.5 w-[55px] rounded-full bg-gradient-to-r from-[#ff830c] to-[#2459a4]" />
      <div className="flex min-h-[63px] items-center gap-0.5">
        <div className="-ms-3 flex h-[63px] w-[84px] shrink-0 items-center justify-center">
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={`رسم متجر ${name}`}
              loading="lazy"
              decoding="async"
              className="size-full object-contain [mask-image:linear-gradient(to_right,transparent,black_7%,black_95%,transparent),linear-gradient(to_bottom,transparent,black_9%,black_91%,transparent)] [mask-composite:intersect]"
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
              text-right text-[23px] leading-tight font-bold tracking-tight
            "
          >
            {name}
          </h3>
          <p className="mt-1.5 text-[14px] leading-5 font-medium">
            {description}
          </p>
        </div>
      </div>
      <motion.button
        type="button"
        onClick={onOrder}
        whileTap={reduceMotion ? {} : { scale: 0.98 }}
        className="
          relative mt-2 flex min-h-[49px] w-full
          items-center justify-center gap-2
          rounded-[17px] bg-[#ff8208]
          px-5 py-2 text-[17px] font-bold text-[#102f53]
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
        src="/images/home-reference-hero.webp"
        alt="صندوق شحن وأكياس متاجر عالمية"
        className="size-full object-fill [mask-image:linear-gradient(to_right,black_83%,transparent)]"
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
          relative isolate h-[154px] overflow-hidden rounded-[21px]
          bg-[linear-gradient(110deg,#b06a30_0%,#17355a_32%,#112858_68%,#085687_100%)]
          shadow-[0_0_30px_8px_rgba(235,129,45,0.4),0_15px_34px_rgba(3,23,46,0.36)]
        "
      >
        <div aria-hidden="true" className="pointer-events-none absolute -top-[110px] -right-[75px] size-[185px] rounded-full border-[13px] border-[#1676a6]/25" />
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
              className="relative flex size-full items-center px-[clamp(12px,5.25vw,22px)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70"
            >
              <div className="relative z-10 min-w-0 max-w-[55%]">
                <h2 className="font-display text-[clamp(17px,6.35vw,26px)] font-black leading-[1.38]">
                  {slide.title}
                  <br />
                  <span className="font-bold text-[#e7c2ad]">{slide.accent}</span>
                </h2>
                <p className="mt-2 text-[clamp(10px,3.1vw,13px)] font-medium text-[#c6c5ca]">{slide.subtitle}</p>
              </div>
              <div className="pointer-events-none absolute inset-y-0 left-0 w-[51%] select-none">{slide.art}</div>
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex h-5 items-center justify-center gap-1">
        {slides.map((item, dot) => (
          <button
            key={item.title}
            type="button"
            onClick={() => setIndex(dot)}
            aria-label={`الشريحة ${dot + 1}`}
            aria-current={dot === index ? "true" : undefined}
            className="grid h-5 min-w-[9px] place-items-center rounded-full px-px focus-visible:outline-2 focus-visible:outline-white"
          >
            <span aria-hidden="true" className={`h-[7px] rounded-full ${dot === index ? "w-[22px] bg-[#ff8213]" : dot === 1 ? "w-[7px] bg-[#e29043]" : "w-[7px] bg-[#f0f7ff]"}`} />
          </button>
        ))}
      </div>
    </section>
  );
}

function IntlProductsSection() {
  const { data } = useQuery({ queryKey: ["intl-products"], queryFn: fetchIntlProducts, staleTime: 60_000 });
  if (!data?.length) return null;
  return (
    <section aria-label="منتجات دولية مختارة" className="mx-1 mt-7">
      <h2 className="mb-3 text-[21px] font-bold">منتجات مختارة</h2>
      <ul className="grid grid-cols-2 gap-3">
        {data.map((p) => (
          <IntlProductCard key={p.id} product={p} />
        ))}
      </ul>
    </section>
  );
}

function priceText(value: number, currency: string) {
  return `${value.toLocaleString("ar")} ${INTL_CURRENCY_LABEL[currency] ?? currency}`;
}

function IntlProductCard({ product: p }: { product: IntlProduct }) {
  const discount = p.old_price && p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0;
  return (
    <li className="flex flex-col overflow-hidden rounded-[18px] bg-white text-[#14243D] shadow-[0_8px_22px_rgba(3,20,50,0.25)]">
      <div className="relative aspect-square w-full shrink-0 bg-slate-100">
        <img src={p.image_url} alt={p.name} loading="lazy" className="absolute inset-0 size-full object-cover" />
        {discount > 0 && (
          <span className="absolute right-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-black text-white">-{discount}%</span>
        )}
        <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white" dir="ltr">
          {INTL_STORE_LABEL[p.store] ?? p.store}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-2.5">
        <p className="line-clamp-2 min-h-[2.5em] text-[13px] font-bold leading-tight">{p.name}</p>
        <p className="mb-2 mt-1 text-[14px] font-black text-[#0b5689]">
          {priceText(p.price, p.currency)}
          {discount > 0 && p.old_price && (
            <span className="mr-1.5 text-[11px] font-medium text-slate-400 line-through">{priceText(p.old_price, p.currency)}</span>
          )}
        </p>
        <Link
          to="/new-order"
          search={{ store: p.store, url: p.product_url, price: p.price, currency: p.currency }}
          className="mt-auto flex min-h-[36px] items-center justify-center gap-1 rounded-xl bg-[#ff8a00] text-[13px] font-black text-white active:scale-[0.98]"
        >
          اطلب الآن
          <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </li>
  );
}
