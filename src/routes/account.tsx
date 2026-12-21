import { createFileRoute } from "@tanstack/react-router";
import { AccountDashboard } from "@/components/account-dashboard";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/account")({
  head: () => pageHead("حسابي", "إدارة حسابك ومتابعة طلباتك في السوق الشامل."),
  component: AccountDashboard,
});
