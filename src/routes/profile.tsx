import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Screen, SignInPrompt } from "@/components/app-shell";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/profile")({
  head: () => pageHead("الملف الشخصي", "بيانات حسابك في السوق الشامل."),
  component: ProfilePage,
});

const inputCls = "w-full rounded-xl border bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary";

function ProfilePage() {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    setName(String(meta["full_name"] ?? meta["name"] ?? ""));
    void supabase()
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        const n = (data as Record<string, unknown> | null)?.["full_name"];
        if (typeof n === "string" && n.trim()) setName((cur) => cur || n);
      });
  }, [user]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const full_name = name.trim();
    if (full_name.length < 2) return void toast.error("اكتب اسمك (حرفان على الأقل).");
    setSaving(true);
    try {
      const sb = supabase();
      const { error } = await sb.auth.updateUser({ data: { full_name } });
      if (error) throw error;
      // تحديث جدول الملفات الشخصية إن كان مسموحًا؛ الفشل هنا لا يوقف الحفظ.
      await sb.from("profiles").update({ full_name }).eq("id", user.id).then(() => undefined, () => undefined);
      toast.success("تم حفظ بياناتك.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر الحفظ، حاول مرة أخرى.");
    } finally {
      setSaving(false);
    }
  }

  const phone = user?.phone ? `+${user.phone.replace(/^\+/, "")}` : "";

  return (
    <>
      <PageHeader
        title="الملف الشخصي"
        action={
          <Link to="/account" aria-label="رجوع" className="shrink-0 rounded-full bg-primary-foreground/15 p-2">
            <ArrowRight className="size-5" />
          </Link>
        }
      />
      <Screen>
        {!user ? (
          <SignInPrompt text="سجّل دخولك لعرض ملفك الشخصي" />
        ) : (
          <form onSubmit={save} className="space-y-4 rounded-3xl border bg-card p-4">
            <label className="block">
              <span className="mb-1 block text-sm font-bold">الاسم الكامل</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="اسمك" autoComplete="name" />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-bold">رقم الجوال</span>
              <input value={phone || user.email || ""} readOnly dir="ltr" className={`${inputCls} text-right text-muted-foreground`} />
              <span className="mt-1 block text-xs text-muted-foreground">رقم الجوال هو رقم الدخول ولا يمكن تغييره من هنا.</span>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3.5 font-bold text-primary-foreground disabled:opacity-60"
            >
              {saving && <Loader2 className="size-5 animate-spin" aria-hidden />}
              حفظ
            </button>
          </form>
        )}
      </Screen>
    </>
  );
}
