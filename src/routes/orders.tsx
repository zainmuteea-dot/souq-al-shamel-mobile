import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader, Screen, SignInPrompt } from "@/components/app-shell";
import { useAuth } from "@/lib/auth";
import { fetchMyOrders } from "@/lib/marketplace";
import { ORDER_STATUS_LABEL, ORDER_STEPS, date, money } from "@/lib/format";
import { pageHead } from "@/lib/meta";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/orders")({
  head: () => pageHead("طلباتي", "تتبع حالة طلباتك من المتاجر."),
  component: OrdersPage,
});

function OrdersPage() {
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ["my-orders", user?.id],
    enabled: !!user,
    refetchInterval: 30000,
    queryFn: () => fetchMyOrders(user?.id ?? ""),
  });
  return (
    <>
      <PageHeader title="طلباتي" subtitle="تتبع طلباتك لحظة بلحظة" />
      <Screen>
        {!user ? (
          <SignInPrompt text="سجّل دخولك لمشاهدة طلباتك" />
        ) : isLoading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">جارٍ التحميل…</p>
        ) : error ? (
          <p className="py-10 text-center text-sm text-destructive">تعذر تحميل الطلبات.</p>
        ) : !data?.length ? (
          <p className="py-10 text-center text-sm text-muted-foreground">لا توجد طلبات بعد.</p>
        ) : (
          <ul className="space-y-3">
            {data.map((o) => {
              const step = ORDER_STEPS.indexOf(o.status as (typeof ORDER_STEPS)[number]);
              return (
                <li key={o.id} className="rounded-2xl border bg-card p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <p className="truncate font-bold">{o.product_title}</p>
                    <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold", o.status === "cancelled" ? "bg-destructive/10 text-destructive" : "bg-accent text-accent-foreground")}>
                      {ORDER_STATUS_LABEL[o.status] ?? o.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {o.quantity} × · {money(Number(o.total_amount), o.currency ?? "YER")} · {date(o.created_at)}
                  </p>
                  {o.status !== "cancelled" && (
                    <ol className="mt-3 grid grid-cols-5 gap-1" aria-label="مراحل الطلب">
                      {ORDER_STEPS.map((s, i) => (
                        <li key={s} className="text-center">
                          <div className={cn("h-1.5 rounded-full", i <= step ? "bg-primary" : "bg-muted")} />
                          <span className={cn("mt-1 block text-[10px]", i <= step ? "font-bold text-foreground" : "text-muted-foreground")}>{ORDER_STATUS_LABEL[s]}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Screen>
    </>
  );
}
