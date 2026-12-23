import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { SUPABASE_URL, supabase } from "./supabase";
import { syncCartOwner } from "./cart";
import { AuthFlowError, classifyAuthError } from "./auth-errors";

// offline=true: الجلسة محفوظة على الجهاز لكن تعذر تجديدها بسبب الاتصال؛ نُبقي المستخدم مسجلًا.
type AuthState = { user: User | null; loading: boolean; offline: boolean };
const AuthContext = createContext<AuthState>({ user: null, loading: true, offline: false });

const STORAGE_KEY = `sb-${new URL(SUPABASE_URL).hostname.split(".")[0]}-auth-token`;

/** المستخدم من الجلسة المحفوظة محليًا. Supabase يحذفها عند خروج حقيقي أو جلسة ملغاة، لا عند انقطاع الاتصال. */
export function readStoredUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<Session> | null;
    return raw?.user?.id ? (raw.user as User) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, loading: true, offline: false });
  const [netOffline, setNetOffline] = useState(false);

  useEffect(() => {
    const sb = supabase();
    const apply = (session: Session | null, signedOut: boolean) => {
      if (session?.user) {
        syncCartOwner(session.user.id);
        setState({ user: session.user, loading: false, offline: false });
        return;
      }
      if (signedOut) {
        syncCartOwner(null, true);
        setState({ user: null, loading: false, offline: false });
        return;
      }
      // لا توجد جلسة صالحة الآن: إن بقيت جلسة محفوظة فالسبب الاتصال، فنحافظ على المستخدم.
      const stored = readStoredUser();
      setState({ user: stored, loading: false, offline: !!stored });
    };

    const { data } = sb.auth.onAuthStateChange((event, session) => apply(session, event === "SIGNED_OUT"));
    // getSession يقرأ من الجهاز أولًا (بدل getUser الذي يحتاج الإنترنت وكان يُظهر المستخدم كأنه خرج).
    void sb.auth
      .getSession()
      .then(({ data: d }) => apply(d.session, false))
      .catch(() => apply(null, false));

    const retry = () => {
      setNetOffline(false);
      void sb.auth.getSession().then(({ data: d }) => apply(d.session, false)).catch(() => undefined);
    };
    const goOffline = () => setNetOffline(true);
    setNetOffline(typeof navigator !== "undefined" && !navigator.onLine);
    window.addEventListener("online", retry);
    window.addEventListener("offline", goOffline);
    return () => {
      data.subscription.unsubscribe();
      window.removeEventListener("online", retry);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  const showBanner = !!state.user && (netOffline || state.offline);
  return (
    <AuthContext.Provider value={state}>
      {showBanner ? (
        <div
          role="status"
          className="fixed inset-x-0 top-0 z-[60] bg-amber-500 px-3 pt-[calc(env(safe-area-inset-top)+4px)] pb-1 text-center text-xs font-bold text-white"
        >
          لا يوجد اتصال بالإنترنت — جلستك محفوظة وستتحدث البيانات عند عودة الاتصال.
        </div>
      ) : null}
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

const arabicDigits: Record<string, string> = {
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
  "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4",
  "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
};

/** Matches the website's phone-auth format: a Yemeni 7XXXXXXXX number with +967. */
export function normalizeYemenPhone(identifier: string): string {
  const normalized = identifier.replace(/[٠-٩۰-۹]/g, (digit) => arabicDigits[digit] ?? digit).trim();
  if (!/^[+0-9\s().-]+$/.test(normalized)) {
    throw new Error("أدخل رقم الجوال بالأرقام فقط، مثل 770000000.");
  }
  let digits = normalized.replace(/\D/g, "");
  if (digits.startsWith("00967")) digits = digits.slice(5);
  else if (digits.startsWith("967")) digits = digits.slice(3);
  else if (digits.startsWith("0")) digits = digits.slice(1);
  if (!/^7\d{8}$/.test(digits)) {
    throw new Error("أدخل رقمًا يمنيًا صحيحًا من 9 أرقام يبدأ بـ7، مثل 770000000.");
  }
  return `+967${digits}`;
}

export async function signIn(identifier: string, password: string) {
  const phone = normalizeYemenPhone(identifier);
  if (typeof navigator !== "undefined" && !navigator.onLine) throw new AuthFlowError("network");
  let result;
  try {
    result = await supabase().auth.signInWithPassword({ phone, password });
  } catch (cause) {
    throw new AuthFlowError(classifyAuthError(cause));
  }
  const { data, error } = result;
  if (error) throw new AuthFlowError(classifyAuthError(error));
  if (!data.user) throw new AuthFlowError("other");
  return data.user;
}
