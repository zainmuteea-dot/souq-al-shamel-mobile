import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Megaphone } from "lucide-react";
import { supabase } from "@/lib/supabase";

type TickerRow = {
  id: string;
  message: string;
  badge: string | null;
  href: string | null;
  sort_order: number | null;
  starts_at: string | null;
  ends_at: string | null;
};

// روابط الموقع التي لها صفحة مختلفة في التطبيق
const HREF_MAP: Record<string, string> = { "/my-account": "/account", "/dashboard": "/" };
const APP_ROUTES = ["/new-order", "/track", "/pay", "/account", "/stores", "/local", "/international", "/cart", "/orders", "/"];

function appHref(href: string | null): string | null {
  if (!href) return null;
  const mapped = HREF_MAP[href] ?? href;
  return APP_ROUTES.includes(mapped) ? mapped : null;
}

function isActiveNow(row: TickerRow, now: number) {
  const s = row.starts_at ? Date.parse(row.starts_at) : null;
  const e = row.ends_at ? Date.parse(row.ends_at) : null;
  return (s === null || s <= now) && (e === null || e > now);
}

/** شريط إعلانات متحرك يقرأ رسائل site_ticker_messages النشطة من لوحة الموقع. */
export function HomeTicker() {
  const [rows, setRows] = useState<TickerRow[]>([]);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const { data, error } = await supabase()
        .from("site_ticker_messages")
        .select("id,message,badge,href,sort_order,starts_at,ends_at")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (!alive || error) return;
      const now = Date.now();
      setRows(((data ?? []) as TickerRow[]).filter((r) => r.message?.trim() && isActiveNow(r, now)));
    };
    void load();
    const t = window.setInterval(() => void load(), 60_000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, []);

  if (rows.length === 0) return null;

  const items = rows.map((r) => {
    const to = appHref(r.href);
    const body = (
      <span dir="rtl" className="flex shrink-0 items-center gap-2 px-5 text-[13px] font-bold text-white">
        {r.badge && (
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-black text-[#c25400]">{r.badge}</span>
        )}
        <span className="whitespace-nowrap">{r.message}</span>
        <span aria-hidden className="text-white/70">•</span>
      </span>
    );
    return { id: r.id, to, body };
  });

  const renderSet = (copy: number) =>
    items.map(({ id, to, body }) =>
      to ? (
        <Link key={`${copy}-${id}`} to={to} tabIndex={copy ? -1 : 0} className="shrink-0">
          {body}
        </Link>
      ) : (
        <span key={`${copy}-${id}`} className="shrink-0">{body}</span>
      ),
    );

  const duration = Math.max(18, rows.reduce((n, r) => n + r.message.length, 0) * 0.28);

  return (
    <div
      role="region"
      aria-label="إعلانات السوق الشامل"
      className="mx-4 mt-3 flex items-center overflow-hidden rounded-full bg-gradient-to-l from-[#FF8A1F] to-[#F26B0F] shadow-[0_4px_14px_rgba(242,107,15,0.35)]"
    >
      <span className="z-10 flex h-8 shrink-0 items-center bg-[#d95c08] px-3 text-white">
        <Megaphone className="size-4" aria-hidden />
      </span>
      <div dir="ltr" className="ticker-mask relative h-8 flex-1 overflow-hidden">
        <div className="ticker-track flex h-full w-max items-center" style={{ animationDuration: `${duration}s` }}>
          <div className="flex items-center">{renderSet(0)}</div>
          <div className="flex items-center" aria-hidden>{renderSet(1)}</div>
        </div>
      </div>
    </div>
  );
}
