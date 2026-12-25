import { supabase } from "@/lib/supabase";

/** بطاقات «عروض مختارة» نفسها التي يعرضها الموقع، من جدول storefront_offer_cards. */
export type OfferCard = {
  id: string;
  title: string;
  icon: string | null;
  badge: string | null;
  description: string | null;
  button_label: string | null;
  target_path: string;
  theme: "exclusive" | "deals";
  image_url: string | null;
  bg_color: string | null;
  bg_color_2: string | null;
  text_color: string | null;
  accent_color: string | null;
};

export type OfferProduct = {
  id: string;
  name: string;
  image_url: string | null;
  price: number;
  discount_percent: number;
  brand: string | null;
  description: string | null;
};

const THEME_COLORS = {
  exclusive: { bg_color: "#17130F", bg_color_2: "#050505", text_color: "#D4AF37", accent_color: "#D4AF37" },
  deals: { bg_color: "#EA580C", bg_color_2: "#F5A6BF", text_color: "#7A2140", accent_color: "#FFFFFF" },
} as const;

const HEX = /^#[0-9a-f]{3,8}$/i;
const pick = (value: string | null | undefined, fallback: string) => (value && HEX.test(value) ? value : fallback);

export function cardColors(card: Pick<OfferCard, "theme" | "bg_color" | "bg_color_2" | "text_color" | "accent_color">) {
  const base = THEME_COLORS[card.theme === "exclusive" ? "exclusive" : "deals"];
  return {
    bg: pick(card.bg_color, base.bg_color),
    bg2: pick(card.bg_color_2, base.bg_color_2),
    text: pick(card.text_color, base.text_color),
    accent: pick(card.accent_color, base.accent_color),
  };
}

/** لون نص مقروء فوق لون الشارة. */
export function readableOn(hex: string) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return "#111827";
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#1B1408" : "#FFFFFF";
}

const CARD_COLUMNS = "id,title,icon,badge,description,button_label,target_path,theme,image_url,bg_color,bg_color_2,text_color,accent_color";
const CARD_BASE = "id,title,icon,badge,description,button_label,target_path,theme";

function isMissingColumn(error: { code?: string; message?: string } | null) {
  return Boolean(error && (error.code === "42703" || error.code === "PGRST204" || /column/i.test(error.message ?? "")));
}

function normalizeCard(row: Partial<OfferCard>): OfferCard {
  return {
    id: String(row.id),
    title: row.title ?? "",
    icon: row.icon ?? null,
    badge: row.badge ?? null,
    description: row.description ?? null,
    button_label: row.button_label ?? null,
    target_path: row.target_path ?? "",
    theme: row.theme === "exclusive" ? "exclusive" : "deals",
    image_url: row.image_url ?? null,
    bg_color: row.bg_color ?? null,
    bg_color_2: row.bg_color_2 ?? null,
    text_color: row.text_color ?? null,
    accent_color: row.accent_color ?? null,
  };
}

export async function fetchOfferCards(): Promise<OfferCard[]> {
  const db = supabase();
  const query = (columns: string) =>
    db.from("storefront_offer_cards").select(columns).eq("is_active", true)
      .order("sort_order", { ascending: true }).order("created_at", { ascending: true });
  let { data, error } = await query(CARD_COLUMNS);
  if (isMissingColumn(error)) ({ data, error } = await query(CARD_BASE));
  if (error) throw error;
  return ((data ?? []) as Partial<OfferCard>[]).map(normalizeCard);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** رقم العرض صالح الشكل؟ الرابط الغلط يُعامل كعرض غير موجود بدل خطأ اتصال. */
export function isValidOfferId(cardId: string) {
  return UUID_RE.test(cardId.trim());
}

export async function fetchOfferCard(cardId: string): Promise<OfferCard | null> {
  if (!isValidOfferId(cardId)) return null;
  const db = supabase();
  const query = (columns: string) =>
    db.from("storefront_offer_cards").select(columns).eq("id", cardId).eq("is_active", true).maybeSingle();
  let { data, error } = await query(CARD_COLUMNS);
  if (isMissingColumn(error)) ({ data, error } = await query(CARD_BASE));
  if (error?.code === "22P02") return null; // رقم عرض غير صالح
  if (error) throw error;
  return data ? normalizeCard(data as Partial<OfferCard>) : null;
}

const PRODUCT_COLUMNS = "id,name,image_url,price,discount_percent,brand,description";
const PRODUCT_BASE = "id,name,image_url,price,discount_percent";

function normalizeProducts(rows: unknown[] | null): OfferProduct[] {
  return ((rows ?? []) as Partial<OfferProduct>[]).map((p) => ({
    id: String(p.id),
    name: p.name ?? "",
    image_url: p.image_url ?? null,
    price: Math.max(0, Number(p.price) || 0),
    discount_percent: Math.max(0, Math.min(100, Number(p.discount_percent) || 0)),
    brand: p.brand ?? null,
    description: p.description ?? null,
  }));
}

/**
 * نفس منطق الموقع:
 * - صفحات /offers/<slug> تعرض المنتجات المربوطة بها في offer_page_products.
 * - /exclusive و /deals تعرض منتجات offer_type المطابقة، عدا المربوطة بصفحة مستقلة.
 */
export async function fetchOfferProducts(card: OfferCard): Promise<OfferProduct[]> {
  const db = supabase();
  const byColumns = async (build: (columns: string) => PromiseLike<{ data: unknown[] | null; error: { code?: string; message?: string } | null }>) => {
    let res = await build(PRODUCT_COLUMNS);
    if (isMissingColumn(res.error)) res = await build(PRODUCT_BASE);
    if (res.error) throw res.error;
    return normalizeProducts(res.data);
  };

  if (card.target_path.startsWith("/offers/")) {
    const { data: links, error } = await db.from("offer_page_products").select("product_id").eq("page_id", card.id);
    if (error) throw error;
    const ids = (links ?? []).map((row: { product_id: string | number }) => String(row.product_id));
    if (!ids.length) return [];
    return byColumns((columns) => db.from("products").select(columns).in("id", ids).order("name"));
  }

  const filters = card.target_path === "/exclusive" ? ["exclusive", "both"] : ["deals", "both"];
  const products = await byColumns((columns) => db.from("products").select(columns).in("offer_type", filters).order("name"));
  if (!products.length) return products;
  const { data: pageLinks, error: linksError } = await db
    .from("offer_page_products").select("product_id").in("product_id", products.map((p) => p.id));
  if (linksError) return products;
  const assigned = new Set((pageLinks ?? []).map((row: { product_id: string | number }) => String(row.product_id)));
  return products.filter((p) => !assigned.has(p.id));
}

export function finalPrice(p: OfferProduct) {
  return p.price * (1 - p.discount_percent / 100);
}
