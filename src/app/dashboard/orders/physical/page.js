import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/actions/auth.actions";
import OrderDashboardFrame from "../../../../components/eldorado/OrderDashboardFrame";
import EmptyState from "../../../../components/eldorado/EmptyState";
import OrderCard from "../../../../components/eldorado/OrderCard";
import { DASHBOARD_ORDERS_PURCHASED_PAGE } from "../../../../components/eldorado/data/dashboardData";
import { ORDER_COPY } from "../../../../components/eldorado/data/orderData";
import { serverFetch, ApiError } from "../../../../lib/server-fetcher";
import { apiPaths } from "../../../../lib/api-paths";
import { ensureAccessToken } from "../../../../lib/ensure-access-token";
import { physicalOrderCardModel, physicalOrderHref, physicalOrderList } from "@/lib/physical-orders";

export const instant = false;

export const metadata = {
  title: "سفارش‌های فیزیکی — شارژینو",
};

const LOGIN_NEXT = "/login?next=/dashboard/orders/physical";

export default async function DashboardPhysicalOrdersPage() {
  await connection();
  const user = await getSessionUser();
  if (!user) redirect(LOGIN_NEXT);
  const accessToken = await ensureAccessToken();
  if (!accessToken) redirect(LOGIN_NEXT);

  let orders = [];
  try {
    const payload = await serverFetch(apiPaths.physicalOrders, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    orders = physicalOrderList(payload);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401) redirect(LOGIN_NEXT);
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    return (
      <OrderDashboardFrame title={ORDER_COPY.physicalTitle}>
        <p className="text-start text-[14px] text-[rgb(232,27,22)]">
          {error instanceof ApiError ? error.message : "سفارش‌ها خوانده نشد."}
        </p>
      </OrderDashboardFrame>
    );
  }

  const { emptyState } = DASHBOARD_ORDERS_PURCHASED_PAGE;

  return (
    <OrderDashboardFrame title={ORDER_COPY.physicalTitle}>
      {orders.length === 0 ? (
        <EmptyState
          image={emptyState.image}
          imageAlt={ORDER_COPY.emptyPhysicalTitle}
          title={ORDER_COPY.emptyPhysicalTitle}
          text={ORDER_COPY.emptyPhysicalText}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 min-[961px]:grid-cols-2">
          {orders.map((order) => (
            <OrderCard
              key={String(order.id)}
              order={physicalOrderCardModel(order)}
              href={physicalOrderHref(order.id)}
            />
          ))}
        </div>
      )}
    </OrderDashboardFrame>
  );
}
