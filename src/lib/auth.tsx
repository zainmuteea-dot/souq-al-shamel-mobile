import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type AuthState = { user: User | null; loading: boolean };
const AuthContext = createContext<AuthState>({ user: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, loading: true });
  useEffect(() => {
    const sb = supabase();
    const { data } = sb.auth.onAuthStateChange((_e, session) => {
      setState({ user: session?.user ?? null, loading: false });
    });
    void sb.auth.getUser().then(({ data: d }) => setState({ user: d.user ?? null, loading: false }));
    return () => data.subscription.unsubscribe();
  }, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/** Website accepts a phone number or an email; phones map to synthetic emails. */
export function loginCandidates(identifier: string): string[] {
  const id = identifier.trim();
  if (id.includes("@")) return [id];
  const phone = id.replace(/\s+/g, "");
  return [`${phone}@alsouq.local`, `${phone}@alsouk.local`];
}

export async function signIn(identifier: string, password: string) {
  let lastError: unknown = null;
  for (const email of loginCandidates(identifier)) {
    const { data, error } = await supabase().auth.signInWithPassword({ email, password });
    if (!error && data.user) return data.user;
    lastError = error;
  }
  throw lastError ?? new Error("login failed");
}
