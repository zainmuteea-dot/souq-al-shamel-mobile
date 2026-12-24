import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/stores")({
  head: () => ({
    meta: [
      { title: "المتجر — السوق الشامل" },
      { name: "description", content: "كل تجارتك في مكان واحد: التجارة الدولية والتجارة المحلية." },
      { property: "og:title", content: "المتجر — السوق الشامل" },
      { property: "og:description", content: "اختر وجهتك وابدأ التسوق." },
    ],
    links: [
      { rel: "preload", as: "image", href: "/images/stores-global.webp", fetchPriority: "high" },
      { rel: "preload", as: "image", href: "/images/stores-local.webp", fetchPriority: "high" },
      { rel: "preload", as: "image", href: "/images/stores-header.webp" },
      { rel: "preload", as: "image", href: "/images/stores-offers.webp" },
    ],
  }),
  component: StoresHub,
});

function StoresHub() {
  return (
    <div dir="rtl" className="relative min-h-[100svh] overflow-hidden bg-gradient-to-b from-[#1F4FA8] via-[#183F8C] to-[#102C66] text-white">
      {/* خطوط زخرفية خفيفة في الخلفية */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full border-[18px] border-white/5" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-[55%] size-80 rounded-full border-[14px] border-[#FF8940]/20" />

      <div className="relative mx-auto max-w-md px-4 pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-[calc(7rem+env(safe-area-inset-bottom,0px))]">
        <header
          className="glass-card glass-dark relative isolate mb-7 flex items-center gap-3 overflow-hidden rounded-[24px] border border-white/25 bg-white/10 p-4 backdrop-blur-md"
          style={{ ["--glass-delay" as string]: "0s" }}
        >
          <span aria-hidden="true" className="glass-shine pointer-events-none absolute inset-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-balance text-[clamp(1.35rem,6vw,1.75rem)] font-black leading-[1.35] text-white">
              كل تجارتك
              <span className="block text-[#FFB27A]">في مكان واحد</span>
            </h1>
            <p className="mt-2 whitespace-nowrap text-[clamp(12px,3.6vw,15px)] font-semibold leading-relaxed text-white/90">اختر وجهتك وابدأ التسوّق</p>
          </div>
          <img src="/images/stores-header.webp" width={264} height={195} loading="eager" decoding="async" alt="" aria-hidden="true" className="h-[clamp(56px,17vw,76px)] w-auto shrink-0 object-contain [mask-image:radial-gradient(closest-side,#000_72%,transparent)] [-webkit-mask-image:radial-gradient(closest-side,#000_72%,transparent)]" />
        </header>

        <div className="grid grid-cols-2 gap-3">
          <HubCard
            title="التجارة الدولية"
            subtitle="شي إن وغيرها"
            tone="warm"
            delay={0.6}
            to="/international"
            image="/images/stores-global.webp"
          />
          <HubCard
            title="التجارة المحلية"
            subtitle="متاجر محلية"
            tone="cool"
            delay={1.2}
            to="/local"
            image="/images/stores-local.webp"
          />
        </div>

        <h2 className="mb-3 mt-8 text-[24px] font-black">العروض والتخفيضات</h2>
        <Link
          to="/offers"
          className="glass-card glass-dark relative isolate flex min-h-[130px] items-center gap-3 overflow-hidden rounded-[26px] border border-white/25 bg-gradient-to-l from-[#1E4A9C]/85 to-[#2B5DBA]/85 p-4 backdrop-blur-md"
          style={{ ["--glass-delay" as string]: "1.8s" }}
        >
          <span aria-hidden="true" className="glass-shine pointer-events-none absolute inset-0" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 size-44 rounded-full border-[10px] border-[#FF8940]/60" />
          <div className="relative min-w-0 flex-1">
            <p className="text-xl font-black">اكتشف عروض المتاجر</p>
            <span className="mt-4 inline-block whitespace-nowrap rounded-full bg-[#F6DCC4] px-5 py-2.5 text-base font-black text-[#5A3418]">استكشف العروض</span>
          </div>
          <img src="/images/stores-offers.webp" width={435} height={336} loading="eager" decoding="async" alt="" aria-hidden="true" className="relative h-28 w-auto shrink-0 object-contain" />
        </Link>
      </div>
    </div>
  );
}

function HubCard({
  title,
  subtitle,
  tone,
  image,
  to,
  delay = 0,
}: {
  title: string;
  subtitle: string;
  tone: "warm" | "cool";
  image: string;
  to: "/local" | "/international";
  delay?: number;
}) {
  return (
    <Link
      to={to}
      aria-label={title}
      className={`glass-card relative isolate flex min-h-[320px] flex-col overflow-hidden rounded-[28px] border border-white/70 p-4 text-[#14243D] backdrop-blur-md ${
        tone === "warm" ? "bg-gradient-to-b from-[#FFF4E8] to-[#FFE6CF]" : "bg-gradient-to-b from-[#EEF6FF] to-[#DCEBFF]"
      }`}
      style={{ ["--glass-delay" as string]: `${delay}s` }}
    >
      <span aria-hidden="true" className="glass-shine pointer-events-none absolute inset-0" />
      <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-10 size-32 rounded-full bg-white/50" />
      <div className="relative flex flex-1 items-center justify-center">
        <img src={image} width={420} height={360} loading="eager" fetchPriority="high" decoding="async" alt="" aria-hidden="true" className="h-36 w-full object-contain" />
      </div>
      <h3 className="relative mt-2 text-[26px] font-black leading-tight">{title}</h3>
      <p className="relative mt-2 text-base text-[#3D4B63]">{subtitle}</p>
      <span
        className={`relative mt-4 flex size-10 items-center justify-center rounded-full text-white ${tone === "warm" ? "bg-[#FF8940]" : "bg-[#2E63C8]"}`}
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
      </span>
    </Link>
  );
}
