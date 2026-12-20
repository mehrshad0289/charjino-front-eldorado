import { connection } from "next/server";
import { notFound } from "next/navigation";
import PhysicalShopChrome from "../../../../components/eldorado/PhysicalShopChrome";
import PhysicalCheckoutResult from "../../../../components/eldorado/PhysicalCheckoutResult";
import PhysicalClearLocalCart from "../../../../components/eldorado/PhysicalClearLocalCart";
import { serverFetch, ApiError } from "../../../../lib/server-fetcher";
import { apiPaths } from "../../../../lib/api-paths";
import { noIndexMetadata } from "@/lib/seo";

export const instant = false;

export const metadata = noIndexMetadata({
  title: "نتیجه پرداخت | شارژینو",
  description: "نتیجه پرداخت سفارش فیزیکی شارژینو.",
  path: "/physical/checkout/result",
});

const CALLBACK_KEYS = ["trackId", "authority", "orderId", "success", "status"];

function firstParam(value) {
  if (Array.isArray(value)) return String(value[0] ?? "").trim();
  return String(value ?? "").trim();
}

function callbackQuery(params) {
  const out = {};
  for (const key of CALLBACK_KEYS) {
    const value = firstParam(params?.[key]);
    if (value) out[key] = value;
  }
  return out;
}

async function assertPhysicalEnabled() {
  try {
    await serverFetch(apiPaths.physicalCategories);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }
}

export default async function PhysicalCheckoutResultPage({ searchParams }) {
  await connection();
  await assertPhysicalEnabled();
  const query = callbackQuery(await searchParams);
  const identified = Boolean(query.trackId || query.authority || query.orderId);

  let order = null;
  let error = "";
  if (!identified) {
    error = "پارامتر بازگشت از درگاه ناقص است.";
  } else {
    try {
      const data = await serverFetch(apiPaths.physicalZibalCallback(query));
      order = data?.order && typeof data.order === "object" ? data.order : null;
      if (!order) error = "سفارش پیدا نشد.";
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 404 && err.message === "مسیر پیدا نشد.") {
        notFound();
      }
      error = err instanceof ApiError ? err.message : "درخواست انجام نشد";
    }
  }

  const paid = Number(order?.payment_status) === 1;

  return (
    <PhysicalShopChrome>
      <PhysicalClearLocalCart enabled={paid} />
      <main className="grow">
        <PhysicalCheckoutResult order={order} error={error} />
      </main>
    </PhysicalShopChrome>
  );
}
