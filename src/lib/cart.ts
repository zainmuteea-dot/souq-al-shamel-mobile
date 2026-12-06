import { useCallback, useEffect, useState } from "react";

export type CartItem = {
  productId: string;
  storeId: string;
  storeName: string;
  storeCity: string | null;
  title: string;
  price: number;
  currency: string;
  imagePath: string | null;
  quantity: number;
  stock: number;
};

const KEY = "alsouq_mobile_cart_v1";
const EVENT = "alsouq-cart-change";

function read(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}
function write(items: CartItem[]) {
  window.localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(EVENT));
}

export function addToCart(items: CartItem[], item: CartItem): CartItem[] {
  const existing = items.find((i) => i.productId === item.productId);
  if (!existing) return [...items, { ...item, quantity: Math.min(item.quantity, item.stock) }];
  return items.map((i) =>
    i.productId === item.productId
      ? { ...i, quantity: Math.min(i.quantity + item.quantity, item.stock) }
      : i,
  );
}

export function cartTotals(items: CartItem[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const i of items) totals[i.currency] = (totals[i.currency] ?? 0) + i.price * i.quantity;
  return totals;
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => {
    const sync = () => setItems(read());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const add = useCallback((item: CartItem) => write(addToCart(read(), item)), []);
  const setQty = useCallback((id: string, q: number) => {
    write(
      read()
        .map((i) => (i.productId === id ? { ...i, quantity: Math.max(0, Math.min(q, i.stock)) } : i))
        .filter((i) => i.quantity > 0),
    );
  }, []);
  const remove = useCallback((id: string) => write(read().filter((i) => i.productId !== id)), []);
  return { items, add, setQty, remove };
}
