import { useGoBack } from "@/lib/use-go-back";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Package, ShoppingBag, Tag } from "lucide-react";
import { PageHeader, Screen } from "@/components/app-shell";
import { money } from "@/lib/format";
import { cardColors, fetchOfferCard, fetchOfferProducts, finalPrice, readableOn } from "@/lib/offer-cards";

export const Route = createFileRoute("/offer/$cardId")({
  head: () => ({
    meta: [
      { title: "تفاصيل العرض — السوق الشامل" },
      { name: "description", content: "تفاصيل العرض والمنتجات المشمولة به في السوق الشامل." },
    ],
  }),
  component: OfferPage,
});

function OfferPage() {
  const { cardId } = Route.useParams();
  const cardQuery = useQuery({ queryKey: ["offer-card", cardId], queryFn: () => fetchOfferCard(cardId), retry: 1 });
  const card = cardQuery.data ?? null;
  const productsQuery = useQuery({
    queryKey: ["offer-products", cardId],
    queryFn: () => fetchOfferProducts(card!),
    enabled: Boolean(card),
  });

  const goBack = useGoBack("/offers");

  const c = card ? cardColors(card) : null;

  return (
    <>
      <PageHeader
        title={card?.title || "العرض"}
        subtitle="عروض مختارة"
        action={
          <button type="button" onClick={goBack} aria-label="رجوع" className="flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-3 py-2 text-sm font-bold">
            رجوع
            <ArrowLeft className="size-5" aria-hidden />
          </button>
        }
      />
      <Screen>
        {cardQuery.isLoading && <p className="py-10 text-center text-sm text-muted-foreground">جارٍ تحميل العرض…</p>}
        {cardQuery.error && <p className="py-10 text-center text-sm text-destructive">تعذر تحميل العرض. تحقق من اتصالك.</p>}
        {cardQuery.isSuccess && !card && (
          <div className="mt-4 rounded-[26px] border border-brand-blue/15 bg-card p-6 text-center shadow-[0_12px_28px_rgba(5,20,60,0.08)]">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-to-b from-[#FF9A3D] to-[#F57C12] text-white">
              <Tag className="size-7" aria-hidden />
            </div>
            <h2 className="mt-4 text-lg font-black text-brand-navy">العرض غير موجود</h2>
            <p className="mt-1.5 mb-5 text-sm leading-relaxed text-muted-foreground">ربما انتهى هذا العرض أو أن الرابط غير صحيح. تصفح العروض المتاحة الآن.</p>
            <Link to="/offers" className="inline-block rounded-2xl bg-gradient-to-b from-[#FF9A3D] to-[#F57C12] px-6 py-3 text-sm font-black text-white">كل العروض</Link>
          </div>
        )}

        {card && c && (
          <header className="relative mb-5 overflow-hidden rounded-[26px] p-5 shadow-[0_12px_28px_rgba(5,20,60,0.18)]" style={{ background: `linear-gradient(105deg, ${c.bg2}, ${c.bg})`, color: c.text }}>
            {card.badge && (
              <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-black" style={{ background: c.accent, color: readableOn(c.accent) }}>
                <Tag className="size-3.5" aria-hidden />
                {card.badge}
              </span>
            )}
            <h2 className="mt-3 text-[26px] font-black leading-snug">{card.title}</h2>
            {card.description && <p className="mt-2 text-sm font-semibold leading-relaxed opacity-90">{card.description}</p>}
            {card.image_url && <img src={card.image_url} alt="" className="mt-4 max-h-48 w-full rounded-2xl object-cover" />}
          </header>
        )}

        {card && productsQuery.isLoading && <p className="py-8 text-center text-sm text-muted-foreground">جارٍ تحميل المنتجات…</p>}
        {productsQuery.error && <p className="py-8 text-center text-sm text-destructive">تعذر تحميل منتجات العرض.</p>}
        {productsQuery.data && productsQuery.data.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">لا توجد منتجات مضافة لهذا العرض بعد.</p>
        )}

        {productsQuery.data && productsQuery.data.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {productsQuery.data.map((p) => {
              const price = finalPrice(p);
              return (
                <article key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-[#D6E4F7] bg-white shadow-[0_4px_14px_rgba(15,58,102,0.08)]">
                  <div className="relative aspect-[4/3] bg-muted">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.name} loading="lazy" decoding="async" className="size-full object-cover" />
                    ) : (
                      <div className="flex size-full items-center justify-center text-muted-foreground"><Package className="size-8 opacity-40" aria-hidden /></div>
                    )}
                    {p.discount_percent > 0 && (
                      <span dir="ltr" className="absolute top-2 left-2 rounded-md bg-[#FF8940] px-1.5 py-0.5 text-[11px] font-black text-white">-{p.discount_percent}%</span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-0.5 p-2.5">
                    <h3 className="line-clamp-2 text-sm font-black text-[#0F2A4D]">{p.name}</h3>
                    {p.brand && <p className="truncate text-[11px] text-[#5B6B85]">الماركة: {p.brand}</p>}
                    <div className="mt-1 mb-2.5 flex flex-wrap items-baseline gap-x-2">
                      <span className="font-black text-[#0F2A4D]">{money(price)}</span>
                      {p.discount_percent > 0 && <span className="text-xs text-muted-foreground line-through">{money(p.price)}</span>}
                    </div>
                    <Link
                      to="/new-order"
                      search={{ store: card?.title ?? "عروض مختارة", url: `https://alsouq-alshamel.vercel.app${card?.target_path ?? "/products"}#${encodeURIComponent(p.name)}`, price: Math.round(price * 100) / 100 }}
                      className="mt-auto flex items-center justify-center gap-1 rounded-lg bg-gradient-to-l from-[#FF7A2F] to-[#FF9A55] px-2 py-2 text-xs font-bold text-white"
                    >
                      اطلب الآن
                      <ShoppingBag className="size-4" aria-hidden />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Screen>
    </>
  );
}
