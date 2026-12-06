import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Same Supabase project as the السوق الشامل website. Publishable key only (safe in browser code).
export const SUPABASE_URL = "https://wviryamcttjppbodqaal.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_wG1BF08W47Di6SUkDjI3ag_zDT1crpx";

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!client) {
    const isBrowser = typeof window !== "undefined";
    client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: isBrowser, autoRefreshToken: isBrowser, detectSessionInUrl: false },
    });
  }
  return client;
}
