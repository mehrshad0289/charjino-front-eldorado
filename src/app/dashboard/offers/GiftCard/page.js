import { redirect } from "next/navigation";

export const metadata = {
  title: "آگهی‌ها — شارژینو",
};

export default function DashboardOffersGiftCardPage() {
  redirect("/dashboard/offers/Account");
}
