import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, ProductImage, Screen, SignInPrompt } from "@/components/app-shell";
import { cartTotals, useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { money } from "@/lib/format";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/cart")({
  head: () => pageHead("السلة", "راجع سلتك وأرسل طلبك."),
  component: CartPage,
});

function CartPage() {
  const { items, setQty, remove } = useCart();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: "", phone: "", city: "", address: "" });
  const [busy, setBusy] = useState(false);
  const totals = cartTotals(items);

  async function placeOrder(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    let failed = 0;
    // The database creates one order per product, so each cart line is sent on its own.
    for (const item of items) {
      const { error } = await supabase().rpc("merchant_create_order", {
        _product_id: item.productId,
        _quantity: item.quantity,
        _customer_name: form.name.trim(),
        _customer_phone: form.phone.trim(),
        _customer_city: (form.city || item.storeCity || "").trim(),
        _delivery_address: form.address.trim(),
      });
      if (error) {
        failed++;
        toast.error(error.message.includes("insufficient stock") ? `الكمية غير متوفرة: ${item.title}` : `تعذر طلب: ${item.title}`);
      } else remove(item.productId);
    }
    setBusy(false);
    void qc.invalidateQueries({ queryKey: ["my-orders"] });
    void qc.invalidateQueries({ queryKey: ["marketplace"] });
    if (!failed) toast.success("تم إرسال طلبك! تابعه من صفحة طلباتي.");
  }

  return (
    <>
      <PageHeader title="السلة" subtitle={items.length ? `${items.length} منتج` : undefined} />
      <Screen>
        {items.length === 0 ? (
          <div className="py-16 text-center">
            <p className="mb-4 text-muted-foreground">سلتك فارغة.</p>
            <Link to="/" className="rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground">تصفح المتاجر</Link>
          </div>
        ) : (
          <>
            <ul className="space-y-3">
              {items.map((i) => (
                <li key={i.productId} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border bg-card p-2.5">
                  <ProductImage path={i.imagePath} alt={i.title} className="size-20 shrink-0 rounded-xl" />
                  <div className="min-w-0">
                    <p className="truncate font-bold">{i.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{i.storeName}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-lg border">
                        <button type="button" aria-label="زيادة" className="p-1.5" onClick={() => setQty(i.productId, i.quantity + 1)}><Plus className="size-3.5" /></button>
                        <span className="w-7 text-center text-sm font-bold">{i.quantity}</span>
                        <button type="button" aria-label="إنقاص" className="p-1.5" onClick={() => setQty(i.productId, i.quantity - 1)}><Minus className="size-3.5" /></button>
                      </div>
                      <span className="text-sm font-black text-primary">{money(i.price * i.quantity, i.currency)}</span>
                      <button type="button" aria-label="حذف" onClick={() => remove(i.productId)} className="p-1.5 text-destructive"><Trash2 className="size-4" /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-2xl bg-accent p-4">
              {Object.entries(totals).map(([cur, v]) => (
                <p key={cur} className="flex justify-between font-black"><span>الإجمالي</span><span>{money(v, cur)}</span></p>
              ))}
            </div>
            {!user ? (
              <SignInPrompt text="سجّل دخولك لإتمام الطلب" />
            ) : (
              <form onSubmit={placeOrder} className="mt-5 space-y-3 rounded-2xl border bg-card p-4">
                <h2 className="font-display font-black">بيانات التوصيل</h2>
                {([["name", "الاسم الكامل", "text"], ["phone", "رقم الجوال", "tel"], ["city", "المدينة", "text"], ["address", "عنوان التوصيل", "text"]] as const).map(([k, label, type]) => (
                  <label key={k} className="block text-sm font-bold">
                    {label}
                    <input required type={type} value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} className="mt-1 w-full rounded-xl border bg-background px-3 py-2.5 font-normal" />
                  </label>
                ))}
                <button disabled={busy} className="w-full rounded-xl bg-primary py-3 font-bold text-primary-foreground disabled:opacity-60">
                  {busy ? "جارٍ الإرسال…" : "تأكيد الطلب"}
                </button>
              </form>
            )}
          </>
        )}
      </Screen>
    </>
  );
}
