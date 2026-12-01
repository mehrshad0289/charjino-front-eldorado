import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import CategoryNav from "../../../components/eldorado/CategoryNav";
import Footer from "../../../components/eldorado/Footer";
import ChatBubble from "../../../components/eldorado/ChatBubble";
import ShopNoResults from "../../../components/eldorado/ShopNoResults";
import { FA } from "../../../components/eldorado/data/faCopy";
import { serverFetch, ApiError } from "../../../lib/server-fetcher";
import { apiPaths } from "../../../lib/api-paths";
import { ensureAccessToken } from "../../../lib/ensure-access-token";
import { physicalProductPath } from "../../../lib/physical-path";
import { noIndexMetadata } from "@/lib/seo";
import CheckoutForm from "./CheckoutForm";

export const instant = false;

export const metadata = noIndexMetadata({
  title: "تسویه سفارش | شارژینو",
  description: "تسویه سفارش محصولات فیزیکی شارژینو.",
  path: "/physical/checkout",
});

const LOGIN_NEXT = "/login?next=/physical/checkout";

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

function serializeAddress(row) {
  const id = Number(row?.id);
  if (!id) return null;
  return {
    id,
    name: String(row.name || ""),
    cellphone: String(row.cellphone || ""),
    address: String(row.address || ""),
    postal_code: String(row.postal_code || ""),
    province_id: Number(row.province_id) || 0,
    city_id: Number(row.city_id) || 0,
    province_name: String(row.province_name || ""),
    city_name: String(row.city_name || ""),
  };
}

function serializeProvince(row) {
  const id = Number(row?.id);
  const name = String(row?.name || "").trim();
  if (!id || !name) return null;
  return { id, name };
}

function listFrom(payload, key) {
  if (Array.isArray(payload)) return payload.filter(Boolean);
  if (payload && typeof payload === "object" && Array.isArray(payload[key])) {
    return payload[key].filter(Boolean);
  }
  return [];
}

async function assertPhysicalEnabled() {
  try {
    await serverFetch(apiPaths.physicalCategories);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }
}

export default async function PhysicalCheckoutPage() {
  await connection();
  await assertPhysicalEnabled();
  const accessToken = await ensureAccessToken();
  if (!accessToken) redirect(LOGIN_NEXT);

  const auth = { headers: { Authorization: `Bearer ${accessToken}` } };

  let payload = null;
  try {
    payload = await serverFetch(apiPaths.physicalCartCheckout, auth);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    if (error instanceof ApiError && error.statusCode === 401) redirect(LOGIN_NEXT);
    if (!(error instanceof ApiError && error.statusCode === 400)) throw error;
  }

  const rows = cartRows(payload).map(serializeRow).filter((row) => row.id);
  const preview = rows.length > 0 ? serializePreview(payload) : null;

  let addresses = [];
  let provinces = [];
  if (rows.length > 0) {
    try {
      const [addressPayload, provincePayload] = await Promise.all([
        serverFetch(apiPaths.physicalAddresses, auth),
        serverFetch(apiPaths.physicalProvinces, auth),
      ]);
      addresses = listFrom(addressPayload, "addresses").map(serializeAddress).filter(Boolean);
      provinces = listFrom(provincePayload, "provinces").map(serializeProvince).filter(Boolean);
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) notFound();
      if (error instanceof ApiError && error.statusCode === 401) redirect(LOGIN_NEXT);
      throw error;
    }
  }

  return (
    <>
      <CategoryNav activeCategory="Physical" />
      <main className="relative">
        <div className="mx-auto w-full max-w-[1208px] px-4 py-8 lg:px-6">
          <h1 className="mb-6 text-start text-2xl font-bold">تسویه سفارش</h1>
          {rows.length === 0 ? (
            <ShopNoResults title="سبد خرید شما خالی است." text={FA.nothingFoundHint} />
          ) : (
            <CheckoutForm rows={rows} preview={preview} addresses={addresses} provinces={provinces} />
          )}
        </div>
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
