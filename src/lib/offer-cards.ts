import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Tag, User } from "lucide-react";
import { PageHeader, Screen } from "@/components/app-shell";
import { cardColors, fetchOfferCards, readableOn, type OfferCard } from "@/lib/offer-cards";

export const Route = createFileRoute("/offers")({
  head: () => ({
    meta: [
      { title: "عروض مختارة — السوق الشامل" },
      { name: "description", content: "اكتشف العروض الحالية من متاجر السوق الشامل." },
      { property: "og:title", content: "عروض مختارة — السوق الشامل" },
      { property: "og:description", content: "اكتشف العروض الحالية من متاجر السوق الشامل." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Offers,
});

function Offers() {
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery({ queryKey: ["offer-cards"], queryFn: fetchOfferCards, staleTime: 60_000 });

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) window.history.back();
    else navigate({ to: "/stores" });
  };

  return (
    <>
      <PageHeader
        title="عروض مختارة"
        subtitle="من متاجر السوق الشامل"
        action={
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/account" aria-label="حسابي" className="rounded-full bg-white/15 p-2">
              <User className="size-5" />
            </Link>
            <button type="button" onClick={goBack} aria-label="رجوع" className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-2 text-sm font-bold">
              رجوع
              <ArrowLeft className="size-5" aria-hidden />
            </button>
          </div>
        }
      />
      <Screen>
        <div className="mb-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D6E4F7] bg-white px-3 py-1.5 text-[11px] font-black text-[#0F3A66]">
            <span className="size-2 rounded-full bg-[#FF8940]" aria-hidden />
            السوق الشامل · AL SHAMEL
          </span>
          {data && <span className="text-sm font-bold text-[#5B6B85]">{data.length} عروض</span>}
        </div>

        {isLoading && <p className="py-10 text-center text-sm text-muted-foreground">جارٍ تحميل العروض…</p>}
        {error && <p className="py-10 text-center text-sm text-destructive">تعذر تحميل العروض. تحقق من اتصالك.</p>}
        {data && data.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">لا توجد عروض حاليًا. تابعنا قريبًا.</p>}

        <div className="flex flex-col gap-4">
          {data?.map((card) => <OfferBanner key={card.id} card={card} />)}
        </div>
      </Screen>
    </>
  );
}

function OfferBanner({ card }: { card: OfferCard }) {
  const c = cardColors(card);
  const exclusive = card.theme === "exclusive";
  return (
    <Link
      to="/offer/$cardId"
      params={{ cardId: card.id }}
      className="relative flex min-h-[190px] overflow-hidden rounded-[26px] border shadow-[0_12px_28px_rgba(5,20,60,0.18)] active:scale-[0.99]"
      style={{ background: `linear-gradient(135deg, ${c.bg}, ${c.bg2})`, color: c.text, borderColor: exclusive ? "rgba(212,175,55,.45)" : "rgba(255,255,255,.6)" }}
    >
      {exclusive && (
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-60" style={{ background: "repeating-linear-gradient(115deg, rgba(212,175,55,.10) 0 2px, transparent 2px 22px)" }} />
      )}
      {card.image_url && (
        <img src={card.image_url} alt="" loading="lazy" decoding="async" className="absolute inset-y-0 left-0 h-full w-[46%] object-cover" style={{ maskImage: "linear-gradient(to left, transparent, #000 45%)", WebkitMaskImage: "linear-gradient(to left, transparent, #000 45%)" }} />
      )}
      {!card.image_url && card.icon && (
        <span aria-hidden className="absolute left-4 top-4 text-4xl">{card.icon.slice(0, 2)}</span>
      )}
      <div className="relative ms-0 flex w-[62%] flex-col items-start justify-center gap-2.5 p-5">
        {card.badge && (
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-black" style={{ background: c.accent, color: readableOn(c.accent) }}>
            <Tag className="size-3.5" aria-hidden />
            {card.badge}
          </span>
        )}
        <h2 className="text-[22px] font-black leading-snug">{card.title}</h2>
        {card.description && <p className="text-[13px] font-semibold leading-relaxed opacity-90">{card.description}</p>}
        <span className="mt-1 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-black shadow-md" style={{ background: c.accent, color: readableOn(c.accent) }}>
          {card.button_label || "تصفح العروض"}
          <ArrowLeft className="size-4" aria-hidden />
        </span>
      </div>
    </Link>
  );
}
