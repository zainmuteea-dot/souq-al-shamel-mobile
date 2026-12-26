import { supabase } from "./supabase";
import { salesMap } from "./best-sellers";

export type Store = {
  id: string;
  name: string;
  contact_phone: string | null;
  city: string | null;
  store_image_path?: string | null;
};
export type Product = {
  id: string;
  store_id: string;
  title: string;
  description: string | null;
  category: string | null;
  price: number;
  old_price?: number | null;
  discount_percent?: number | null;
  sku?: string | null;
  currency: string;
  stock: number;
  image_path: string | null;
  status: string;
  review_note?: string | null;
  created_at: string;
  /** Delivered quantity sold (from marketplace_get_best_selling_products). */
  sold?: number | undefined;
};
export type MerchantOrder = {
  id: string;
  store_id: string;
  customer_id: string | null;
  product_title: string;
  quantity: number;
  total_amount: number;
  currency?: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_city: string | null;
  delivery_address: string | null;
  status: string;
  created_at: string;
};

const PRODUCT_COLS = "id,store_id,title,description,category,price,old_price,discount_percent,sku,currency,stock,image_path,status,created_at";

export async function fetchMarketplace() {
  const sb = supabase();
  const { data: products, error } = await sb
    .from("merchant_products")
    .select(PRODUCT_COLS)
    .eq("status", "approved")
    .gt("stock", 0)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const list = (products ?? []) as Product[];
  // Show every active store, even ones that have no approved products yet.
  const { data: stores, error: e2 } = await sb
    .from("merchant_stores")
    .select("id,name,contact_phone,city,store_image_path")
    .eq("status", "active")
    .order("created_at", { ascending: true });
  if (e2) throw e2;
  const storeList = (stores ?? []) as Store[];
  const active = new Set(storeList.map((s) => s.id));
  // Sales = sum of quantities in delivered merchant orders per product. A failure here must not break the page.
  const sales = await sb
    .rpc("marketplace_get_best_selling_products", { _limit: 50 })
    .then(({ data, error: e3 }) => (e3 ? new Map<string, number>() : salesMap(data)), () => new Map<string, number>());
  const visible = list
    .filter((p) => active.has(p.store_id))
    .map((p) => ({ ...p, price: Number(p.price), sold: sales.get(p.id) ?? 0 }));
  return { stores: storeList, products: visible };
}

export async function fetchMyStore(): Promise<(Store & { status?: string }) | null> {
  const { data, error } = await supabase().rpc("merchant_get_my_store");
  if (error) throw error;
  return (Array.isArray(data) ? data[0] ?? null : data) as (Store & { status?: string }) | null;
}

export async function fetchStoreProducts(storeId: string) {
  const { data, error } = await supabase()
    .from("merchant_products")
    .select(`${PRODUCT_COLS},review_note`)
    .eq("store_id", storeId)
    .neq("status", "archived")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Product[];
}

export async function fetchStoreOrders(storeId: string) {
  const { data, error } = await supabase()
    .from("merchant_orders")
    .select("*")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as MerchantOrder[];
}

export async function fetchMyOrders(userId: string) {
  const { data, error } = await supabase()
    .from("merchant_orders")
    .select("*")
    .eq("customer_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as MerchantOrder[];
}

const NOTIFY: Record<string, { title: string; body: (t: string) => string }> = {
  confirmed: { title: "تم تأكيد طلبك المحلي", body: (t) => `تم تأكيد طلبك للمنتج «${t}» بنجاح وهو قيد التجهيز الآن.` },
  preparing: { title: "طلبك قيد التجهيز", body: (t) => `بدأ المتجر بتجهيز طلبك للمنتج «${t}».` },
  ready: { title: "طلبك جاهز للتسليم", body: (t) => `طلبك للمنتج «${t}» أصبح جاهزاً للتسليم والتوزيع.` },
  delivered: { title: "تم تسليم طلبك بنجاح", body: (t) => `تم تسليم طلبك للمنتج «${t}». شكراً لتسوقك معنا!` },
};

export async function updateOrderStatus(order: MerchantOrder, next: string) {
  const sb = supabase();
  const { error } = await sb.rpc("merchant_update_order_status", { _order_id: order.id, _next_status: next });
  if (error) throw error;
  const n = NOTIFY[next];
  if (n && order.customer_id) {
    const body = n.body(order.product_title);
    // Same customer notification the website sends; failure must not block the status change.
    await sb
      .from("notifications")
      .insert({ user_id: order.customer_id, title: n.title, body, message: body, kind: "merchant_order", type: "order", href: `/dashboard?order=${order.id}`, is_active: true })
      .then(() => undefined, () => undefined);
  }
}
