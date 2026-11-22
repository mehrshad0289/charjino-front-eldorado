import DashboardPageHeader from "../../../components/eldorado/DashboardPageHeader";
import DashboardLoyalty from "../../../components/eldorado/DashboardLoyalty";
import { FA } from "../../../components/eldorado/data/faCopy";

/* Dashboard page /dashboard/loyalty — طرح جاری کپچر ۱۴۴۰/۳۹۰
   (ui ux/loyalty/www_eldorado_gg_dashboard_loyalty_1440w_390w_default.make)
   به‌علاوه بنر زنده background-stroke.png لوکال. */

export const metadata = {
  title: "باشگاه مشتریان | شارژینو",
  description: "امتیاز باشگاه مشتریان شارژینو را جمع کنید و اعتبار فروشگاه بگیرید.",
};

export default function DashboardLoyaltyPage() {
  return (
    <>
      <DashboardPageHeader icon="loyalty" title={FA.loyalty} />
      <DashboardLoyalty />
    </>
  );
}
