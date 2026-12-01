import { connection } from "next/server";
import { notFound } from "next/navigation";
import Logo from "../../../../components/eldorado/Logo";
import Footer from "../../../../components/eldorado/Footer";
import PhysicalCheckoutResult from "../../../../components/eldorado/PhysicalCheckoutResult";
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

  return (
    <div className="flex min-h-screen flex-col bg-page text-ink">
      <header className="flex min-h-[72px] items-center bg-white px-4 shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px]">
        <a href="/" aria-label="شارژینو" className="flex items-center">
          <Logo color="#0A0A0A" />
        </a>
      </header>
      <main className="grow">
        <PhysicalCheckoutResult order={order} error={error} />
      </main>
      <Footer />
    </div>
  );
}
