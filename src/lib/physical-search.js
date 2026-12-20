import { FA } from "../components/eldorado/data/faCopy";
import { apiPaths } from "./api-paths";
import { ApiError, serverFetch } from "./server-fetcher";
import {
  physicalMediaSrc,
  physicalProductHeading,
  physicalProductPath,
  variationPay,
} from "./physical-path";

function physicalSearchAliases(name, variation) {
  const blob = `${name} ${variation?.value || ""} ${variation?.sku || ""}`.toLowerCase();
  const aliases = [];
  if (/playstation|play station|پلی[\s\u200c]*استیشن|ps\s*[45]?|psn/.test(blob)) {
    aliases.push("playstation", "ps5", "ps4", "psn", "ps");
  }
  if (/xbox|ایکس[\s\u200c]*باکس/.test(blob)) {
    aliases.push("xbox", "xbox series x", "ایکس باکس");
  }
  if (/nintendo|نینتندو|switch|سوییچ|سوئیچ/.test(blob)) {
    aliases.push("nintendo", "switch", "نینتندو");
  }
  aliases.push(name, variation?.value, variation?.sku, FA.physicalProducts);
  return aliases.map((part) => String(part || "").trim()).filter(Boolean).join(" ");
}

export function mapPhysicalSearchHits(products) {
  const rows = [];
  for (const product of Array.isArray(products) ? products : []) {
    const slug = String(product?.slug || "").trim();
    const name = String(product?.name || "").trim();
    if (!slug || !name) continue;
    const variations = Array.isArray(product?.variations) ? product.variations : [];
    for (const variation of variations) {
      if (!variation?.id || variationPay(variation).pay <= 0) continue;
      const img = physicalMediaSrc(variation.primary_image || product.primary_image);
      rows.push({
        name: physicalProductHeading(product, variation) || name,
        nameEn: physicalSearchAliases(name, variation),
        href: physicalProductPath(slug, variation.id),
        img,
        icon: img,
        category: FA.physicalProducts,
      });
    }
  }
  return rows;
}

export async function loadPhysicalSearchHits(query, perPage = 12) {
  const q = String(query || "").trim().slice(0, 100);
  if (!q) return [];
  try {
    const data = await serverFetch(
      apiPaths.physicalProducts(`search=${encodeURIComponent(q)}&per_page=${perPage}`),
    );
    return mapPhysicalSearchHits(data?.products);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return [];
    throw error;
  }
}
