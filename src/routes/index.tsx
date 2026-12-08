import { createFileRoute } from "@tanstack/react-router";
import SouqHome from "@/components/souq-home";

const ORDER_URL = "https://alsouq-alshamel.vercel.app/new-order";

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
  return (
    <SouqHome
      logoSrc="/images/al-shamel-logo-mark.png"
      onOrder={() => {
        window.open(ORDER_URL, "_blank", "noopener,noreferrer");
      }}
    />
  );
}
