import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Tag } from "lucide-react";
import { PageHeader, Screen } from "@/components/app-shell";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/coupons")({
  head: () => pageHead("كوبونات التخفيض", "كوبونات وعروض السوق الشامل."),
  component: CouponsPage,
});

function CouponsPage() {
  return (
    <>
      <PageHeader
        title="كوبونات التخفيض"
        action={
          <Link to="/account" aria-label="رجوع" className="shrink-0 rounded-full bg-primary-foreground/15 p-2">
            <ArrowRight className="size-5" />
          </Link>
        }
      />
      <Screen>
        <div className="mt-6 rounded-3xl border bg-card p-8 text-center">
          <span className="mx-auto flex size-16 items-center justify-center icon-tile icon-tile-orange rounded-2xl">
            <Tag className="size-8" aria-hidden />
          </span>
          <p className="mt-4 font-display text-lg font-black">لا توجد كوبونات متاحة حاليًا</p>
          <p className="mt-1 text-sm text-muted-foreground">سنخبرك عبر الإشعارات عند توفر كوبونات جديدة.</p>
          <Link to="/stores" className="mt-5 inline-block rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground">
            تصفح العروض والمتاجر
          </Link>
        </div>
      </Screen>
    </>
  );
}
