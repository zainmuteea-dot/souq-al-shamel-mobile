import { useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";

/** زر الرجوع: يرجع لصفحة سابقة داخل التطبيق فقط، وإلا يفتح الصفحة البديلة بدل الخروج من التطبيق. */
export function useGoBack(fallback: "/" | "/account" | "/stores" | "/offers") {
  const router = useRouter();
  const navigate = useNavigate();
  const canGoBack = useCanGoBack();
  return () => {
    if (canGoBack) router.history.back();
    else void navigate({ to: fallback });
  };
}
