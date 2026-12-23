import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Bell,
  BellRing,
  CheckCheck,
  ChevronDown,
  CircleCheck,
  CircleX,
  Loader2,
  MapPin,
  Package,
  Wallet,
  X,
} from "lucide-react";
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

const PAGE_SIZE = 15;

type Field = { label: string; value: string; kind: "text" | "code" | "link" | "money" };

const LABELS: Array<[string, string, Field["kind"]]> = [
  ["رابط التتبع", "رابط التتبع", "link"],
  ["تم اعتماد المبلغ بنجاح", "المبلغ المعتمد", "money"],
  ["المتبقي عليكم", "المتبقي عليكم", "money"],
  ["المبلغ", "المبلغ", "money"],
  ["المتجر", "المتجر", "text"],
  ["المرحلة", "المرحلة", "text"],
  ["الحالة", "الحالة", "text"],
  ["رقم الطلب", "رقم الطلب", "code"],
  ["الطلب", "رقم الطلب", "code"],
];
const LABEL_RE = new RegExp(
  `(?<=^|[\\s.،:])(${LABELS.map(([l]) => l).join("|")})\\s*:\\s*`,
  "g",
);
const CODE_RE = /\b(?:SQ|SH|GS)-?[A-Z0-9]{4,}\b/i;

function cleanValue(v: string): string {
  return v.replace(/[\s،]+$/u, "").replace(/(?<!ر\.ي)\.$/u, "").trim();
}

/** يحوّل نص الإشعار الطويل إلى مقدمة وحقول منظمة (المتجر، المرحلة، المبلغ…). */
export function parseNotificationText(text: string): { intro: string; fields: Field[]; code: string | null } {
  const raw = (text || "").replace(/\s+/g, " ").trim();
  const matches = [...raw.matchAll(LABEL_RE)];
  const code = raw.match(CODE_RE)?.[0]?.toUpperCase() ?? null;
  if (matches.length === 0) return { intro: raw, fields: [], code };
  const intro = cleanValue(raw.slice(0, matches[0]!.index));
  const fields: Field[] = [];
  matches.forEach((m, i) => {
    const from = (m.index ?? 0) + m[0].length;
    const to = i + 1 < matches.length ? (matches[i + 1]!.index ?? raw.length) : raw.length;
    const value = cleanValue(raw.slice(from, to));
    const def = LABELS.find(([l]) => l === m[1]);
    if (!value || !def) return;
    fields.push({ label: def[1], value, kind: def[2] });
  });
  return { intro, fields, code };
}

type Tone = { icon: typeof Bell; box: string; accent: string };

function toneOf(n: NotificationItem): Tone {
  const t = `${n.title} ${n.type ?? ""} ${n.kind ?? ""}`;
  if (/رفض|ملغ|فشل|reject|cancel/i.test(t))
    return { icon: CircleX, box: "bg-gradient-to-br from-[#F04438] to-[#C0262D]", accent: "border-r-[#F04438]" };
  if (/اعتماد|نجاح|approved|paid/i.test(t))
    return { icon: CircleCheck, box: "bg-gradient-to-br from-[#16A34A] to-[#0F7A37]", accent: "border-r-[#16A34A]" };
  if (/دفع|محفظ|رصيد|wallet|payment/i.test(t))
    return { icon: Wallet, box: "bg-gradient-to-br from-[#1E6FD9] to-[#0B3A66]", accent: "border-r-[#1E6FD9]" };
  if (/طلب|شحن|order|shipment/i.test(t))
    return { icon: Package, box: "bg-gradient-to-br from-[#FF9A4D] to-[#F26A12]", accent: "border-r-[#FF7A1A]" };
  return { icon: Bell, box: "bg-gradient-to-br from-[#1E6FD9] to-[#0B3A66]", accent: "border-r-[#1E6FD9]" };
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
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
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
        .range(0, PAGE_SIZE - 1),
      sb.from("notification_reads").select("notification_id").eq("user_id", userId),
    ])
      .then(([n, r]) => {
        if (!active) return;
        if (n.data) {
          setItems(n.data as NotificationItem[]);
          setHasMore(n.data.length === PAGE_SIZE);
        }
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
          setItems((prev) => [n, ...prev.filter((x) => x.id !== n.id)]);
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

  const loadMore = useCallback(async () => {
    if (!userId || loadingMore) return;
    setLoadingMore(true);
    try {
      const { data, error } = await supabase()
        .from("notifications")
        .select("id, user_id, title, message, body, type, kind, href, created_at")
        .or(`user_id.is.null,user_id.eq.${userId}`)
        .neq("type", "new_payment_submitted")
        .order("created_at", { ascending: false })
        .range(items.length, items.length + PAGE_SIZE - 1);
      if (error || !data) return;
      setItems((prev) => {
        const seen = new Set(prev.map((x) => x.id));
        return [...prev, ...(data as NotificationItem[]).filter((x) => !seen.has(x.id))];
      });
      setHasMore(data.length === PAGE_SIZE);
    } finally {
      setLoadingMore(false);
    }
  }, [userId, items.length, loadingMore]);

  const toggle = (id: string) =>
    setExpanded((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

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
        <div className="bot-pop-in fixed inset-x-3 top-[calc(env(safe-area-inset-top,0px)+58px)] z-50 mx-auto flex max-h-[78svh] max-w-[26rem] flex-col overflow-hidden rounded-3xl border border-[#cfe0f5] bg-[#F3F8FE] text-[#0B3A66] shadow-[0_18px_45px_rgba(3,25,60,0.45)]">
          <div className="flex items-center justify-between bg-gradient-to-l from-[#0B3A66] to-[#1660A8] px-4 py-3.5 text-white">
            <span className="flex items-center gap-2 text-[15px] font-black">
              <span className="flex size-8 items-center justify-center rounded-xl bg-[#FF7A1A]">
                <BellRing className="size-4 text-white" />
              </span>
              الإشعارات
              {unread.length > 0 && (
                <span className="rounded-full bg-[#FF7A1A] px-2 py-0.5 text-[11px] font-black">
                  {unread.length} جديد
                </span>
              )}
            </span>
            <span className="flex items-center gap-1">
              {unread.length > 0 && (
                <button
                  type="button"
                  onClick={() => void markRead(unread.map((n) => n.id))}
                  className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/25"
                >
                  <CheckCheck className="size-3.5" /> تعليم الكل كمقروء
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق"
                className="flex size-8 items-center justify-center rounded-full text-white/90 hover:bg-white/20"
              >
                <X className="size-4" />
              </button>
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {authLoading || loading ? (
              <p className="flex items-center justify-center gap-2 py-10 text-sm font-bold text-[#5B7290]">
                <Loader2 className="size-4 animate-spin" /> جارٍ التحميل…
              </p>
            ) : !userId ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm font-bold">سجّل الدخول لعرض إشعاراتك</p>
                <Link
                  to="/account"
                  search={{ login: true }}
                  onClick={() => setOpen(false)}
                  className="mt-3 inline-block rounded-full bg-gradient-to-l from-[#FF9A4D] to-[#F26A12] px-5 py-2 text-sm font-black text-white"
                >
                  تسجيل الدخول
                </Link>
              </div>
            ) : items.length === 0 ? (
              <p className="py-10 text-center text-sm font-bold text-[#5B7290]">لا توجد إشعارات بعد</p>
            ) : (
              <>
                <ul className="space-y-2.5">
                  {items.map((n) => {
                    const isUnread = !readIds.has(n.id);
                    const to = appPath(n.href);
                    const tone = toneOf(n);
                    const Icon = tone.icon;
                    const { intro, fields, code } = parseNotificationText(n.message || n.body || "");
                    const isOpen = expanded.has(n.id);
                    const shown = isOpen ? fields : fields.filter((f) => f.kind !== "link").slice(0, 2);
                    const canExpand = fields.length > shown.length || intro.length > 90;
                    const trackLink = fields.find((f) => f.kind === "link");
                    return (
                      <li
                        key={n.id}
                        onClick={() => isUnread && void markRead([n.id])}
                        className={`rounded-2xl border border-[#d7e6f7] border-r-4 bg-white p-3.5 shadow-[0_4px_14px_rgba(11,58,102,0.07)] ${tone.accent} ${isUnread ? "ring-1 ring-[#FFD2B0]" : ""}`}
                      >
                        <div className="flex gap-3">
                          <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${tone.box}`}>
                            <Icon className="size-5 text-white" strokeWidth={2.2} aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-[14.5px] font-black leading-snug text-[#0B3A66]">{n.title}</p>
                              {isUnread && (
                                <span className="mt-1 size-2.5 shrink-0 rounded-full bg-[#FF7A1A]" aria-label="غير مقروء" />
                              )}
                            </div>
                            {intro && (
                              <p className={`mt-1 text-[13px] font-semibold leading-relaxed text-[#2E4A6B] ${isOpen ? "" : "line-clamp-2"}`}>
                                {intro}
                              </p>
                            )}
                            {shown.filter((f) => f.kind !== "link").length > 0 && (
                              <dl className="mt-2 space-y-1.5 rounded-xl bg-[#F3F8FE] p-2.5">
                                {shown
                                  .filter((f) => f.kind !== "link")
                                  .map((f, i) => (
                                    <div key={i} className="flex items-start justify-between gap-3 text-[12.5px]">
                                      <dt className="shrink-0 font-bold text-[#5B7290]">{f.label}</dt>
                                      <dd
                                        className={`text-left font-black ${
                                          f.kind === "money"
                                            ? "text-[#16A34A]"
                                            : f.kind === "code"
                                              ? "rounded-md bg-[#FFF1E6] px-1.5 font-mono text-[#D2580B]"
                                              : "text-[#0B3A66]"
                                        }`}
                                        dir={f.kind === "code" ? "ltr" : undefined}
                                      >
                                        {f.value}
                                      </dd>
                                    </div>
                                  ))}
                              </dl>
                            )}
                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-bold text-[#7A8FA8]">{timeAgo(n.created_at)}</span>
                              <span className="flex-1" />
                              {canExpand && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggle(n.id);
                                  }}
                                  aria-expanded={isOpen}
                                  className="flex items-center gap-1 rounded-full border border-[#cfe0f5] bg-white px-3 py-1 text-[11.5px] font-black text-[#1660A8] hover:bg-[#EEF5FD]"
                                >
                                  {isOpen ? "أقل" : "المزيد"}
                                  <ChevronDown className={`size-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                                </button>
                              )}
                              {(trackLink || code) && /شحن|طلب|تتبع/.test(`${n.title} ${n.message ?? ""} ${n.body ?? ""}`) && code ? (
                                <Link
                                  to="/track"
                                  search={{ order: code }}
                                  onClick={() => {
                                    void markRead([n.id]);
                                    setOpen(false);
                                  }}
                                  className="flex items-center gap-1 rounded-full bg-gradient-to-l from-[#FF9A4D] to-[#F26A12] px-3 py-1 text-[11.5px] font-black text-white shadow-sm"
                                >
                                  <MapPin className="size-3.5" /> تتبع الشحنة
                                </Link>
                              ) : to ? (
                                <Link
                                  to={to}
                                  onClick={() => {
                                    void markRead([n.id]);
                                    setOpen(false);
                                  }}
                                  className="rounded-full bg-gradient-to-l from-[#FF9A4D] to-[#F26A12] px-3 py-1 text-[11.5px] font-black text-white shadow-sm"
                                >
                                  فتح
                                </Link>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {hasMore && (
                  <button
                    type="button"
                    onClick={() => void loadMore()}
                    disabled={loadingMore}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-[#FF9A4D] to-[#F26A12] py-3 text-[14px] font-black text-white shadow-[0_8px_18px_rgba(242,106,18,0.3)] disabled:opacity-70"
                  >
                    {loadingMore ? <Loader2 className="size-4 animate-spin" /> : <ChevronDown className="size-4" />}
                    {loadingMore ? "جارٍ التحميل…" : "عرض المزيد"}
                  </button>
                )}
              </>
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
