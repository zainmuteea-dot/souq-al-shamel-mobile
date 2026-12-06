import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Screen } from "@/components/app-shell";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/merchant")({
  head: () => pageHead("لوحة التاجر", "إدارة منتجات متجرك وطلباتك."),
  component: MerchantPage,
});

function MerchantPage() {
  return (
    <>
      <PageHeader title="لوحة التاجر" />
      <Screen>
        <p className="py-10 text-center text-sm text-muted-foreground">لوحة التاجر قيد الإنشاء.</p>
      </Screen>
    </>
  );
}
