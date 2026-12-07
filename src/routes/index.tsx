import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Bell, Bot, Link2, Package, ShoppingBag, ShoppingCart, Store, Truck } from "lucide-react";

const ORDER_URL = "https://alsouq-alshamel.vercel.app/new-order";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "السوق الشامل — تسوّق عالميًا واستلم محليًا" },
      { name: "description", content: "اختر متجرك العالمي واترك الباقي علينا. نوصل طلبك لين باب بيتك." },
      { property: "og:title", content: "السوق الشامل" },
      { property: "og:description", content: "تسوّق عالميًا واستلم محليًا." },
    ],
  }),
  component: Home,
});

const slides = [
  { title: "تسوّق عالميًا", accent: "واستلم محليًا", sub: "اختر متجرك واترك الباقي علينا" },
  { title: "أرسل الرابط", accent: "ونشحنه لك", sub: "من أي موقع عالمي لين باب بيتك" },
  { title: "تابع طلبك", accent: "خطوة بخطوة", sub: "تحديثات الشحن أول بأول" },
];

const globalStores = [
  { name: "SHEIN", desc: "أرسل رابط سلة SHEIN", logo: "S", logoClass: "bg-black text-white", card: "from-[#FFF4EA] to-white" },
  { name: "AliExpress", desc: "اطلب منتجاتك بسهولة", logo: "A", logoClass: "bg-[#E62E2E] text-white", card: "from-[#E8F3FC] to-white" },
];

function Home() {
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSlide((s) => (s + 1) % slides.length), 4500);
    return () => clearInterval(t);
  }, []);
  const s = slides[slide] ?? slides[0]!;

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-navy via-brand-navy to-brand-blue pb-28 text-white">
      <header className="mx-auto flex max-w-md items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+1rem)]">
        <div className="flex items-center gap-2">
          <ShoppingCart className="size-8 text-brand-orange" aria-hidden />
          <span className="font-display text-xl font-black">السوق الشامل</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/orders" aria-label="المساعد"><Bot className="size-6" /></Link>
          <Link to="/orders" aria-label="الإشعارات"><Bell className="size-6" /></Link>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4">
        <section className="relative mt-5 overflow-hidden rounded-3xl bg-gradient-to-l from-[#0B2E66] to-brand-blue p-5 shadow-xl">
          <div className="pointer-events-none absolute -bottom-6 -left-6 size-28 rounded-full border-[10px] border-brand-orange/40" aria-hidden />
          <div className="relative grid grid-cols-[1fr_auto] items-center gap-3">
            <div>
              <h1 className="font-display text-3xl leading-tight font-black">{s.title}</h1>
              <p className="font-display text-3xl leading-tight font-black text-white/90">{s.accent}</p>
              <p className="mt-2 text-xs text-white/75">{s.sub}</p>
            </div>
            <div className="relative size-28" aria-hidden>
              <Package className="absolute inset-0 m-auto size-20 text-[#7FA8F5]" />
              <ShoppingBag className="absolute bottom-0 left-0 size-10 fill-brand-orange/80 text-brand-orange" />
              <span className="absolute top-1 right-0 rounded-md bg-white px-1.5 text-[9px] font-black text-black">SHEIN</span>
            </div>
          </div>
          <div className="mt-4 flex justify-center gap-1.5">
            {slides.map((_, i) => (
              <button key={i} type="button" aria-label={`شريحة ${i + 1}`} onClick={() => setSlide(i)}
                className={`h-2 rounded-full transition-all ${i === slide ? "w-6 bg-brand-orange" : "w-2 bg-white/60"}`} />
            ))}
          </div>
        </section>

        <nav className="mt-5 grid grid-cols-3 rounded-2xl border border-white/20 bg-white/5 py-3 text-sm font-bold">
          <Link to="/stores" className="flex items-center justify-center gap-1.5"><Store className="size-4 text-brand-orange" />اختر المتجر</Link>
          <a href={ORDER_URL} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 border-x border-white/15"><Link2 className="size-4 text-brand-orange" />أرسل الرابط</a>
          <Link to="/orders" className="flex items-center justify-center gap-1.5"><Truck className="size-4 text-brand-orange" />تابع الطلب</Link>
        </nav>

        <h2 className="mt-6 mb-3 font-display text-xl font-black">المتاجر العالمية</h2>
        <div className="space-y-4">
          {globalStores.map((st) => (
            <article key={st.name} className={`rounded-3xl bg-gradient-to-l ${st.card} p-4 text-brand-ink shadow-lg`}>
              <div className="mb-2 h-1 w-14 rounded-full bg-gradient-to-l from-brand-orange to-brand-blue" />
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-black">{st.name}</h3>
                  <p className="text-sm text-brand-ink/70">{st.desc}</p>
                </div>
                <div className={`flex size-14 items-center justify-center rounded-2xl text-3xl font-black ${st.logoClass}`}>{st.logo}</div>
              </div>
              <a href={ORDER_URL} target="_blank" rel="noreferrer"
                className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-brand-orange py-3.5 text-lg font-black text-white shadow-md active:scale-[0.98]">
                اطلب الآن <ArrowLeft className="size-5" />
              </a>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
