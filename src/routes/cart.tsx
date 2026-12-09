import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, ProductImage, Screen, SignInPrompt } from "@/components/app-shell";
import { cartTotals, useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { money } from "@/lib/format";
import { pageHead } from "@/lib/meta";
import {
  emptyCartCustomer,
  loadCartCustomer,
  mergeUntouchedCustomer,
  readCartCustomer,
  saveCartCustomer,
  type CartCustomer,
} from "@/lib/cart-customer";

export const Route = createFileRoute("/cart")({
  head: () => pageHead("السلة", "راجع سلتك وأرسل طلبك."),
  component: CartPage,
});

function CartPage() {
  const { items, setQty, remove } = useCart();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState<CartCustomer>({ ...emptyCartCustomer });
  const [busy, setBusy] = useState(false);
  const edited = useRef(new Set<keyof CartCustomer>());

  // Fill delivery details automatically from the customer's account and previous orders.
  useEffect(() => {
    if (!user) return;
    let active = true;
    const apply = (data: CartCustomer) => {
      if (active) setForm((current) => mergeUntouchedCustomer(current, data, edited.current));
    };
    apply(readCartCustomer(user.id));
    void loadCartCustomer(user.id).then(apply).catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  function updateField(field: keyof CartCustomer, value: string) {
    edited.current.add(field);
    setForm((f) => ({ ...f, [field]: value }));
  }
  const totals = cartTotals(items);

  function orderErrorMessage(message: string, title: string): string {
    const m = message.toLowerCase();
    if (m.includes("insufficient stock")) return `الكمية غير متوفرة: ${title}`;
    if (m.includes("product unavailable")) return `المنتج لم يعد متاحًا: ${title}`;
    if (m.includes("sign in required") || m.includes("jwt") || m.includes("permission denied"))
      return "انتهت جلستك، سجّل الدخول مرة ثانية ثم أعد الطلب.";
    if (m.includes("invalid order details")) return "راجع بيانات التوصيل: الاسم والجوال والمدينة والعنوان.";
    return `تعذر طلب: ${title} (${message})`;
  }

  function validate(): string | null {
    const name = form.name.trim();
    const phone = form.phone.trim();
    const city = form.city.trim();
    const address = form.address.trim();
    if (name.length < 2 || name.length > 100) return "اكتب الاسم الكامل (حرفين على الأقل).";
    if (phone.length < 7 || phone.length > 24) return "اكتب رقم جوال صحيح (7 أرقام على الأقل).";
    if (city.length < 2 || city.length > 80) return "اكتب اسم المدينة.";
    if (address.length < 5 || address.length > 300) return "اكتب عنوان التوصيل بالتفصيل (5 أحرف على الأقل).";
    return null;
  }

  async function placeOrder(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const invalid = validate();
    if (invalid) {
      toast.error(invalid);
      return;
    }
    setBusy(true);
    let failed = 0;
    try {
      // Make sure the session is still valid before sending the order.
      const { data: sessionData } = await supabase().auth.getSession();
      if (!sessionData.session) {
        toast.error("انتهت جلستك، سجّل الدخول مرة ثانية ثم أعد الطلب.");
        return;
      }
      // The database creates one order per product, so each cart line is sent on its own.
      for (const item of [...items]) {
        const { error } = await supabase().rpc("merchant_create_order", {
          _product_id: item.productId,
          _quantity: item.quantity,
          _customer_name: form.name.trim(),
          _customer_phone: form.phone.trim(),
          _customer_city: form.city.trim(),
          _delivery_address: form.address.trim(),
        });
        if (error) {
          failed++;
          console.error("merchant_create_order failed", error);
          toast.error(orderErrorMessage(error.message ?? "", item.title));
        } else remove(item.productId);
      }
      if (failed < items.length) saveCartCustomer(user.id, {
        name: form.name.trim(), phone: form.phone.trim(), city: form.city.trim(), address: form.address.trim(),
      });
      if (!failed) toast.success("تم إرسال طلبك! تابعه من صفحة طلباتي.");
    } catch (err) {
      console.error(err);
      toast.error("تعذر الاتصال بالخادم، تأكد من الإنترنت وحاول مرة ثانية.");
    } finally {
      setBusy(false);
      void qc.invalidateQueries({ queryKey: ["my-orders"] });
      void qc.invalidateQueries({ queryKey: ["marketplace"] });
    }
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
                    <input required type={type} minLength={k === "address" ? 5 : 2} placeholder={k === "address" ? "الحي، الشارع، أقرب معلم" : undefined} value={form[k]} onChange={(e) => updateField(k, e.target.value)} className="mt-1 w-full rounded-xl border bg-background px-3 py-2.5 font-normal" />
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
