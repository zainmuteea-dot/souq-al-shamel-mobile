import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./auth";
import { fetchMyStore } from "./marketplace";
import { classifyAuthError } from "./auth-errors";

// حساب التاجر في قاعدة الموقع = حساب يملك متجرًا في merchant_stores (owner_id) عبر merchant_get_my_store.
export type MerchantAccess =
  | { status: "loading" }
  | { status: "signed_out" }
  | { status: "not_merchant" }
  | { status: "suspended"; store: NonNullable<Awaited<ReturnType<typeof fetchMyStore>>> }
  | { status: "active"; store: NonNullable<Awaited<ReturnType<typeof fetchMyStore>>> }
  | { status: "error"; network: boolean; retry: () => void };

export function merchantStatusOf(store: Awaited<ReturnType<typeof fetchMyStore>>): "not_merchant" | "suspended" | "active" {
  if (!store?.id) return "not_merchant";
  return !store.status || store.status === "active" ? "active" : "suspended";
}

export function useMerchantAccess(): MerchantAccess {
  const { user, loading } = useAuth();
  const q = useQuery({
    queryKey: ["merchant-my-store", user?.id],
    enabled: !!user,
    queryFn: fetchMyStore,
    retry: 1,
  });
  if (loading) return { status: "loading" };
  if (!user) return { status: "signed_out" };
  if (q.isLoading) return { status: "loading" };
  if (q.error) return { status: "error", network: classifyAuthError(q.error) === "network", retry: () => void q.refetch() };
  const s = merchantStatusOf(q.data ?? null);
  if (s === "not_merchant") return { status: "not_merchant" };
  return { status: s, store: q.data! };
}
