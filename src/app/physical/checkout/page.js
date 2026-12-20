import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import PhysicalShopChrome from "../../../components/eldorado/PhysicalShopChrome";
import PhysicalCheckoutClient from "../../../components/eldorado/PhysicalCheckoutClient";
import { serverFetch, ApiError } from "../../../lib/server-fetcher";
import { apiPaths } from "../../../lib/api-paths";
import { ensureAccessToken } from "../../../lib/ensure-access-token";
import { noIndexMetadata } from "@/lib/seo";

export const instant = false;

export const metadata = noIndexMetadata({
  title: "تسویه سفارش | شارژینو",
  description: "تسویه سفارش محصولات فیزیکی شارژینو.",
  path: "/physical/checkout",
});

const LOGIN_NEXT = "/login?next=/physical/checkout";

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
  const signedIn = Boolean(accessToken);

  const auth = signedIn ? { headers: { Authorization: `Bearer ${accessToken}` } } : null;
  let addresses = [];
  let provinces = [];
  if (auth) {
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
    <PhysicalShopChrome>
      <PhysicalCheckoutClient addresses={addresses} provinces={provinces} signedIn={signedIn} />
    </PhysicalShopChrome>
  );
}
