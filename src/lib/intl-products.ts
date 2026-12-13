import { supabase } from "./supabase";

export type IntlProduct = {
  id: string;
  store: string;
  name: string;
  price: number;
  old_price: number | null;
  currency: "SAR" | "USD" | "YER";
  image_url: string;
  product_url: string;
};

export const INTL_STORE_LABEL: Record<string, string> = {
  shein: "SHEIN",
  aliexpress: "AliExpress",
  amazon: "Amazon",
  noon: "Noon",
  temu: "TEMU",
  ebay: "eBay",
  other: "متجر عالمي",
};

export const INTL_CURRENCY_LABEL: Record<string, string> = { SAR: "ر.س", USD: "$", YER: "ر.ي" };

/** Products the admin adds from /admin/mobile-app on the website. Empty when the table is not there yet. */
export async function fetchIntlProducts(): Promise<IntlProduct[]> {
  const { data, error } = await supabase()
    .from("international_products")
    .select("id,store,name,price,old_price,currency,image_url,product_url")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) return [];
  return (data ?? []).map((r) => ({
    ...(r as IntlProduct),
    price: Number(r.price ?? 0),
    old_price: r.old_price == null ? null : Number(r.old_price),
  }));
}
