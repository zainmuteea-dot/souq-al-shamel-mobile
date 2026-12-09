import { supabase } from "./supabase";

export type CartCustomer = { name: string; phone: string; city: string; address: string };
export const emptyCartCustomer: CartCustomer = { name: "", phone: "", city: "", address: "" };
const fields = ["name", "phone", "city", "address"] as const;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

/** Reads name/phone/city/address from any row shape used by the website (profiles, addresses, orders). */
export function customerFromRecord(value: unknown): CartCustomer {
  const row = record(value);
  const notes = text(row["notes"]);
  return {
    name: text(row["full_name"]) || text(row["customer_name"]) || text(row["name"]),
    phone: text(row["phone"]) || text(row["customer_phone"]),
    city: text(row["customer_city"]) || text(row["city"]),
    address:
      text(row["delivery_address"]) ||
      text(row["address"]) ||
      text(row["details"]) ||
      notes.match(/(?:^|\|)\s*العنوان:\s*([^|]+)/)?.[1]?.trim() ||
      "",
  };
}

/** Each field takes the first non-empty value, in source priority order. */
export function resolveCartCustomer(...sources: CartCustomer[]): CartCustomer {
  const result = { ...emptyCartCustomer };
  for (const field of fields) result[field] = sources.map((s) => s[field].trim()).find(Boolean) ?? "";
  return result;
}

export function readCartCustomer(userId: string): CartCustomer {
  try {
    if (typeof window === "undefined") return { ...emptyCartCustomer };
    return customerFromRecord(JSON.parse(window.localStorage.getItem(`sc_cart_customer:${userId}`) || "null"));
  } catch {
    return { ...emptyCartCustomer };
  }
}

export function saveCartCustomer(userId: string, customer: CartCustomer) {
  try {
    window.localStorage.setItem(`sc_cart_customer:${userId}`, JSON.stringify(customer));
  } catch {
    /* Storage is optional. */
  }
}

export function mergeUntouchedCustomer(
  current: CartCustomer,
  incoming: CartCustomer,
  edited: ReadonlySet<keyof CartCustomer>,
): CartCustomer {
  const result = { ...current };
  for (const field of fields) if (!edited.has(field) && incoming[field]) result[field] = incoming[field];
  return result;
}

/** Same sources as the website cart: profile, saved address, latest orders, local cache, account metadata. */
export async function loadCartCustomer(userId: string): Promise<CartCustomer> {
  const sb = supabase();
  const {
    data: { user },
    error,
  } = await sb.auth.getUser();
  if (error || user?.id !== userId) return { ...emptyCartCustomer };
  const safe = async <T,>(p: PromiseLike<{ data: T | null }>) => {
    try {
      return (await p).data;
    } catch {
      return null;
    }
  };
  const [profile, addresses, merchantOrders, orders] = await Promise.all([
    safe(sb.from("profiles").select("*").eq("id", userId).maybeSingle()),
    safe(sb.from("addresses").select("city, details, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(1)),
    safe(
      sb
        .from("merchant_orders")
        .select("customer_name, customer_phone, customer_city, delivery_address, created_at")
        .eq("customer_id", userId)
        .order("created_at", { ascending: false })
        .limit(1),
    ),
    safe(sb.from("orders").select("customer_name, phone, notes, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(1)),
  ]);
  const latest = [...((merchantOrders as { created_at: string }[] | null) ?? []), ...((orders as { created_at: string }[] | null) ?? [])].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
  );
  const authPhone = user?.phone ? (user.phone.startsWith("+") ? user.phone : `+${user.phone}`) : "";
  return resolveCartCustomer(
    customerFromRecord(profile),
    customerFromRecord((addresses as unknown[] | null)?.[0]),
    ...latest.map(customerFromRecord),
    readCartCustomer(userId),
    customerFromRecord({ ...user?.user_metadata, phone: authPhone || user?.user_metadata?.["phone"] }),
  );
}
