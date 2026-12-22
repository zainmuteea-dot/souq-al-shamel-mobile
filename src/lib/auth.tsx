import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { syncCartOwner } from "./cart";

type AuthState = { user: User | null; loading: boolean };
const AuthContext = createContext<AuthState>({ user: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, loading: true });
  useEffect(() => {
    const sb = supabase();
    const { data } = sb.auth.onAuthStateChange((event, session) => {
      // نمسح السلة فقط عند تسجيل خروج صريح، لا عند ضعف الاتصال.
      if (event === "SIGNED_OUT") syncCartOwner(null, true);
      else if (session?.user) syncCartOwner(session.user.id);
      setState({ user: session?.user ?? null, loading: false });
    });
    void sb.auth.getUser().then(({ data: d }) => setState({ user: d.user ?? null, loading: false }));
    return () => data.subscription.unsubscribe();
  }, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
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
  const { data, error } = await supabase().auth.signInWithPassword({ phone, password });
  if (error || !data.user) throw new Error("رقم الجوال أو كلمة المرور غير صحيحة.");
  return data.user;
}
