import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Box, Link2, Send, ShoppingBasket, ShoppingCart, Sun, Tag, type LucideIcon } from "lucide-react";
import { PageHeader, Screen } from "@/components/app-shell";

const ORDER_URL = "https://alsouq-alshamel.vercel.app/new-order";

type GlobalStore = { id: string; name: string; url: string; from: string; to: string; ink?: string; Icon: LucideIcon };

const STORES: GlobalStore[] = [
  { id: "shein", name: "SHEIN", url: "https://www.shein.com", from: "#2B2B2B", to: "#000000", Icon: ShoppingBasket },
  { id: "noon", name: "Noon", url: "https://www.noon.com", from: "#FEEE00", to: "#E7B400", ink: "#2A2100", Icon: Sun },
  { id: "temu", name: "TEMU", url: "https://www.temu.com", from: "#FF8A1E", to: "#E25C00", Icon: Box },
  { id: "ebay", name: "eBay", url: "https://www.ebay.com", from: "#1E7CE8", to: "#0049A6", Icon: Tag },
  { id: "amazon", name: "Amazon", url: "https://www.amazon.com", from: "#2B3A4E", to: "#131A22", Icon: ShoppingCart },
  { id: "aliexpress", name: "AliExpress", url: "https://www.aliexpress.com", from: "#FF3A1A", to: "#C21400", Icon: Send },
];

export const Route = createFileRoute("/international")({
  head: () => ({
    meta: [
      { title: "التجارة الدولية — السوق الشامل" },
      { name: "description", content: "تسوق من أشهر المتاجر العالمية مثل شي إن وأمازون ونون، ونوصل طلبك إليك." },
      { property: "og:title", content: "التجارة الدولية — السوق الشامل" },
      { property: "og:description", content: "تسوق من أشهر المتاجر العالمية ونوصل طلبك إليك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InternationalStores,
});

function InternationalStores() {
  return (
    <>
      <PageHeader
        title="التجارة الدولية"
        subtitle="تسوق من أشهر المتاجر العالمية"
        action={
          <Link to="/stores" aria-label="رجوع" className="shrink-0 rounded-full bg-primary-foreground/15 p-2">
            <ArrowRight className="size-5" />
          </Link>
        }
      />
      <Screen>
        <div className="grid grid-cols-2 gap-3">
          {STORES.map(({ id, name, url, from, to, ink, Icon }) => (
            <a
              key={id}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`تسوق من ${name}، يفتح في تبويب جديد`}
              className="flex flex-col rounded-2xl border bg-card p-3 shadow-[0_4px_14px_rgba(20,35,60,0.08)]"
            >
              <div className="flex items-start gap-2">
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl shadow-sm"
                  style={{ background: `linear-gradient(135deg, ${from}, ${to})`, color: ink ?? "#fff" }}
                  aria-hidden="true"
                >
                  <Icon className="size-5" strokeWidth={2} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black text-[#14243D]" dir="ltr" style={{ textAlign: "right" }}>{name}</p>
                  <p className="text-[11px] leading-snug text-muted-foreground">تسوق عالمي وخيارات متنوعة</p>
                  <p className="text-[11px] font-bold text-emerald-700">شحن 7–12 يوم</p>
                </div>
              </div>
              <span className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-[#0F3A66] py-2 text-xs font-black text-white">
                تسوق الآن
                <ArrowLeft className="size-4" aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>

        <a
          href={ORDER_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 flex items-center justify-center gap-2 rounded-xl border bg-card p-3 text-sm font-bold text-primary"
        >
          <Link2 className="size-4" aria-hidden="true" />
          عندك رابط منتج؟ اطلبه الآن
        </a>
      </Screen>
    </>
  );
}
