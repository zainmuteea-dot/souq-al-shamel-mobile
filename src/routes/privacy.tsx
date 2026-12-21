import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Headphones,
  IdCard,
  Mail,
  Phone,
  RefreshCw,
  Share2,
  ShieldCheck,
  Target,
  User,
  type LucideIcon,
} from "lucide-react";
import { PageHeader, Screen } from "@/components/app-shell";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/privacy")({
  head: () => pageHead("سياسة الخصوصية", "كيف يجمع السوق الشامل بياناتك ويستخدمها ويحميها."),
  component: PrivacyPage,
});

// نفس محتوى صفحة سياسة الخصوصية في الموقع.
type Section = { title: string; icon: LucideIcon; text?: string; bullets?: string[] };

const SECTIONS: Section[] = [
  {
    title: "البيانات التي نجمعها",
    icon: IdCard,
    bullets: [
      "بيانات الحساب: الاسم، رقم الجوال، البريد الإلكتروني، والصورة الشخصية إن أضفتها.",
      "بيانات الطلبات: روابط المنتجات، المواصفات، وحالة الشحنة.",
      "عناوين التوصيل، وموقعك الجغرافي فقط عند موافقتك على استخدامه.",
    ],
  },
  {
    title: "كيف نستخدم بياناتك",
    icon: Target,
    bullets: [
      "تنفيذ طلباتك وشراؤها وشحنها وتوصيلها إليك.",
      "التواصل معك بخصوص الطلبات والأسعار وحالة الشحن.",
      "إرسال إشعارات وعروض يمكنك إيقافها في أي وقت.",
    ],
  },
  {
    title: "مشاركة البيانات",
    icon: Share2,
    text: "لا نبيع بياناتك لأي جهة. نشارك فقط الحد الأدنى اللازم مع شركات الشحن والتوصيل لإيصال طلبك، أو عندما يُطلب ذلك قانونياً.",
  },
  {
    title: "حماية البيانات",
    icon: ShieldCheck,
    text: "نحفظ بياناتك في خوادم مؤمّنة، ولا يستطيع الاطلاع على بيانات حسابك إلا أنت وفريق خدمة العملاء المخوّل.",
  },
  {
    title: "حقوقك",
    icon: Headphones,
    bullets: [
      "تعديل بيانات حسابك في أي وقت من صفحة «حسابي».",
      "طلب حذف حسابك وبياناتك بالتواصل مع خدمة العملاء.",
    ],
  },
  {
    title: "التحديثات",
    icon: RefreshCw,
    text: "قد نحدّث هذه السياسة من وقت لآخر، وسيتم نشر أي تعديل في هذه الصفحة.",
  },
];

function PrivacyPage() {
  const navigate = useNavigate();
  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) window.history.back();
    else navigate({ to: "/account" });
  };

  return (
    <>
      <PageHeader
        title="سياسة الخصوصية"
        subtitle="كيف نتعامل مع بياناتك"
        action={
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/account" aria-label="حسابي" className="rounded-full bg-white/15 p-2">
              <User className="size-5" />
            </Link>
            <button type="button" onClick={goBack} aria-label="رجوع" className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-2 text-sm font-bold">
              رجوع
              <ArrowLeft className="size-5" aria-hidden />
            </button>
          </div>
        }
      />
      <Screen>
        <section className="flex items-center gap-3 rounded-3xl bg-gradient-to-l from-[#0F3A66] via-[#123F8C] to-[#1E57B5] p-4 text-white shadow-md">
          <span className="icon-tile icon-tile-orange size-14 shrink-0 rounded-2xl">
            <ShieldCheck className="size-7" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white/80">السوق الشامل</p>
            <h2 className="font-display text-lg font-black">خصوصيتك أمانة</h2>
            <p className="text-xs leading-6 text-white/90">نستخدم بياناتك لخدمة حسابك وطلباتك، ونوضح هنا كيف نتعامل معها.</p>
          </div>
        </section>

        <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden />
          <p className="leading-6">هذه معلومات عامة داخل التطبيق وليست مراجعة قانونية.</p>
        </div>

        <div className="mt-4 space-y-3">
          {SECTIONS.map((s, i) => {
            const Icon = s.icon;
            return (
              <article key={s.title} className="rounded-3xl border border-[#d8e6f7] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className={`icon-tile size-10 shrink-0 ${i % 2 === 0 ? "icon-tile-blue" : "icon-tile-orange"}`}>
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="font-display text-base font-black text-brand-navy">
                    {i + 1}. {s.title}
                  </h3>
                </div>
                {s.text && <p className="mt-2 text-sm leading-7 text-slate-600">{s.text}</p>}
                {s.bullets && (
                  <ul className="mt-2 list-disc space-y-1 pr-5 text-sm leading-7 text-slate-600">
                    {s.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
        </div>

        <section className="mt-4 rounded-3xl border border-[#d8e6f7] bg-white p-4 shadow-sm">
          <h3 className="font-display text-base font-black text-brand-navy">تواصل معنا</h3>
          <a href="mailto:support@alshamel.ye" className="mt-3 flex items-center gap-3 rounded-2xl border border-[#e4edf6] p-3">
            <span className="icon-tile icon-tile-blue size-9 shrink-0"><Mail className="size-4" aria-hidden /></span>
            <span className="min-w-0">
              <small className="block text-xs text-slate-500">البريد الإلكتروني</small>
              <b dir="ltr" className="text-sm text-brand-navy">support@alshamel.ye</b>
            </span>
          </a>
          <a href="https://wa.me/967773370041" target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-3 rounded-2xl border border-[#e4edf6] p-3">
            <span className="icon-tile icon-tile-orange size-9 shrink-0"><Phone className="size-4" aria-hidden /></span>
            <span className="min-w-0">
              <small className="block text-xs text-slate-500">الواتساب</small>
              <b dir="ltr" className="text-sm text-brand-navy">+967 773 370 041</b>
            </span>
          </a>
        </section>
      </Screen>
    </>
  );
}
