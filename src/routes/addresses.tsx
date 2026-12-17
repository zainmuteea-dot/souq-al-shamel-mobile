import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2, MapPin, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Screen, SignInPrompt } from "@/components/app-shell";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/addresses")({
  head: () => pageHead("العناوين", "عناوين التوصيل المحفوظة في حسابك."),
  component: AddressesPage,
});

type Address = { id: string; city: string | null; details: string | null; created_at: string };
const inputCls = "w-full rounded-xl border bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary";

function AddressesPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const uid = user?.id ?? "";
  const [city, setCity] = useState("");
  const [details, setDetails] = useState("");
  const [saving, setSaving] = useState(false);

  const list = useQuery({
    queryKey: ["addresses", uid],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase()
        .from("addresses")
        .select("id, city, details, created_at")
        .eq("user_id", uid)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Address[];
    },
  });
  const refresh = () => void qc.invalidateQueries({ queryKey: ["addresses", uid] });

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!city.trim()) return void toast.error("اكتب المدينة.");
    if (details.trim().length < 5) return void toast.error("اكتب العنوان بالتفصيل (5 أحرف على الأقل).");
    setSaving(true);
    try {
      const { error } = await supabase().from("addresses").insert({ user_id: uid, city: city.trim(), details: details.trim() });
      if (error) throw error;
      toast.success("تم حفظ العنوان.");
      setCity("");
      setDetails("");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر حفظ العنوان.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    const { error } = await supabase().from("addresses").delete().eq("id", id).eq("user_id", uid);
    if (error) return void toast.error("تعذر حذف العنوان.");
    toast.success("تم حذف العنوان.");
    refresh();
  }

  return (
    <>
      <PageHeader
        title="العناوين"
        action={
          <Link to="/account" aria-label="رجوع" className="shrink-0 rounded-full bg-primary-foreground/15 p-2">
            <ArrowRight className="size-5" />
          </Link>
        }
      />
      <Screen>
        {!user ? (
          <SignInPrompt text="سجّل دخولك لإدارة عناوينك" />
        ) : (
          <>
            {list.isLoading ? (
              <p className="py-6 text-center text-sm text-muted-foreground">جارٍ التحميل…</p>
            ) : list.error ? (
              <p className="py-6 text-center text-sm text-destructive">تعذر تحميل العناوين.</p>
            ) : !list.data?.length ? (
              <p className="py-6 text-center text-sm text-muted-foreground">لا توجد عناوين محفوظة بعد.</p>
            ) : (
              <ul className="space-y-3">
                {list.data.map((a) => (
                  <li key={a.id} className="flex items-start gap-3 rounded-2xl border bg-card p-4">
                    <span className="flex size-10 shrink-0 items-center justify-center icon-tile icon-tile-blue rounded-xl">
                      <MapPin className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{a.city || "—"}</p>
                      <p className="text-sm text-muted-foreground">{a.details}</p>
                    </div>
                    <button type="button" onClick={() => void remove(a.id)} aria-label="حذف العنوان" className="rounded-full p-2 text-destructive">
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={add} className="mt-6 space-y-3 rounded-3xl border bg-card p-4">
              <h2 className="font-display font-black">إضافة عنوان جديد</h2>
              <input value={city} onChange={(e) => setCity(e.target.value)} className={inputCls} placeholder="المدينة" />
              <textarea value={details} onChange={(e) => setDetails(e.target.value)} className={`${inputCls} min-h-24`} placeholder="الحي، الشارع، أقرب معلم" />
              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3.5 font-bold text-primary-foreground disabled:opacity-60"
              >
                {saving && <Loader2 className="size-5 animate-spin" aria-hidden />}
                حفظ العنوان
              </button>
            </form>
          </>
        )}
      </Screen>
    </>
  );
}
