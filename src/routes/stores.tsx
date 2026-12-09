import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Globe2, MapPin, Package, Percent, ShoppingBag, Store, Tag } from "lucide-react";
import type { ReactNode } from "react";

const ORDER_URL = "https://alsouq-alshamel.vercel.app/new-order";
const OFFERS_URL = "https://alsouq-alshamel.vercel.app/deals";

export const Route = createFileRoute("/stores")({
  head: () => ({
    meta: [
      { title: "المتجر — السوق الشامل" },
      { name: "description", content: "كل تجارتك في مكان واحد: التجارة الدولية والتجارة المحلية." },
      { property: "og:title", content: "المتجر — السوق الشامل" },
      { property: "og:description", content: "اختر وجهتك وابدأ التسوق." },
    ],
  }),
  component: StoresHub,
});

function StoresHub() {
  return (
    <div dir="rtl" className="min-h-[100svh] bg-gradient-to-b from-[#1F4FA8] via-[#183F8C] to-[#102C66] text-white">
      <div className="mx-auto max-w-md px-4 pt-[calc(env(safe-area-inset-top,0px)+1.25rem)] pb-[calc(7rem+env(safe-area-inset-bottom,0px))]">
        <header className="mb-6 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="text-[24px] font-black leading-tight">كل تجارتك في مكان واحد</h1>
            <p className="mt-2 text-sm text-blue-100">اختر وجهتك وابدأ التسوّق</p>
          </div>
          <div className="relative size-16 shrink-0" aria-hidden="true">
            <ShoppingBag className="absolute right-0 top-0 size-12 text-[#FF8940]" strokeWidth={1.6} />
            <Package className="absolute bottom-0 left-0 size-9 text-[#FFC48F]" strokeWidth={1.6} />
          </div>
        </header>

        <div className="grid grid-cols-2 gap-3">
          <HubCard
            title="التجارة الدولية"
            subtitle="شي إن وغيرها"
            tone="warm"
            href={ORDER_URL}
            art={
              <div className="relative mx-auto size-28" aria-hidden="true">
                <Globe2 className="size-28 text-[#2E63C8]" strokeWidth={1.2} />
                <MapPin className="absolute -top-1 right-6 size-8 fill-[#FF8940] text-[#E06B12]" strokeWidth={1.6} />
                <ShoppingBag className="absolute -bottom-1 -left-1 size-9 text-[#FF8940]" strokeWidth={1.6} />
                <Package className="absolute -right-1 bottom-2 size-8 text-[#D79D69]" strokeWidth={1.6} />
              </div>
            }
          />
          <HubCard
            title="التجارة المحلية"
            subtitle="متاجر محلية"
            tone="cool"
            to="/local"
            art={
              <div className="relative mx-auto size-28" aria-hidden="true">
                <Store className="size-28 text-[#2E63C8]" strokeWidth={1.2} />
                <Package className="absolute -bottom-1 -right-1 size-9 text-[#FF8940]" strokeWidth={1.6} />
                <Package className="absolute -bottom-1 left-0 size-7 text-[#D79D69]" strokeWidth={1.6} />
              </div>
            }
          />
        </div>

        <h2 className="mb-3 mt-8 text-[20px] font-black">العروض والتخفيضات</h2>
        <a
          href={OFFERS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-4 overflow-hidden rounded-[26px] border border-white/15 bg-gradient-to-l from-[#1E4A9C] to-[#2B5DBA] p-4 shadow-[0_10px_24px_rgba(5,20,60,0.3)]"
        >
          <div className="min-w-0 flex-1">
            <p className="text-lg font-black">اكتشف عروض المتاجر</p>
            <span className="mt-3 inline-block rounded-full bg-[#F6DCC4] px-5 py-2 text-sm font-black text-[#5A3418]">استكشف العروض</span>
          </div>
          <div className="relative size-24 shrink-0" aria-hidden="true">
            <Package className="size-20 text-[#FFB681]" strokeWidth={1.3} />
            <Tag className="absolute bottom-1 left-0 size-8 text-[#FF8940]" strokeWidth={1.6} />
            <Percent className="absolute right-0 top-0 size-7 rounded-full bg-[#FF8940] p-1 text-white" strokeWidth={2.4} />
          </div>
        </a>
      </div>
    </div>
  );
}

function HubCard({
  title,
  subtitle,
  tone,
  art,
  to,
  href,
}: {
  title: string;
  subtitle: string;
  tone: "warm" | "cool";
  art: ReactNode;
  to?: "/local";
  href?: string;
}) {
  const cls = `relative flex min-h-[300px] flex-col overflow-hidden rounded-[28px] border border-white/70 p-4 text-[#14243D] shadow-[0_12px_28px_rgba(5,20,60,0.3)] ${
    tone === "warm" ? "bg-gradient-to-b from-[#FFF4E8] to-[#FFE6CF]" : "bg-gradient-to-b from-[#EEF6FF] to-[#DCEBFF]"
  }`;
  const body = (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute -left-10 -top-10 size-32 rounded-full bg-white/50" />
      <div className="relative flex flex-1 items-center justify-center py-2">{art}</div>
      <h3 className="relative text-[22px] font-black leading-snug">{title}</h3>
      <p className="relative mt-1 text-sm text-[#55657E]">{subtitle}</p>
      <span
        className={`relative mt-4 flex size-10 items-center justify-center rounded-full text-white ${tone === "warm" ? "bg-[#FF8940]" : "bg-[#2E63C8]"}`}
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
      </span>
    </>
  );
  return to ? (
    <Link to={to} className={cls} aria-label={title}>
      {body}
    </Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls} aria-label={title}>
      {body}
    </a>
  );
}
