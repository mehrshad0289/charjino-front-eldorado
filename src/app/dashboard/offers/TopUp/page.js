import { redirect } from "next/navigation";

export const metadata = {
  title: "آگهی‌ها — شارژینو",
};

export default function DashboardOffersTopUpPage() {
  redirect("/dashboard/offers/Account");
}
