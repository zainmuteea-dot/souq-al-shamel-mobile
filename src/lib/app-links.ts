/** تحويل روابط الموقع (في الإشعارات وشريط الإعلانات) إلى صفحة التطبيق المقابلة. */
export type AppLink = { to: string; search?: Record<string, string> };

const DIRECT = new Set([
  "/", "/stores", "/local", "/international", "/offers", "/cart", "/new-order", "/track", "/pay",
  "/account", "/orders", "/wallet", "/invoices", "/addresses", "/profile", "/coupons",
  "/payment-methods", "/privacy", "/merchant",
]);

const ALIASES: Record<string, string> = {
  "/my-account": "/account",
  "/login": "/account",
  "/dashboard": "/orders",
  "/account/orders": "/orders",
  "/account/wallet": "/wallet",
  "/account/invoices": "/invoices",
  "/account/addresses": "/addresses",
  "/account/profile": "/profile",
  "/deals": "/offers",
  "/exclusive": "/offers",
  "/marketplace": "/local",
};

const SITE_HOSTS = ["alsouq-alshamel.vercel.app", "shamel-shop-and-track.lovable.app"];

export function toAppLink(href?: string | null): AppLink | null {
  if (!href) return null;
  let url: URL;
  try {
    url = new URL(href.trim(), "https://app.local");
  } catch {
    return null;
  }
  if (url.host !== "app.local" && !SITE_HOSTS.includes(url.host)) return null;
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const order = url.searchParams.get("order") ?? url.searchParams.get("code") ?? undefined;

  const track = path.match(/^\/track\/([^/]+)$/);
  if (track) return { to: "/track", search: { order: decodeURIComponent(track[1]!) } };
  if (path === "/track") return order ? { to: "/track", search: { order } } : { to: "/track" };
  if (path === "/pay") return order ? { to: "/pay", search: { order } } : { to: "/orders" };
  if (path.startsWith("/offers/")) return { to: "/offers" };

  const to = ALIASES[path] ?? (DIRECT.has(path) ? path : null);
  return to ? { to } : null;
}
