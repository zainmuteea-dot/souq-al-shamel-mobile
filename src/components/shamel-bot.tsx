import { useEffect, useRef, useState } from "react";
import { Bot, Loader2, RotateCcw, Send, X } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Msg = { from: "bot" | "user" | "staff"; text: string };
type ChatSession = { conversationId: string; accessToken: string };
type StoredChatMessage = {
  id: string;
  sender_type: "visitor" | "bot" | "staff";
  body: string;
  created_at: string;
};

const replies: { match: RegExp; text: string }[] = [
  {
    match: /سلام|مرحبا|اهلا|أهلا|هلا|هاي/,
    text: "هلا والله! أنا شامِل بوت 🤖 أسعى لخدمتك أكثر من عامل التوصيل نفسه!",
  },
  {
    match: /سعر|اسعار|أسعار|تكلفة|غالي|رخيص/,
    text: "أسعارنا؟ أرخص من قهوة الصباح.. تقريبًا 😄 أرسل رابط المنتج ونحسبها لك بالريال أو الدولار!",
  },
  {
    match: /شحن|توصيل|يوصل|وصل/,
    text: "الشحن عندنا أسرع من انتشار الأخبار في القرية 🚚 نوصل لكل المحافظات حتى باب بيتك!",
  },
  {
    match: /متجر|متاجر|امازون|أمازون|شي ان|شيإن|علي اكسبرس|ترينديول|تيمو/,
    text: "AliExpress وAmazon وSHEIN وTrendyol وTEMU... كلهم أصحابي، أطلب منهم وهم ما يردون عليّ إلا بالخصومات 😎",
  },
  {
    match: /طلب|اطلب|اشتري|شراء/,
    text: "بسيطة! انسخ رابط المنتج، اضغط «أرسل الرابط» في الرئيسية، وخلك مرتاح.. إحنا نشتري ونشحن وأنت تشرب شاهي ☕",
  },
  {
    match: /تتبع|شحنة|طلبي|وين/,
    text: "شحنتك؟ اضغط «تابع الطلب» في الرئيسية وحط رقمها.. وإذا تأخرت لا تزعل، هي تتمشى في الطريق 🐢",
  },
  {
    match: /ضحك|نكتة|اضحكني/,
    text: "نكتة؟ قالوا للعميل: شحنتك وصلت! قال: مستحيل، أنا لسه ما طلبت! 😂 مع السوق الشامل السرعة تسبق الخيال",
  },
  {
    match: /شكرا|مشكور|يعطيك/,
    text: "العفو! خدمتك شرف لي.. وأنا بوت ما آخذ إكرامية، بس دعوة حلوة تكفي 🙏",
  },
  {
    match: /مين|من انت|من أنت|بوت|روبوت/,
    text: "أنا شامِل بوت، موظف الشهر كل شهر (لأني الموظف الوحيد 🤖). أعرف كل شي عن السوق الشامل!",
  },
];
const fallback = [
  "سؤال حلو! بس أنا متخصص بس في السوق الشامل.. جرب تسألني عن الأسعار أو الشحن 😅",
  "هممم.. دعني أفكر.. طيب فكرت، ما فهمت 😂 اسألني عن المتاجر أو الطلب!",
  "هذا خارج تغطيتي، أنا أغطي بس السوق الشامل.. زي الشبكة تمامًا 📶",
];

// نفس مفتاح وجلسة محادثة الموقع، فتصل الرسائل لصندوق محادثات الإدارة نفسه.
const CHAT_STORAGE_KEY = "alsouk_chat_session_v2";
const CHAT_WELCOME = "أهلاً! أنا شامِل بوت 🤖 اسألني عن السوق الشامل أو اترك رسالتك لفريق الدعم.";
export const BOT_GREETING = "مرحباً بك! كيف يمكنني مساعدتك اليوم؟";

function readChatSession(): ChatSession | null {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(CHAT_STORAGE_KEY) ?? "null");
    if (
      parsed &&
      typeof parsed === "object" &&
      "conversationId" in parsed &&
      "accessToken" in parsed &&
      typeof parsed.conversationId === "string" &&
      typeof parsed.accessToken === "string"
    ) {
      return { conversationId: parsed.conversationId, accessToken: parsed.accessToken };
    }
  } catch {
    /* جلسة غير صالحة */
  }
  return null;
}

function createAccessToken(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0"));
  return `${h.slice(0, 4).join("")}-${h.slice(4, 6).join("")}-${h.slice(6, 8).join("")}-${h.slice(8, 10).join("")}-${h.slice(10).join("")}`;
}

const toMsgs = (rows: StoredChatMessage[]): Msg[] => [
  { from: "bot", text: CHAT_WELCOME },
  ...rows.map((r): Msg => ({
    from: r.sender_type === "visitor" ? "user" : r.sender_type,
    text: r.body,
  })),
];

/** شخصية الروبوت الزرقاء، نفس رسمة الموقع. */
export function BlueRobotMascot({
  size = 44,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size * 1.15}
      viewBox="0 0 100 115"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`blue-robot-character ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="robotBlueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>

        <linearGradient id="headBevelGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#075985" />
        </linearGradient>

        <linearGradient id="screenGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#081528" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>

        <filter id="eyeGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      <g className="robot-antenna-group">
        <line
          x1="50"
          y1="20"
          x2="50"
          y2="9"
          stroke="#0284c7"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle
          cx="50"
          cy="7"
          r="5"
          fill="#38bdf8"
          stroke="#bae6fd"
          strokeWidth="1.5"
          className="robot-beacon"
        />
      </g>

      <g className="robot-arms">
        <path
          d="M26 64 L14 74 L8 98"
          stroke="url(#robotBlueGrad)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="robot-arm-left"
        />
        <path
          d="M74 64 L86 74 L92 98"
          stroke="url(#robotBlueGrad)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="robot-arm-right"
        />
      </g>

      <g className="robot-body">
        <path
          d="M32 60 H68 L64 100 H36 Z"
          fill="url(#robotBlueGrad)"
          stroke="#075985"
          strokeWidth="2"
        />
        <line x1="42" y1="61" x2="40" y2="99" stroke="#7dd3fc" strokeWidth="3" opacity="0.85" />
        <line x1="50" y1="61" x2="50" y2="99" stroke="#bae6fd" strokeWidth="4" opacity="0.95" />
        <line x1="58" y1="61" x2="60" y2="99" stroke="#7dd3fc" strokeWidth="3" opacity="0.85" />
      </g>

      <g className="robot-head-group">
        <rect x="16" y="32" width="5" height="12" rx="2.5" fill="#0284c7" />
        <rect x="79" y="32" width="5" height="12" rx="2.5" fill="#0284c7" />

        <rect
          x="19"
          y="18"
          width="62"
          height="40"
          rx="12"
          fill="url(#headBevelGrad)"
          stroke="#38bdf8"
          strokeWidth="1.5"
        />

        <rect
          x="25"
          y="23"
          width="50"
          height="30"
          rx="8"
          fill="url(#screenGrad)"
          stroke="#0369a1"
          strokeWidth="1"
        />

        <g className="robot-face-expressions" filter="url(#eyeGlow)">
          <circle cx="39" cy="35" r="5" fill="#ffffff" className="robot-eye" />
          <circle cx="61" cy="35" r="5" fill="#ffffff" className="robot-eye" />
          <path d="M44 42 Q50 49 56 42 Q50 47 44 42 Z" fill="#ffffff" className="robot-smile" />
        </g>
      </g>
    </svg>
  );
}

/**
 * زر الروبوت في رأس الرئيسية: الضغط يُظهر فقاعة الترحيب مع الروبوت،
 * والضغط على الفقاعة يفتح المحادثة المرتبطة بصندوق محادثات الموقع.
 */
export function ShamelBotButton() {
  const [stage, setStage] = useState<"closed" | "greeting" | "chat">("closed");
  return (
    <>
      <button
        type="button"
        onClick={() => setStage((s) => (s === "closed" ? "greeting" : "closed"))}
        aria-label="شامِل بوت - المساعد"
        aria-expanded={stage !== "closed"}
        className="relative flex size-11 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white shadow-[0_4px_12px_rgba(0,0,0,0.25)] transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <Bot className="size-[26px]" strokeWidth={2.2} aria-hidden="true" />
        <span
          className="absolute -right-0.5 -top-0.5 flex size-[13px] items-center justify-center rounded-full bg-[#FF8940] ring-2 ring-[#0b5689] text-[9px] font-black leading-none text-[#123b62]"
          aria-hidden="true"
        >
          +
        </span>
      </button>
      {stage === "greeting" && (
        <div
          className="fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+58px)] z-50 mx-auto flex max-w-md justify-start px-3"
          dir="rtl"
        >
          <div className="bot-pop-in flex items-center gap-1">
            <button
              type="button"
              onClick={() => setStage("chat")}
              className="rounded-2xl rounded-tl-sm border border-sky-100 bg-white px-4 py-3 text-right text-[14px] font-bold text-[#0b3a66] shadow-[0_10px_30px_rgba(3,25,60,0.35)]"
            >
              {BOT_GREETING}
              <span className="mt-1 block text-[11px] font-semibold text-sky-600">
                اضغط لبدء المحادثة
              </span>
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setStage("chat")}
                aria-label="افتح المحادثة"
                className="bot-float block"
              >
                <BlueRobotMascot size={58} />
              </button>
              <button
                type="button"
                onClick={() => setStage("closed")}
                aria-label="إغلاق"
                className="absolute -left-1 -top-1 flex size-6 items-center justify-center rounded-full border border-sky-100 bg-white text-[#0b3a66] shadow"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
      {stage === "chat" && <ShamelBotChat onClose={() => setStage("closed")} />}
    </>
  );
}

export function ShamelBotChat({ onClose }: { onClose: () => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([{ from: "bot", text: CHAT_WELCOME }]);
  const [text, setText] = useState("");
  const [session, setSession] = useState<ChatSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const db = supabase();

  useEffect(() => {
    let cancelled = false;
    setError("");
    (async () => {
      try {
        let saved = readChatSession();
        if (!saved) {
          const accessToken = createAccessToken();
          const { data, error: e } = await db.rpc("chat_create_conversation", {
            _access_token: accessToken,
          });
          if (e) throw e;
          if (typeof data !== "string" || !data) throw new Error("no conversation");
          saved = { conversationId: data, accessToken };
          window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(saved));
        }
        if (!cancelled) setSession(saved);
      } catch {
        if (!cancelled) setError("تعذر بدء المحادثة. تحقق من الاتصال وأعد المحاولة.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt, db]);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    const load = async () => {
      const { data, error: e } = await db.rpc("chat_get_messages", {
        _conversation_id: session.conversationId,
        _access_token: session.accessToken,
      });
      if (cancelled) return;
      if (e) {
        setError("تعذر تحميل الرسائل. أعد المحاولة أو ابدأ محادثة جديدة.");
        return;
      }
      setError("");
      setMsgs(toMsgs((data ?? []) as StoredChatMessage[]));
    };
    void load();
    const t = window.setInterval(load, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(t);
    };
  }, [session, db]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs]);

  const send = async () => {
    const q = text.trim();
    if (!q || q.length > 1000 || !session || busy) return;
    setBusy(true);
    setError("");
    const answer =
      replies.find((r) => r.match.test(q))?.text ??
      fallback[Math.floor(Math.random() * fallback.length)] ??
      fallback[0]!;
    try {
      const { error: e } = await db.rpc("chat_send_visitor_message", {
        _conversation_id: session.conversationId,
        _access_token: session.accessToken,
        _body: q,
        _bot_reply: answer,
      });
      if (e) throw e;
      setText("");
      const { data } = await db.rpc("chat_get_messages", {
        _conversation_id: session.conversationId,
        _access_token: session.accessToken,
      });
      if (data) setMsgs(toMsgs(data as StoredChatMessage[]));
    } catch {
      setError("لم تُرسل الرسالة. تحقق من الاتصال وحاول مجددًا.");
    } finally {
      setBusy(false);
    }
  };

  const newConversation = () => {
    try {
      window.localStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      /* تجاهل */
    }
    setSession(null);
    setMsgs([{ from: "bot", text: CHAT_WELCOME }]);
    setAttempt((a) => a + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#04122b]/60 backdrop-blur-[2px]"
      dir="rtl"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="محادثة شامِل بوت"
        onClick={(e) => e.stopPropagation()}
        className="bot-pop-in flex h-[78svh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-white/15 bg-[linear-gradient(180deg,#0b4a7a,#0d2550)] text-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <span className="flex items-center gap-2 font-black text-sky-100">
            <BlueRobotMascot size={30} />
            شامِل بوت
          </span>
          <span className="flex items-center gap-1">
            <button
              type="button"
              onClick={newConversation}
              aria-label="محادثة جديدة"
              title="محادثة جديدة"
              className="flex size-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10"
            >
              <RotateCcw className="size-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المحادثة"
              className="flex size-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10"
            >
              <X className="size-5" />
            </button>
          </span>
        </div>
        <div
          ref={listRef}
          className="flex-1 space-y-2 overflow-y-auto px-4 py-4"
          aria-live="polite"
        >
          {!session && !error && (
            <p className="flex items-center gap-2 text-xs text-sky-100/80" role="status">
              <Loader2 className="size-3.5 animate-spin" /> جارٍ الاتصال بالدعم…
            </p>
          )}
          {msgs.map((m, i) => (
            <div
              key={`${m.from}-${i}`}
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
                m.from === "user"
                  ? "mr-auto rounded-bl-sm bg-[#FF8940] text-white"
                  : m.from === "staff"
                    ? "rounded-br-sm border border-emerald-300/40 bg-emerald-500/15 text-emerald-50"
                    : "rounded-br-sm bg-white text-[#0b3a66]"
              }`}
            >
              {m.from === "staff" && (
                <span className="mb-0.5 block text-[10px] font-black text-emerald-200">
                  فريق الدعم
                </span>
              )}
              {m.text}
            </div>
          ))}
        </div>
        {error && (
          <div
            className="flex items-center justify-between gap-2 px-4 pb-2 text-xs text-red-200"
            role="alert"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setAttempt((a) => a + 1)}
              className="rounded-full bg-white/10 px-3 py-1 font-bold text-white"
            >
              إعادة المحاولة
            </button>
          </div>
        )}
        <form
          className="flex items-center gap-2 border-t border-white/10 px-3 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+12px)]"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1000}
            disabled={!session || busy}
            placeholder={
              session ? "اسألني عن المتاجر، الشحن، أو اكتب للدعم…" : "جارٍ تجهيز المحادثة…"
            }
            aria-label="رسالتك للروبوت"
            className="h-11 flex-1 rounded-full border border-white/15 bg-white/10 px-4 text-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-sky-300"
          />
          <button
            type="submit"
            aria-label="إرسال"
            disabled={!session || busy || !text.trim()}
            className="flex size-11 items-center justify-center rounded-full bg-[#FF8940] text-white disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4 -scale-x-100" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
