import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, MapPin, ShoppingCart, ShoppingBag, ArrowLeft, User } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, ProductImage, Screen } from "@/components/app-shell";
import { fetchMarketplace, type Product } from "@/lib/marketplace";
import { useCart } from "@/lib/cart";
import { money } from "@/lib/format";

export const Route = createFileRoute("/local")({
  head: () => ({
    meta: [
      { title: "التجارة المحلية — السوق الشامل" },
      { name: "description", content: "تصفح متاجر ومنتجات السوق الشامل واطلب من جوالك." },
      { property: "og:title", content: "التجارة المحلية — السوق الشامل" },
      { property: "og:description", content: "تصفح متاجر ومنتجات السوق الشامل واطلب من جوالك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LocalStores,
});

function LocalStores() {
  const [q, setQ] = useState("");
  const [allStores, setAllStores] = useState(false);
  const [allProducts, setAllProducts] = useState(false);
  const { add } = useCart();
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery({ queryKey: ["marketplace"], queryFn: fetchMarketplace });
  const term = q.trim();
  const products = (data?.products ?? []).filter((p) => !term || p.title.includes(term) || (p.category ?? "").includes(term));
  const stores = new Map((data?.stores ?? []).map((s) => [s.id, s]));
  const shownProducts = allProducts || term ? products : products.slice(0, 6);

  const putInCart = (p: Product) => {
    const store = stores.get(p.store_id);
    if (!store) return false;
    add({ productId: p.id, storeId: store.id, storeName: store.name, storeCity: store.city, title: p.title, price: p.price, currency: p.currency, imagePath: p.image_path, quantity: 1, stock: p.stock });
    return true;
  };

  const addToCart = (p: Product) => {
    if (putInCart(p)) toast.success("أُضيف إلى السلة");
  };

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) window.history.back();
    else navigate({ to: "/stores" });
  };

  const buyNow = (p: Product) => {
    if (putInCart(p)) navigate({ to: "/cart" });
  };

  return (
    <>
      <PageHeader
        title="التجارة المحلية"
        subtitle="تسوق من المتاجر المحلية"
        action={
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/account" aria-label="حسابي" className="rounded-full bg-white/15 p-2">
              <User className="size-5" />
            </Link>
            <button
              type="button"
              onClick={goBack}
              aria-label="رجوع"
              className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-2 text-sm font-bold"
            >
              رجوع
              <ArrowLeft className="size-5" aria-hidden />
            </button>
          </div>
        }
      />
      <Screen>
        <label className="mb-5 flex items-center gap-2 rounded-xl border bg-card px-3 py-2.5">
          <Search className="size-4 text-muted-foreground" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن منتج أو تصنيف" className="w-full bg-transparent text-sm outline-hidden" />
        </label>

        {isLoading && <p className="py-10 text-center text-sm text-muted-foreground">جارٍ تحميل المتاجر…</p>}
        {error && <p className="py-10 text-center text-sm text-destructive">تعذر تحميل المتاجر. تحقق من اتصالك.</p>}

        {!!data?.stores.length && !term && (
          <section className="mb-7">
            <SectionHead title="المتاجر" open={allStores} onToggle={() => setAllStores((v) => !v)} show={data.stores.length > 3} />
            <div className={allStores ? "grid grid-cols-3 gap-3" : "-mx-4 flex gap-3 overflow-x-auto px-4 pb-2"}>
              {data.stores.map((s) => (
                <Link
                  key={s.id}
                  to="/store/$storeId"
                  params={{ storeId: s.id }}
                  className={`${allStores ? "" : "w-[calc((100%-1.5rem)/3)] min-w-28 shrink-0"} rounded-2xl bg-card p-2 shadow-[0_4px_14px_rgba(60,35,20,0.10)]`}
                >
                  <ProductImage path={s.store_image_path ?? null} alt={s.name} className="aspect-[4/3] rounded-xl" />
                  <p className="mt-2 truncate text-center text-sm font-black">{s.name}</p>
                  <p className="flex items-center justify-center gap-1 truncate text-[11px] text-muted-foreground">
                    <MapPin className="size-3 shrink-0" aria-hidden />
                    {s.city || "متجر محلي"}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {data && (
          <section>
            <SectionHead title={term ? "نتائج البحث" : "أحدث المنتجات"} open={allProducts} onToggle={() => setAllProducts((v) => !v)} show={!term && products.length > 6} />
            {products.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">لا توجد منتجات متاحة حاليًا.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {shownProducts.map((p) => {
                  const old = p.old_price ? Number(p.old_price) : null;
                  const pct = p.discount_percent ? Math.round(Number(p.discount_percent)) : old && old > p.price ? Math.round((1 - p.price / old) * 100) : 0;
                  return (
                    <div key={p.id} className="flex flex-col rounded-2xl bg-card p-2 shadow-[0_4px_14px_rgba(60,35,20,0.10)]">
                      <Link to="/store/$storeId" params={{ storeId: p.store_id }} search={{ product: p.id }} className="relative block">
                        <ProductImage path={p.image_path} alt={p.title} className="aspect-[4/3] rounded-xl" />
                        {pct > 0 && <span dir="ltr" className="absolute top-2 left-2 rounded-md bg-red-600 px-1.5 py-0.5 text-[11px] font-black text-white">-{pct}%</span>}
                      </Link>
                      <div className="flex flex-1 flex-col gap-0.5 px-1 pt-2 pb-0.5">
                        <p className="line-clamp-2 text-sm font-black">{p.title}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{stores.get(p.store_id)?.name}</p>
                        <div className="mt-1 mb-2.5 flex flex-wrap items-baseline gap-x-2">
                          <span className="font-black">{money(p.price, p.currency)}</span>
                          {old && old > p.price && <span className="text-xs text-muted-foreground line-through">{money(old, p.currency)}</span>}
                        </div>
                        <div className="mt-auto grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => buyNow(p)}
                            className="flex items-center justify-center gap-1 rounded-lg bg-secondary px-2 py-2 text-xs font-bold text-secondary-foreground"
                          >
                            شراء
                            <ShoppingBag className="size-4" aria-hidden />
                          </button>
                          <button
                            type="button"
                            onClick={() => addToCart(p)}
                            aria-label="أضف للسلة"
                            className="flex items-center justify-center gap-1 rounded-lg bg-primary px-2 py-2 text-xs font-bold text-primary-foreground"
                          >
                            السلة
                            <ShoppingCart className="size-4" aria-hidden />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </Screen>
    </>
  );
}

function SectionHead({ title, open, onToggle, show }: { title: string; open: boolean; onToggle: () => void; show: boolean }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="font-display text-xl font-black">{title}</h2>
      {show && (
        <button type="button" onClick={onToggle} className="flex items-center gap-1 text-sm font-bold text-muted-foreground">
          {open ? "عرض أقل" : "عرض الكل"}
          <ArrowLeft className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
