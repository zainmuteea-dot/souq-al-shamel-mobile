import { useGoBack } from "@/lib/use-go-back";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, User } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader, Screen, SignInPrompt } from "@/components/app-shell";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { fetchMyOrders } from "@/lib/marketplace";
import { resolveOrderTotalYER } from "@/lib/order-total";
import { date, money } from "@/lib/format";
import { pageHead } from "@/lib/meta";
import { orderStatusLabel } from "@/lib/order-status";
import {
  ORDER_FILTERS,
  STATUS_LABEL,
  isOrderFilter,
  orderGroup,
  type OrderFilter,
} from "@/lib/order-filters";
import { cn } from "@/lib/utils";

type OrdersSearch = { status?: OrderFilter };

export const Route = createFileRoute("/orders")({
  head: () => pageHead("طلباتي", "تتبع حالة طلباتك الدولية والمحلية."),
  validateSearch: (s: Record<string, unknown>): OrdersSearch =>
    isOrderFilter(s["status"]) ? { status: s["status"] } : {},
  component: OrdersPage,
});

type Row = {
  id: string;
  kind: "international" | "local";
  title: string;
  status: string;
  amount: number | null;
  currency: string;
  createdAt: string;
  tracking: string | null;
};

async function fetchAllOrders(userId: string): Promise<Row[]> {
  const [intl, local] = await Promise.all([
    supabase()
      .from("orders")
      .select("id, tracking_code, product_name, status, total_cost_yer, notes, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) throw error;
        return (data ?? []) as Array<Record<string, unknown>>;
      }),
    fetchMyOrders(userId),
  ]);
  const rows: Row[] = [
    ...intl.map((o) => ({
      id: String(o["id"]),
      kind: "international" as const,
      title: String(o["product_name"] ?? "طلب متجر دولي"),
      status: String(o["status"] ?? "new"),
      amount: resolveOrderTotalYER(o["total_cost_yer"], (o["notes"] as string | null) ?? null),
      currency: "YER",
      createdAt: String(o["created_at"]),
      tracking: o["tracking_code"] ? String(o["tracking_code"]) : null,
    })),
    ...local.map((o) => ({
      id: o.id,
      kind: "local" as const,
      title: o.product_title,
      status: o.status,
      amount: Number(o.total_amount),
      currency: o.currency ?? "YER",
      createdAt: o.created_at,
      tracking: null,
    })),
  ];
  return rows.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

function OrdersPage() {
  const { status } = Route.useSearch();
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ["my-all-orders", user?.id],
    enabled: !!user,
    refetchInterval: 30000,
    queryFn: () => fetchAllOrders(user?.id ?? ""),
  });
  const list = (data ?? []).filter((o) => !status || orderGroup(o.status) === status);
  const current = ORDER_FILTERS.find((f) => f.key === status);
  const goBack = useGoBack("/account");

  return (
    <>
      <PageHeader
        title="طلباتي"
        subtitle={current ? current.label : "كل طلباتك الدولية والمحلية"}
        action={
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/account" aria-label="حسابي" className="rounded-full bg-white/15 p-2">
              <User className="size-5" />
            </Link>
            <button
              type="button"
              onClick={goBack}
              aria-label="رجوع"
              className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-2 text-sm font-bold"
            >
              رجوع
              <ArrowLeft className="size-5" aria-hidden />
            </button>
          </div>
        }
      />
      <Screen>
        <div className="mb-4 flex flex-wrap justify-center gap-2">
          <Link
            to="/orders"
            search={{}}
            className={cn(
              "whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-bold",
              !status ? "border-primary bg-primary text-primary-foreground" : "bg-card",
            )}
          >
            الكل
          </Link>
          {ORDER_FILTERS.map((f) => (
            <Link
              key={f.key}
              to="/orders"
              search={{ status: f.key }}
              className={cn(
                "whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-bold",
                status === f.key ? "border-primary bg-primary text-primary-foreground" : "bg-card",
              )}
            >
              {f.label}
            </Link>
          ))}
        </div>

        {!user ? (
          <SignInPrompt text="سجّل دخولك لمشاهدة طلباتك" />
        ) : isLoading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">جارٍ التحميل…</p>
        ) : error ? (
          <p className="py-10 text-center text-sm text-destructive">تعذر تحميل الطلبات.</p>
        ) : !list.length ? (
          <div className="py-10 text-center">
            <p className="text-sm text-muted-foreground">
              {current ? `لا توجد طلبات «${current.label}».` : "لا توجد طلبات بعد."}
            </p>
            <Link
              to="/stores"
              className="mt-4 inline-block rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground"
            >
              ابدأ التسوق
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {list.map((o) => (
              <li key={`${o.kind}-${o.id}`} className="rounded-2xl border bg-card p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <p className="truncate font-bold">{o.title}</p>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold",
                      o.status === "cancelled"
                        ? "bg-destructive/10 text-destructive"
                        : "bg-accent text-accent-foreground",
                    )}
                  >
                    {STATUS_LABEL[o.status] ?? orderStatusLabel(o.status)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {o.kind === "international" ? "طلب دولي" : "طلب محلي"}
                  {o.amount ? ` · ${money(o.amount, o.currency)}` : ""} · {date(o.createdAt)}
                </p>
                {o.tracking && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground" dir="ltr">
                      #{o.tracking}
                    </span>
                    <Link
                      to="/track"
                      search={{ order: o.tracking }}
                      className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-primary"
                    >
                      تتبع الشحنة
                    </Link>
                    {orderGroup(o.status) === "unpaid" && (
                      <Link
                        to="/pay"
                        search={{ order: o.tracking }}
                        className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground"
                      >
                        ادفع الآن
                      </Link>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Screen>
    </>
  );
}
