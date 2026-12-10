import { createFileRoute, useNavigate } from "@tanstack/react-router";
import SouqHome from "@/components/souq-home";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "السوق الشامل — تسوّق عالميًا واستلم محليًا" },
      { name: "description", content: "اختر متجرك العالمي واترك الباقي علينا. نوصل طلبك لين باب بيتك." },
      { property: "og:title", content: "السوق الشامل" },
      { property: "og:description", content: "تسوّق عالميًا واستلم محليًا." },
    ],
  }),
  component: Home,
});

function Home() {
  const navigate = useNavigate();
  return (
    <SouqHome
      logoSrc="/images/al-shamel-logo-mark.png"
      onOrder={(store) => {
        void navigate({ to: "/new-order", search: { store } });
      }}
    />
  );
}
