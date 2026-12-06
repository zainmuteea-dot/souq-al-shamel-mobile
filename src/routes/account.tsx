import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader, Screen } from "@/components/app-shell";
import { signIn, useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/account")({
  head: () => pageHead("حسابي", "سجّل دخولك بحسابك في السوق الشامل."),
  component: AccountPage,
});

function AccountPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await signIn(id, pw);
      toast.success("أهلًا بك!");
      void navigate({ to: "/" });
    } catch {
      toast.error("بيانات الدخول غير صحيحة.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="حسابي" />
      <Screen>
        {loading ? null : user ? (
          <div className="rounded-2xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">مسجّل الدخول باسم</p>
            <p className="mt-1 font-bold" dir="ltr">{user.email?.replace(/@alsou[qk]\.local$/, "")}</p>
            <button type="button" onClick={() => void supabase().auth.signOut()} className="mt-5 w-full rounded-xl border py-3 font-bold text-destructive">
              تسجيل الخروج
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 rounded-2xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">استخدم نفس حسابك في موقع السوق الشامل.</p>
            <label className="block text-sm font-bold">
              رقم الجوال أو البريد الإلكتروني
              <input required value={id} onChange={(e) => setId(e.target.value)} dir="ltr" autoComplete="username" className="mt-1 w-full rounded-xl border bg-background px-3 py-2.5 font-normal" />
            </label>
            <label className="block text-sm font-bold">
              كلمة المرور
              <input required type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" className="mt-1 w-full rounded-xl border bg-background px-3 py-2.5 font-normal" />
            </label>
            <button disabled={busy} className="w-full rounded-xl bg-primary py-3 font-bold text-primary-foreground disabled:opacity-60">
              {busy ? "جارٍ الدخول…" : "تسجيل الدخول"}
            </button>
            <a href="https://alsouq-alshamel.vercel.app" target="_blank" rel="noreferrer" className="block text-center text-xs text-muted-foreground underline">
              ليس لديك حساب؟ أنشئه من الموقع
            </a>
          </form>
        )}
      </Screen>
    </>
  );
}
