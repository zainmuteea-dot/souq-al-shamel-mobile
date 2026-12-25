import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { SearchX } from "lucide-react";

import appCss from "../styles.css?url";
import { AuthProvider } from "../lib/auth";
import { applySavedTheme } from "../lib/theme";
import { BottomNav } from "../components/app-shell";
import { Toaster } from "../components/ui/sonner";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div dir="rtl" className="flex min-h-screen items-center justify-center bg-background px-5 pb-24">
      <div className="w-full max-w-md rounded-[28px] border border-brand-blue/15 bg-card p-7 text-center shadow-[0_12px_28px_rgba(5,20,60,0.10)]">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-gradient-to-b from-[#FF9A3D] to-[#F57C12] text-white shadow-lg shadow-brand-orange/25">
          <SearchX className="size-8" aria-hidden />
        </div>
        <p className="mt-5 font-display text-6xl font-black text-brand-navy">404</p>
        <h1 className="mt-3 font-display text-2xl font-black text-brand-navy">الصفحة غير موجودة</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          الرابط الذي فتحته غير صحيح أو أن الصفحة نُقلت. ارجع للرئيسية أو تصفح المتاجر.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Link
            to="/"
            className="rounded-2xl bg-gradient-to-b from-[#FF9A3D] to-[#F57C12] px-4 py-3 text-sm font-black text-white shadow-md shadow-brand-orange/20"
          >
            الرئيسية
          </Link>
          <Link
            to="/stores"
            className="rounded-2xl border border-brand-blue/30 bg-white px-4 py-3 text-sm font-black text-brand-navy"
          >
            المتاجر
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#8b4a2e" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { title: "السوق الشامل — تطبيق الجوال" },
      { name: "description", content: "تسوق من متاجر السوق الشامل، تابع طلباتك ومحفظتك، وأدر متجرك من جوالك." },
      { name: "author", content: "Lovable" },
      { property: "og:title", content: "السوق الشامل — تطبيق الجوال" },
      { property: "og:description", content: "تسوق من متاجر السوق الشامل، تابع طلباتك ومحفظتك، وأدر متجرك من جوالك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cairo:wght@700;900&family=Tajawal:wght@400;500;700;800&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body className="font-sans antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => applySavedTheme(), []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <AuthProvider>
        <Outlet />
        <BottomNav />
        <Toaster position="top-center" richColors />
      </AuthProvider>
    </QueryClientProvider>
  );
}
