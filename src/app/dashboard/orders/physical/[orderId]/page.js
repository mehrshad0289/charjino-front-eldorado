import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/actions/auth.actions";
import OrderDashboardFrame from "../../../../../components/eldorado/OrderDashboardFrame";
import PhysicalOrderPanel from "../../../../../components/eldorado/PhysicalOrderPanel";
import { ORDER_COPY } from "../../../../../components/eldorado/data/orderData";
import { serverFetch, ApiError } from "../../../../../lib/server-fetcher";
import { apiPaths } from "../../../../../lib/api-paths";
import { ensureAccessToken } from "../../../../../lib/ensure-access-token";
import { toFaDigits } from "@/lib/fa-digits";

export const instant = false;

export async function generateMetadata({ params }) {
  const { orderId } = await params;
  return { title: `سفارش ${orderId} — شارژینو` };
}

export default async function DashboardPhysicalOrderPage({ params }) {
  await connection();
  const { orderId } = await params;
  const next = `/dashboard/orders/physical/${encodeURIComponent(orderId)}`;
  const login = `/login?next=${encodeURIComponent(next)}`;
  const user = await getSessionUser();
  if (!user) redirect(login);
  const accessToken = await ensureAccessToken();
  if (!accessToken) redirect(login);

  const id = Number(orderId);
  if (!Number.isInteger(id) || id < 1) notFound();

  let order;
  try {
    order = await serverFetch(apiPaths.physicalOrder(id), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401) redirect(login);
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }
  if (!order || typeof order !== "object") notFound();

  return (
    <OrderDashboardFrame title={`${ORDER_COPY.physicalTitle} ${toFaDigits(orderId)}`}>
      <a href="/dashboard/orders/physical" className="mb-4 inline-flex text-[14px] font-bold text-linkblue">
        {ORDER_COPY.backPhysical}
      </a>
      <PhysicalOrderPanel order={order} />
    </OrderDashboardFrame>
  );
}
