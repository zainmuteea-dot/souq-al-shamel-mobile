import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { Camera, ImagePlus, Loader2, PackagePlus, RefreshCw, Store as StoreIcon, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, ProductImage, Screen, SignInPrompt } from "@/components/app-shell";
import { pageHead } from "@/lib/meta";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { uploadProductImage, PRODUCT_BUCKET } from "@/lib/images";
import { fetchStoreProducts, type Product } from "@/lib/marketplace";
import { useMerchantAccess } from "@/lib/merchant-access";

export const Route = createFileRoute("/merchant")({
  head: () => pageHead("لوحة التاجر", "أضف منتجات متجرك وتابع حالة مراجعتها."),
  component: MerchantPage,
});

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  draft: { label: "مسودة", className: "bg-slate-100 text-slate-700" },
  pending_review: { label: "بانتظار المراجعة", className: "bg-amber-100 text-amber-800" },
  approved: { label: "منشور", className: "bg-emerald-100 text-emerald-800" },
  rejected: { label: "يحتاج تعديلًا", className: "bg-red-100 text-red-700" },
  archived: { label: "مؤرشف", className: "bg-slate-100 text-slate-500" },
};

const EMPTY_FORM = { title: "", description: "", category: "", price: "", oldPrice: "", currency: "YER", stock: "1" };

function MerchantPage() {
  const access = useMerchantAccess();
  const store = access.status === "active" || access.status === "suspended" ? access.store : null;
  const productsQuery = useQuery({
    queryKey: ["merchant-products", store?.id],
    enabled: !!store?.id,
    queryFn: () => fetchStoreProducts(store!.id),
  });

  if (access.status === "loading") {
    return <Screen><p className="py-10 text-center text-sm text-muted-foreground">جارٍ التحقق من حساب التاجر…</p></Screen>;
  }
  if (access.status === "signed_out") {
    return (
      <>
        <PageHeader title="لوحة التاجر" />
        <Screen><SignInPrompt text="سجّل الدخول كتاجر لإضافة منتجاتك." /></Screen>
      </>
    );
  }
  if (access.status === "error") {
    return (
      <>
        <PageHeader title="لوحة التاجر" />
        <Screen>
          <div className="mt-6 rounded-3xl border border-red-200 bg-red-50 p-6 text-center">
            <WifiOff className="mx-auto mb-3 size-10 text-red-500" aria-hidden />
            <p className="mb-2 font-bold text-red-700">
              {access.network ? "تعذر الاتصال بالإنترنت" : "تعذر التحقق من حساب التاجر"}
            </p>
            <p className="mb-4 text-sm text-red-700/80">
              {access.network ? "تحقق من الاتصال ثم أعد المحاولة." : "حدث خطأ أثناء تحميل بيانات متجرك. أعد المحاولة بعد قليل."}
            </p>
            <button type="button" onClick={access.retry} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-[#FF8A3D] to-[#F26B1D] px-6 py-3 font-bold text-white">
              <RefreshCw className="size-4" aria-hidden /> إعادة المحاولة
            </button>
          </div>
        </Screen>
      </>
    );
  }
  if (access.status === "not_merchant") return <NotMerchantScreen />;

  const activeStore = access.store;
  return (
    <>
      <PageHeader title="لوحة التاجر" subtitle={activeStore.name ?? undefined} />
      <Screen>
        <div className="space-y-6">
          {access.status === "suspended" ? (
            <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">متجرك موقوف حاليًا، ولا يمكن إضافة منتجات حتى تعيد الإدارة تفعيله.</p>
          ) : (
            <AddProductForm storeId={activeStore.id} />
          )}
          <section>
            <h2 className="mb-3 text-base font-extrabold">منتجاتي</h2>
            {productsQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
            ) : !productsQuery.data?.length ? (
              <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">لم تضف أي منتج بعد.</p>
            ) : (
              <ul className="space-y-3">
                {productsQuery.data.map((p) => <ProductRow key={p.id} product={p} />)}
              </ul>
            )}
          </section>
        </div>
      </Screen>
    </>
  );
}

function NotMerchantScreen() {
  return (
    <>
      <PageHeader title="لوحة التاجر" />
      <Screen>
        <div className="mt-6 rounded-3xl border border-[#d8e6f7] bg-white p-6 text-center shadow-sm">
          <span className="icon-tile icon-tile-orange mx-auto mb-3 flex size-14 items-center justify-center">
            <StoreIcon className="size-7" aria-hidden />
          </span>
          <p className="mb-2 font-display text-lg font-black text-brand-navy">هذا الحساب ليس حساب تاجر</p>
          <p className="mb-5 text-sm text-slate-500">
            لا يوجد متجر مرتبط بحسابك. لتفعيل متجرك تواصل مع إدارة السوق الشامل، ويمكنك المتابعة كعميل حتى ذلك.
          </p>
          <div className="flex flex-col gap-2">
            <a
              href="https://wa.me/967773370041?text=%D8%A3%D8%B1%D9%8A%D8%AF%20%D8%AA%D9%81%D8%B9%D9%8A%D9%84%20%D9%85%D8%AA%D8%AC%D8%B1%20%D8%AA%D8%A7%D8%AC%D8%B1"
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-gradient-to-l from-[#FF8A3D] to-[#F26B1D] py-3 font-bold text-white"
            >
              طلب تفعيل متجر عبر واتساب
            </a>
            <Link to="/" className="rounded-xl border border-[#cfe0f5] bg-white py-3 font-bold text-[#123F8C]">
              المتابعة كعميل
            </Link>
          </div>
        </div>
      </Screen>
    </>
  );
}

function ProductRow({ product }: { product: Product }) {
  const status = STATUS_LABELS[product.status] ?? { label: product.status, className: "bg-slate-100 text-slate-700" };
  return (
    <li className="flex gap-3 rounded-2xl border bg-card p-3">
      <ProductImage path={product.image_path} alt={product.title} className="size-20 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{product.title}</p>
        <p className="text-sm text-muted-foreground">{Number(product.price).toLocaleString("ar")} {product.currency} · الكمية {product.stock}</p>
        <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${status.className}`}>{status.label}</span>
        {product.status === "rejected" && product.review_note ? (
          <p className="mt-1 text-xs text-red-700">ملاحظة الإدارة: {product.review_note}</p>
        ) : null}
      </div>
    </li>
  );
}

function AddProductForm({ storeId }: { storeId: string }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);

  const set = (key: keyof typeof EMPTY_FORM) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  function pickImage(selected: File | undefined) {
    if (!selected) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type) || selected.size > 6 * 1024 * 1024) {
      setMessage("ارفع صورة JPG أو PNG أو WebP بحجم لا يتجاوز 6 ميجابايت.");
      return;
    }
    setMessage("");
    if (preview) URL.revokeObjectURL(preview);
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const price = Number(form.price);
    const oldPrice = form.oldPrice.trim() ? Number(form.oldPrice) : null;
    const stock = Number(form.stock);
    if (!form.title.trim()) return setMessage("اكتب اسم المنتج.");
    if (!Number.isFinite(price) || price <= 0) return setMessage("اكتب سعرًا صحيحًا أكبر من صفر.");
    if (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice <= price)) return setMessage("السعر السابق يجب أن يكون أعلى من السعر الحالي.");
    if (!Number.isInteger(stock) || stock < 0) return setMessage("اكتب كمية صحيحة.");

    setBusy(true);
    setMessage("");
    let imagePath = `${storeId}/__no_image__`;
    let uploaded: string | null = null;
    try {
      if (file) {
        uploaded = await uploadProductImage(storeId, file);
        imagePath = uploaded;
      }
      const sb = supabase();
      const { data, error } = await sb
        .from("merchant_products")
        .insert({
          store_id: storeId,
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category.trim(),
          price,
          old_price: oldPrice,
          currency: form.currency,
          stock,
          image_path: imagePath,
        })
        .select("id")
        .single();
      if (error || !data) throw error ?? new Error("no id");
      const { error: submitError } = await sb.rpc("merchant_submit_product", { _product_id: data.id });
      await queryClient.invalidateQueries({ queryKey: ["merchant-products", storeId] });
      if (submitError) {
        setMessage("تم حفظ المنتج، لكن تعذر إرساله للمراجعة. أعد المحاولة لاحقًا.");
        return;
      }
      toast.success("تم إرسال المنتج. سيظهر للعملاء بعد اعتماد الإدارة.");
      setForm(EMPTY_FORM);
      setFile(null);
      if (preview) URL.revokeObjectURL(preview);
      setPreview(null);
    } catch (err) {
      console.error("[merchant] add product failed", err);
      if (uploaded) {
        await supabase().storage.from(PRODUCT_BUCKET).remove([uploaded, uploaded.replace(/-800\.webp$/, "-400.webp")]).then(() => undefined, () => undefined);
      }
      setMessage(err instanceof Error && err.message === "too big" ? "الصورة كبيرة جدًا، جرّب صورة أصغر." : "تعذر حفظ المنتج. تحقق من الاتصال وأعد المحاولة.");
    } finally {
      setBusy(false);
    }
  }

  const input = "w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary";

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <PackagePlus className="size-5 text-primary" aria-hidden />
        <h2 className="text-base font-extrabold">إضافة منتج</h2>
      </div>
      <p className="text-xs text-muted-foreground">لن يظهر المنتج للعملاء قبل اعتماد الإدارة.</p>

      <div className="overflow-hidden rounded-2xl border border-dashed bg-muted/40">
        {preview ? (
          <img src={preview} alt="صورة المنتج" className="h-44 w-full object-contain" />
        ) : (
          <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">صورة المنتج</div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => cameraRef.current?.click()} className="flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-bold">
          <Camera className="size-4" aria-hidden /> الكاميرا
        </button>
        <button type="button" onClick={() => galleryRef.current?.click()} className="flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-bold">
          <ImagePlus className="size-4" aria-hidden /> المعرض
        </button>
      </div>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { pickImage(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={galleryRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { pickImage(e.target.files?.[0]); e.target.value = ""; }} />

      <input className={input} placeholder="اسم المنتج *" value={form.title} onChange={set("title")} maxLength={120} required />
      <textarea className={input} placeholder="وصف المنتج" rows={3} value={form.description} onChange={set("description")} maxLength={1000} />
      <input className={input} placeholder="التصنيف (مثال: ملابس، إلكترونيات)" value={form.category} onChange={set("category")} maxLength={60} />
      <div className="grid grid-cols-2 gap-2">
        <input className={input} placeholder="السعر *" inputMode="decimal" value={form.price} onChange={set("price")} required />
        <input className={input} placeholder="السعر قبل الخصم" inputMode="decimal" value={form.oldPrice} onChange={set("oldPrice")} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select className={input} value={form.currency} onChange={set("currency")} aria-label="العملة">
          <option value="YER">ريال يمني</option>
          <option value="SAR">ريال سعودي</option>
          <option value="USD">دولار</option>
        </select>
        <input className={input} placeholder="الكمية" inputMode="numeric" value={form.stock} onChange={set("stock")} />
      </div>

      {message ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{message}</p> : null}

      <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 font-extrabold text-primary-foreground disabled:opacity-60">
        {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <PackagePlus className="size-5" aria-hidden />}
        {busy ? "جارٍ الحفظ…" : "إرسال المنتج للمراجعة"}
      </button>
    </form>
  );
}
