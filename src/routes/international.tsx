import { createFileRoute, Link, useCanGoBack, useRouter } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Globe2, Link2, Truck } from "lucide-react";

const stores = [
  { id: "shein", name: "SHEIN", url: "https://www.shein.com", surface: "#f3f4f6" },
  { id: "noon", name: "Noon", url: "https://www.noon.com", surface: "#feee00" },
  { id: "temu", name: "TEMU", url: "https://www.temu.com", surface: "#fff0e4" },
  { id: "ebay", name: "eBay", url: "https://www.ebay.com", surface: "#f1f6fe" },
  { id: "amazon", name: "Amazon", url: "https://www.amazon.com", surface: "#232f3e" },
  { id: "aliexpress", name: "AliExpress", url: "https://www.aliexpress.com", surface: "#fff0ee" },
] as const;

export const Route = createFileRoute("/international")({
  head: () => ({
    meta: [
      { title: "التجارة الدولية — السوق الشامل" },
      {
        name: "description",
        content: "تسوق من أشهر المتاجر العالمية مثل شي إن وأمازون ونون، ونوصل طلبك إليك.",
      },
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
    <div
      dir="rtl"
      className="min-h-svh bg-[linear-gradient(160deg,#081637,#112e76_54%,#0b1942)] text-white"
    >
      <div className="mx-auto max-w-4xl px-4 pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-[calc(6rem+env(safe-area-inset-bottom,0px))] sm:px-8">
        <header className="relative isolate overflow-hidden rounded-[28px] border border-white/15 bg-[linear-gradient(125deg,#0f287b,#214dc8_65%,#17368d)] px-5 pt-4 pb-7 shadow-[0_24px_55px_-24px_#030b25] sm:px-8 sm:pb-9">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-20 -z-10 size-64 rounded-full border border-white/15 shadow-[inset_0_0_44px_#ff9e2f22,0_0_0_18px_#ffffff0b,0_0_0_38px_#ffffff0a] sm:left-0"
          />
          <div className="mb-5 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-bold text-[#ffcf9e] sm:text-sm">
              <Globe2 className="size-4" aria-hidden="true" />
              السوق الشامل
            </span>
            <BackButton />
          </div>
          <div className="border-s-[3px] border-[#ff931f] ps-3.5 sm:ps-5">
            <h1 className="font-display text-[clamp(1.65rem,6vw,2.65rem)] leading-tight font-black">
              التجارة الدولية
            </h1>
            <p className="mt-2 text-sm font-medium text-[#e4ebff] sm:text-base">
              تسوّق من أشهر المتاجر العالمية
            </p>
          </div>
        </header>

        <main>
          <div className="mt-6 mb-3 flex items-baseline justify-between gap-2 sm:mt-8">
            <h2 className="font-display text-lg font-bold sm:text-xl">المتاجر العالمية</h2>
            <span className="text-sm font-medium text-[#cbd9fc]">
              {stores.length.toLocaleString("ar")} متاجر
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {stores.map(({ id, name, url, surface }) => (
              <a
                key={id}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`تسوق من ${name}، يفتح في تبويب جديد`}
                className="group flex min-w-0 flex-col rounded-[21px] border border-[#d5e2ff] bg-[#f7f9ff] p-2.5 text-[#112753] shadow-[0_8px_20px_#030b2529] transition-colors hover:border-[#ff9a32] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffc074] sm:p-4"
              >
                <div
                  className="mb-2.5 grid h-[68px] place-items-center rounded-[14px] bg-gradient-to-b from-[#eef4ff] to-[#e2ecff] sm:h-[82px]"
                  data-surface={surface}
                >
                  <img
                    src={id === "shein" || id === "aliexpress" ? `/images/icon-${id}.webp` : `/images/home-${id}.webp`}
                    alt=""
                    className="h-[64px] w-auto object-contain sm:h-[78px]"
                    width={252}
                    height={189}
                    loading="eager"
                    decoding="async"
                  />
                </div>
                <h3
                  dir="ltr"
                  className="text-right text-base leading-tight font-extrabold sm:text-xl"
                >
                  {name}
                </h3>
                <p className="mt-1 text-xs text-[#52617c] sm:text-sm">تسوّق عالمي وخيارات متنوعة</p>
                <p className="mt-2 mb-3 flex items-center gap-1.5 text-xs font-bold text-[#25489d]">
                  <Truck className="size-4 shrink-0" aria-hidden="true" />
                  <span>
                    شحن <bdi>7–12</bdi> يوم
                  </span>
                </p>
                <span className="mt-auto flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#ff9229] px-1 py-1.5 text-sm font-extrabold text-[#132550] transition-colors group-hover:bg-[#ffab5b]">
                  تسوق الآن
                  <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>

          <Link
            to="/new-order"
            className="mt-5 flex min-h-14 items-center gap-2.5 rounded-2xl border border-[#ff9d4866] bg-white/5 px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffc074] sm:px-4 sm:text-base"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#ff9229]/15 text-[#ffc17d]">
              <Link2 className="size-[17px]" aria-hidden="true" />
            </span>
            <span>
              عندك رابط منتج؟ <span className="text-[#ffc17d]">اطلبه الآن</span>
            </span>
            <ArrowLeft className="ms-auto size-4 shrink-0 text-[#ffc17d]" aria-hidden="true" />
          </Link>
        </main>
      </div>
    </div>
  );
}

function BackButton() {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const className =
    "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 text-sm font-bold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffc074]";
  const label = (
    <>
      <ArrowRight className="size-4" aria-hidden="true" /> رجوع
    </>
  );

  return canGoBack ? (
    <button type="button" className={className} onClick={() => router.history.back()}>
      {label}
    </button>
  ) : (
    <Link to="/stores" className={className}>
      {label}
    </Link>
  );
}
