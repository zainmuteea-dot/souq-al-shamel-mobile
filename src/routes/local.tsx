import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, MapPin } from "lucide-react";
import { PageHeader, ProductImage, Screen } from "@/components/app-shell";
import { fetchMarketplace } from "@/lib/marketplace";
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
  const { data, isLoading, error } = useQuery({ queryKey: ["marketplace"], queryFn: fetchMarketplace });
  const term = q.trim();
  const products = (data?.products ?? []).filter((p) => !term || p.title.includes(term) || (p.category ?? "").includes(term));
  const storeName = new Map((data?.stores ?? []).map((s) => [s.id, s.name]));

  return (
    <>
      <PageHeader title="التجارة المحلية" subtitle="تسوق من المتاجر المحلية" />
      <Screen>
        <label className="mb-5 flex items-center gap-2 rounded-xl border bg-card px-3 py-2.5">
          <Search className="size-4 text-muted-foreground" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن منتج أو تصنيف" className="w-full bg-transparent text-sm outline-hidden" />
        </label>

        {isLoading && <p className="py-10 text-center text-sm text-muted-foreground">جارٍ تحميل المتاجر…</p>}
        {error && <p className="py-10 text-center text-sm text-destructive">تعذر تحميل المتاجر. تحقق من اتصالك.</p>}

        {!!data?.stores.length && !term && (
          <section className="mb-6">
            <h2 className="mb-3 font-display text-lg font-black">المتاجر</h2>
            <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
              {data.stores.map((s) => (
                <Link key={s.id} to="/store/$storeId" params={{ storeId: s.id }} className="w-32 shrink-0 rounded-2xl border bg-card p-2">
                  <ProductImage path={s.store_image_path ?? null} alt={s.name} className="aspect-square rounded-xl" />
                  <p className="mt-2 truncate text-sm font-bold">{s.name}</p>
                  {s.city && (
                    <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                      <MapPin className="size-3" aria-hidden />
                      {s.city}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}

        {data && (
          <section>
            <h2 className="mb-3 font-display text-lg font-black">{term ? "نتائج البحث" : "أحدث المنتجات"}</h2>
            {products.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {term ? "لا توجد منتجات تطابق بحثك." : "لا توجد منتجات متاحة حاليًا."}
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {products.map((p) => (
                  <Link key={p.id} to="/store/$storeId" params={{ storeId: p.store_id }} search={{ product: p.id }} className="overflow-hidden rounded-2xl border bg-card">
                    <ProductImage path={p.image_path} alt={p.title} className="aspect-square" />
                    <div className="p-2.5">
                      <p className="line-clamp-2 min-h-10 text-sm font-bold">{p.title}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{storeName.get(p.store_id)}</p>
                      <p className="mt-1 font-black text-primary">{money(p.price, p.currency)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}
      </Screen>
    </>
  );
}
