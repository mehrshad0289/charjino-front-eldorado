import GameKeyShopPage from "../../../../components/eldorado/GameKeyShopPage";
import { ApiError } from "../../../../lib/server-fetcher";
import { loadCatalogProduct } from "../../../../lib/catalog-product";
import { productHref } from "../../../../lib/format-toman";
import { storefrontProductHref } from "../../../../lib/gift-card-shop";
import { catalogKeyShopFromProduct } from "../../../../lib/game-key-shop";
import { cleanPublicLabel } from "../../../../lib/public-label";
import { selectedOffer, productMetadataFields } from "../../../../lib/selected-offer";
import {
  catalogLifecycleRedirect,
  findAmountByVariantSlug,
  normalizeVariantSlug,
  skuVariantDocumentTitle,
  variantShopPath,
} from "../../../../lib/sku-variant";
import { buildMetadata } from "@/lib/seo";
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";

export const instant = false;

function catalogMetaDescription(product, name) {
  const seoDescription = String(product.seoDescription || "").trim();
  if (
    seoDescription &&
    !/^کلید بازی بعد از پرداخت/u.test(seoDescription) &&
    seoDescription.length >= 40 &&
    /[\u0600-\u06FF]/.test(seoDescription)
  ) {
    return cleanPublicLabel(seoDescription).slice(0, 160);
  }
  const desc = cleanPublicLabel(String(product.description || "").replace(/\s+/g, " "));
  const sub = cleanPublicLabel(String(product.subtitle || "").replace(/\s+/g, " "));
  const source = desc.length >= sub.length ? desc : sub;
  if (source.length >= 40 && /[\u0600-\u06FF]/.test(source) && !/^کلید بازی بعد از پرداخت/u.test(source)) {
    return source.slice(0, 160);
  }
  return `خرید ${name} از شارژینو با پرداخت تومانی و تحویل پس از پرداخت.`;
}

async function resolveCatalogVariant(params) {
  await connection();
  const { handle, variant } = await params;
  const slug = normalizeVariantSlug(variant);
  if (!handle || !slug) return null;
  let product;
  try {
    product = await loadCatalogProduct(handle);
  } catch (error) {
    const to = catalogLifecycleRedirect(error, slug);
    if (to) return { redirectTo: to };
    if (error instanceof ApiError && error.statusCode === 404) return null;
    throw error;
  }
  if (!product?.title) return null;
  const shopHref = storefrontProductHref(product);
  const catalogHref = productHref(handle);
  if (shopHref && shopHref !== catalogHref) {
    return { redirectTo: variantShopPath(shopHref, slug) };
  }
  const shop = catalogKeyShopFromProduct(product);
  const amount = findAmountByVariantSlug(shop.amounts, slug);
  if (!amount) return null;
  return { product, shop, amount, slug, name: cleanPublicLabel(shop.gameName || product.title) };
}

export async function generateMetadata({ params }) {
  const found = await resolveCatalogVariant(params);
  if (!found) notFound();
  if (found.redirectTo) permanentRedirect(found.redirectTo);
  const offer = selectedOffer([found.amount], found.amount.skuId, found.amount.region);
  return buildMetadata({
    title: skuVariantDocumentTitle(found.name, found.amount),
    description: catalogMetaDescription(found.product, found.name),
    path: found.amount.href,
    image: found.product.thumbnail || found.product.image || undefined,
    noIndex: found.product.indexable === false || found.product.temporarilyUnavailable === true,
    follow: found.product.temporarilyUnavailable === true ? true : undefined,
    product: productMetadataFields(offer),
  });
}

export default async function CatalogVariantPage({ params }) {
  const found = await resolveCatalogVariant(params);
  if (!found) notFound();
  if (found.redirectTo) permanentRedirect(found.redirectTo);
  return <GameKeyShopPage product={found.product} variantSlug={found.slug} />;
}
