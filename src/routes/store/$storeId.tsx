import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowRight, Minus, Plus, Phone, ShoppingBag, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, ProductImage, Screen } from "@/components/app-shell";
import { fetchMarketplace, type Product, type Store } from "@/lib/marketplace";
import { useCart } from "@/lib/cart";
import { money } from "@/lib/format";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";

export const Route = createFileRoute("/store/$storeId")({
  validateSearch: (s: Record<string, unknown>): { product?: string } =>
    typeof s["product"] === "string" ? { product: s["product"] } : {},
  head: () => ({
    meta: [
      { title: "متجر — السوق الشامل" },
      { name: "description", content: "منتجات المتجر على السوق الشامل." },
      { property: "og:title", content: "متجر — السوق الشامل" },
      { property: "og:description", content: "منتجات المتجر على السوق الشامل." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StorePage,
});

function StorePage() {
  const { storeId } = Route.useParams();
  const { product: openId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data, isLoading } = useQuery({ queryKey: ["marketplace"], queryFn: fetchMarketplace });
  const store = data?.stores.find((s) => s.id === storeId);
  const products = (data?.products ?? []).filter((p) => p.store_id === storeId);
  const open = products.find((p) => p.id === openId);
  const { add } = useCart();

  const putInCart = (p: Product) => {
    if (!store) return false;
    add({ productId: p.id, storeId: store.id, storeName: store.name, storeCity: store.city, title: p.title, price: p.price, currency: p.currency, imagePath: p.image_path, quantity: 1, stock: p.stock });
    return true;
  };

  return (
    <>
      <PageHeader
        title={store?.name ?? "المتجر"}
        subtitle={store?.city ?? undefined}
        action={
          <Link to="/" aria-label="رجوع" className="shrink-0 rounded-full bg-primary-foreground/15 p-2">
            <ArrowRight className="size-5" />
          </Link>
        }
      />
      <Screen>
        {isLoading && <p className="py-10 text-center text-sm text-muted-foreground">جارٍ التحميل…</p>}
        {data && !store && <p className="py-10 text-center text-sm text-muted-foreground">هذا المتجر غير متاح حاليًا.</p>}
        {store?.contact_phone && (
          <a href={`tel:${store.contact_phone}`} className="mb-4 flex items-center gap-2 rounded-xl border bg-card p-3 text-sm font-bold">
            <Phone className="size-4 text-primary" aria-hidden /> <span dir="ltr">{store.contact_phone}</span>
          </a>
        )}
        {store && products.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">لا توجد منتجات في هذا المتجر بعد.</p>
        )}
        <div className="grid grid-cols-2 gap-3">
          {products.map((p) => (
            <div key={p.id} className="flex flex-col overflow-hidden rounded-2xl border bg-card">
              <button type="button" onClick={() => void navigate({ search: { product: p.id }, replace: true })} className="text-start">
                <ProductImage path={p.image_path} alt={p.title} className="aspect-square" />
                <div className="p-2.5 pb-2">
                  <p className="line-clamp-2 min-h-10 text-sm font-bold">{p.title}</p>
                  <p className="mt-1 font-black text-primary">{money(p.price, p.currency)}</p>
                </div>
              </button>
              <div className="mt-auto grid grid-cols-2 gap-1.5 px-2.5 pb-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (putInCart(p)) void navigate({ to: "/cart", search: {} });
                  }}
                  className="flex items-center justify-center gap-1 rounded-lg bg-secondary px-2 py-2 text-xs font-bold text-secondary-foreground"
                >
                  شراء
                  <ShoppingBag className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label="أضف للسلة"
                  onClick={() => {
                    if (putInCart(p)) toast.success("أُضيف إلى السلة");
                  }}
                  className="flex items-center justify-center gap-1 rounded-lg bg-primary px-2 py-2 text-xs font-bold text-primary-foreground"
                >
                  السلة
                  <ShoppingCart className="size-4" aria-hidden />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Screen>
      <Drawer open={!!open && !!store} onOpenChange={(o) => !o && void navigate({ search: {}, replace: true })}>
        <DrawerContent className="mx-auto max-w-md">
          {open && store && <ProductSheet product={open} store={store} onDone={() => void navigate({ search: {}, replace: true })} />}
        </DrawerContent>
      </Drawer>
    </>
  );
}

function ProductSheet({ product, store, onDone }: { product: Product; store: Store; onDone: () => void }) {
  const [qty, setQty] = useState(1);
  const { add } = useCart();
  return (
    <div className="max-h-[80vh] overflow-y-auto p-4">
      <ProductImage path={product.image_path} alt={product.title} width={800} className="aspect-square rounded-2xl" />
      <DrawerTitle className="mt-4 font-display text-xl font-black">{product.title}</DrawerTitle>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-lg font-black text-primary">{money(product.price, product.currency)}</span>
        {product.old_price && product.old_price > product.price && (
          <span className="text-sm text-muted-foreground line-through">{money(Number(product.old_price), product.currency)}</span>
        )}
      </div>
      {product.description && <p className="mt-3 text-sm whitespace-pre-line text-muted-foreground">{product.description}</p>}
      <p className="mt-2 text-xs text-muted-foreground">المتوفر: {product.stock}</p>
      <div className="mt-5 flex items-center gap-3">
        <div className="flex items-center rounded-xl border">
          <button type="button" aria-label="زيادة" className="p-3" onClick={() => setQty((q) => Math.min(q + 1, product.stock))}><Plus className="size-4" /></button>
          <span className="w-8 text-center font-bold">{qty}</span>
          <button type="button" aria-label="إنقاص" className="p-3" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus className="size-4" /></button>
        </div>
        <button
          type="button"
          className="flex-1 rounded-xl bg-primary py-3 font-bold text-primary-foreground"
          onClick={() => {
            add({ productId: product.id, storeId: store.id, storeName: store.name, storeCity: store.city, title: product.title, price: product.price, currency: product.currency, imagePath: product.image_path, quantity: qty, stock: product.stock });
            toast.success("أُضيف إلى السلة");
            onDone();
          }}
        >
          أضف إلى السلة
        </button>
      </div>
    </div>
  );
}
