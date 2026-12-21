import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, BellRing, CheckCheck, Loader2, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

type NotificationItem = {
  id: string;
  user_id: string | null;
  title: string;
  body: string | null;
  message?: string | null;
  type?: string | null;
  kind?: string | null;
  href?: string | null;
  created_at: string;
};

function timeAgo(value: string): string {
  const diffMin = Math.floor((Date.now() - new Date(value).getTime()) / 60000);
  if (!Number.isFinite(diffMin)) return "";
  if (diffMin < 1) return "الآن";
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const h = Math.floor(diffMin / 60);
  if (h < 24) return `منذ ${h} س`;
  const d = Math.floor(h / 24);
  if (d < 7) return `منذ ${d} ي`;
  return new Date(value).toLocaleDateString("ar-YE", { month: "short", day: "numeric" });
}

/** روابط إشعارات الموقع تُحوَّل لصفحات التطبيق المقابلة. */
function appPath(href?: string | null): "/orders" | "/track" | "/wallet" | null {
  if (!href) return null;
  if (href.startsWith("/dashboard") || href.startsWith("/orders")) return "/orders";
  if (href.startsWith("/track")) return "/track";
  if (href.startsWith("/wallet") || href.startsWith("/pay")) return "/wallet";
  return null;
}

function chime() {
  try {
    const Ctx =
      window.AudioContext ||
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    /* قد يمنع المتصفح الصوت */
  }
}

/** جرس الإشعارات: يقرأ نفس جدول إشعارات الموقع، مع عدّاد غير المقروء وتنبيه فوري. */
/** variant="dark" للرؤوس الزرقاء (الرئيسية)، و"light" للخلفيات الفاتحة (حسابي). */
export function NotificationBell({ variant = "dark" }: { variant?: "dark" | "light" } = {}) {
  const light = variant === "light";
  const { user, loading: authLoading } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<NotificationItem | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!userId) {
      setItems([]);
      setReadIds(new Set());
      return;
    }
    const sb = supabase();
    let active = true;
    let toastTimer: number | undefined;
    setLoading(true);
    void Promise.all([
      sb
        .from("notifications")
        .select("id, user_id, title, message, body, type, kind, href, created_at")
        .or(`user_id.is.null,user_id.eq.${userId}`)
        .neq("type", "new_payment_submitted")
        .order("created_at", { ascending: false })
        .limit(30),
      sb.from("notification_reads").select("notification_id").eq("user_id", userId),
    ])
      .then(([n, r]) => {
        if (!active) return;
        if (n.data) setItems(n.data as NotificationItem[]);
        if (r.data)
          setReadIds(new Set(r.data.map((x: { notification_id: string }) => x.notification_id)));
      })
      .finally(() => active && setLoading(false));

    const channel = sb
      .channel(`app-bell-${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
        (payload) => {
          const n = payload.new as NotificationItem;
          if (n.user_id && n.user_id !== userId) return;
          if (n.type === "new_payment_submitted") return;
          chime();
          try {
            navigator.vibrate?.([120, 60, 120]);
          } catch {
            /* غير مدعوم */
          }
          setItems((prev) => [n, ...prev.filter((x) => x.id !== n.id)].slice(0, 30));
          setToast(n);
          window.clearTimeout(toastTimer);
          toastTimer = window.setTimeout(() => setToast(null), 6000);
        },
      )
      .subscribe();

    return () => {
      active = false;
      window.clearTimeout(toastTimer);
      void sb.removeChannel(channel);
    };
  }, [userId]);

  const unread = userId ? items.filter((n) => !readIds.has(n.id)) : [];

  const markRead = useCallback(
    async (ids: string[]) => {
      if (!userId || ids.length === 0) return;
      const { error } = await supabase()
        .from("notification_reads")
        .upsert(
          ids.map((id) => ({ notification_id: id, user_id: userId })),
          { onConflict: "notification_id,user_id" },
        );
      if (!error) setReadIds((cur) => new Set([...cur, ...ids]));
    },
    [userId],
  );

  return (
    <div ref={boxRef} className="relative" dir="rtl">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={unread.length ? `الإشعارات، ${unread.length} غير مقروء` : "الإشعارات"}
        aria-expanded={open}
        className={`relative flex size-11 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 ${
          light
            ? "border border-[#cfe0f5] bg-white text-[#FF7A1A] shadow-[0_6px_16px_rgba(11,58,102,0.14)] hover:bg-[#fff4ec] focus-visible:ring-[#FF7A1A]"
            : "border border-white/30 bg-white/15 text-white shadow-[0_4px_12px_rgba(0,0,0,0.25)] hover:bg-white/25 focus-visible:ring-white"
        }`}
      >
        <Bell
          className={`size-[24px] fill-current ${light ? "text-[#FF7A1A]" : "text-white"} ${unread.length ? "animate-[bell-ring_1.8s_ease-in-out_infinite]" : ""}`}
          strokeWidth={1.8}
          aria-hidden="true"
        />
        {unread.length > 0 && (
          <span className={`absolute right-1 top-1 flex min-w-[17px] items-center justify-center rounded-full bg-[#FF5A3C] px-1 text-[10px] font-black leading-[17px] text-white ring-2 ${light ? "ring-white" : "ring-[#0b5689]"}`}>
            {unread.length > 9 ? "9+" : unread.length}
          </span>
        )}
      </button>

      {open && (
        <div className="bot-pop-in fixed inset-x-3 top-[calc(env(safe-area-inset-top,0px)+58px)] z-50 mx-auto max-w-[26rem] overflow-hidden rounded-2xl border border-sky-100 bg-white text-[#0b3a66] shadow-[0_18px_45px_rgba(3,25,60,0.45)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <span className="flex items-center gap-2 font-black">
              <BellRing className="size-4 text-[#FF8940]" /> الإشعارات
            </span>
            <span className="flex items-center gap-1">
              {unread.length > 0 && (
                <button
                  type="button"
                  onClick={() => void markRead(unread.map((n) => n.id))}
                  className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-50"
                >
                  <CheckCheck className="size-3.5" /> تعليم الكل كمقروء
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق"
                className="flex size-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="size-4" />
              </button>
            </span>
          </div>
          <div className="max-h-[60svh] overflow-y-auto">
            {authLoading || loading ? (
              <p className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                <Loader2 className="size-4 animate-spin" /> جارٍ التحميل…
              </p>
            ) : !userId ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm font-bold">سجّل الدخول لعرض إشعاراتك</p>
                <Link
                  to="/account"
                  search={{ login: true }}
                  onClick={() => setOpen(false)}
                  className="mt-3 inline-block rounded-full bg-[#FF8940] px-5 py-2 text-sm font-black text-white"
                >
                  تسجيل الدخول
                </Link>
              </div>
            ) : items.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">لا توجد إشعارات بعد</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((n) => {
                  const isUnread = !readIds.has(n.id);
                  const to = appPath(n.href);
                  const content = (
                    <div className="flex gap-3 px-4 py-3">
                      <span
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${isUnread ? "bg-[#FF8940]" : "bg-transparent"}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-[13.5px] ${isUnread ? "font-black" : "font-bold text-slate-700"}`}
                        >
                          {n.title}
                        </p>
                        {(n.message || n.body) && (
                          <p className="mt-0.5 line-clamp-3 text-[12px] leading-relaxed text-slate-500">
                            {n.message || n.body}
                          </p>
                        )}
                        <p className="mt-1 text-[10.5px] text-slate-400">{timeAgo(n.created_at)}</p>
                      </div>
                    </div>
                  );
                  return (
                    <li key={n.id} className={isUnread ? "bg-sky-50/70" : ""}>
                      {to ? (
                        <Link
                          to={to}
                          onClick={() => {
                            void markRead([n.id]);
                            setOpen(false);
                          }}
                          className="block hover:bg-slate-50"
                        >
                          {content}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void markRead([n.id])}
                          className="block w-full text-right hover:bg-slate-50"
                        >
                          {content}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {toast && !open && (
        <div
          role="alert"
          onClick={() => {
            setOpen(true);
            setToast(null);
          }}
          className="bot-pop-in fixed inset-x-3 top-[calc(env(safe-area-inset-top,0px)+12px)] z-[60] mx-auto flex max-w-[26rem] cursor-pointer items-start gap-2.5 rounded-2xl border border-amber-300/40 bg-gradient-to-l from-[#0B3A66] to-[#124F83] p-3.5 text-white shadow-2xl"
        >
          <Bell className="mt-0.5 size-4 shrink-0 animate-bounce text-amber-300" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-black text-amber-300">{toast.title}</p>
            <p className="mt-0.5 line-clamp-2 text-[11px] text-white/90">
              {toast.message || toast.body || "وصلك تحديث جديد."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
