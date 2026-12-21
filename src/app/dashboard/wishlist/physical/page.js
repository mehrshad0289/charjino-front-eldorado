import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/actions/auth.actions";
import OrderDashboardFrame from "../../../../components/eldorado/OrderDashboardFrame";
import EmptyState from "../../../../components/eldorado/EmptyState";
import PhysicalWishlistList from "../../../../components/eldorado/PhysicalWishlistList";
import { DASHBOARD_ORDERS_PURCHASED_PAGE } from "../../../../components/eldorado/data/dashboardData";
import { FA } from "../../../../components/eldorado/data/faCopy";
import { serverFetch, ApiError } from "../../../../lib/server-fetcher";
import { apiPaths } from "../../../../lib/api-paths";
import { ensureAccessToken } from "../../../../lib/ensure-access-token";

export const instant = false;

export const metadata = {
  title: "علاقه‌مندی‌های فیزیکی — شارژینو",
};

const LOGIN_NEXT = "/login?next=/dashboard/wishlist/physical";

export default async function DashboardPhysicalWishlistPage() {
  await connection();
  const user = await getSessionUser();
  if (!user) redirect(LOGIN_NEXT);
  const accessToken = await ensureAccessToken();
  if (!accessToken) redirect(LOGIN_NEXT);

  let products = [];
  try {
    const payload = await serverFetch(apiPaths.physicalWishlist, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    products = Array.isArray(payload?.products) ? payload.products.filter(Boolean) : [];
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401) redirect(LOGIN_NEXT);
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    return (
      <OrderDashboardFrame title={FA.favorites}>
        <p className="text-start text-[14px] text-[rgb(232,27,22)]">
          {error instanceof ApiError ? error.message : "علاقه‌مندی‌ها خوانده نشد."}
        </p>
      </OrderDashboardFrame>
    );
  }

  const { emptyState } = DASHBOARD_ORDERS_PURCHASED_PAGE;

  return (
    <OrderDashboardFrame title={FA.favorites}>
      {products.length === 0 ? (
        <EmptyState
          image={emptyState.image}
          imageAlt={FA.favorites}
          title={FA.favorites}
          text="هنوز کالایی به علاقه‌مندی‌ها اضافه نکرده‌ای."
        />
      ) : (
        <PhysicalWishlistList products={products} />
      )}
    </OrderDashboardFrame>
  );
}
