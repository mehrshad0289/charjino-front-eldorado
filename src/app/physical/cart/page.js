import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import CategoryNav from "../../../components/eldorado/CategoryNav";
import Footer from "../../../components/eldorado/Footer";
import ChatBubble from "../../../components/eldorado/ChatBubble";
import PhysicalCartView from "../../../components/eldorado/PhysicalCartView";
import { serverFetch, ApiError } from "../../../lib/server-fetcher";
import { apiPaths } from "../../../lib/api-paths";
import { ensureAccessToken } from "../../../lib/ensure-access-token";
import { physicalProductPath } from "../../../lib/physical-path";
import { noIndexMetadata } from "@/lib/seo";

export const instant = false;

export const metadata = noIndexMetadata({
  title: "سبد خرید | شارژینو",
  description: "سبد خرید محصولات فیزیکی شارژینو.",
  path: "/physical/cart",
});

const LOGIN_NEXT = "/login?next=/physical/cart";

function cartRows(payload) {
  const cart = payload?.cart;
  if (Array.isArray(cart)) return cart.filter(Boolean);
  if (cart && typeof cart === "object") return Object.values(cart).filter(Boolean);
  return [];
}

function serializeRow(row) {
  const model = row?.associatedModel && typeof row.associatedModel === "object" ? row.associatedModel : {};
  const attrs = row?.attributes && typeof row.attributes === "object" ? row.attributes : {};
  const slug = typeof model.slug === "string" ? model.slug : "";
  return {
    id: String(row?.id || ""),
    name: String(row?.name || model.name || ""),
    price: Number(row?.price) || 0,
    quantity: Math.max(0, Number(row?.quantity) || 0),
    variation: String(attrs.value || "").trim(),
    href: slug ? physicalProductPath(slug) : "/physical",
    img: typeof model.primary_image === "string" ? model.primary_image : "",
  };
}

function serializePreview(payload) {
  if (!payload || typeof payload !== "object") return null;
  const coupon = payload.coupon && typeof payload.coupon === "object" ? payload.coupon : null;
  return {
    subtotal: Number(payload.subtotal) || 0,
    tax: Number(payload.tax) || 0,
    delivery_amount: Number(payload.delivery_amount) || 0,
    discount_amount: Number(payload.discount_amount) || 0,
    paying_amount: Number(payload.paying_amount ?? payload.total) || 0,
    coupon: coupon?.code
      ? {
          code: String(coupon.code),
          discount_amount: Number(coupon.discount_amount) || Number(payload.discount_amount) || 0,
        }
      : null,
  };
}

async function assertPhysicalEnabled() {
  try {
    await serverFetch(apiPaths.physicalCategories);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }
}

export default async function PhysicalCartPage() {
  await connection();
  await assertPhysicalEnabled();
  const accessToken = await ensureAccessToken();
  if (!accessToken) redirect(LOGIN_NEXT);

  let payload;
  try {
    payload = await serverFetch(apiPaths.physicalCart, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    if (error instanceof ApiError && error.statusCode === 401) redirect(LOGIN_NEXT);
    throw error;
  }

  const rows = cartRows(payload).map(serializeRow).filter((row) => row.id);

  let preview = null;
  if (rows.length > 0) {
    try {
      const checkout = await serverFetch(apiPaths.physicalCartCheckout, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      preview = serializePreview(checkout);
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) notFound();
      if (error instanceof ApiError && error.statusCode === 401) redirect(LOGIN_NEXT);
      if (!(error instanceof ApiError && error.statusCode === 400)) throw error;
    }
  }

  return (
    <>
      <CategoryNav activeCategory="Physical" />
      <main className="relative">
        <PhysicalCartView rows={rows} preview={preview} />
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
