import { notFound, permanentRedirect, redirect } from "next/navigation";
import { connection } from "next/server";
import GameKeyShopPage from "../../../components/eldorado/GameKeyShopPage";
import { ApiError } from "../../../lib/server-fetcher";
import { loadCatalogProduct } from "../../../lib/catalog-product";
import { productHref } from "../../../lib/format-toman";
import { storefrontProductHref } from "../../../lib/gift-card-shop";
import { catalogKeyShopFromProduct, isCatalogKeyProduct } from "../../../lib/game-key-shop";
import { amountForSku, hrefWithSku, skuIdFromQuery } from "../../../lib/sku-query";
import { canonicalOfferPath, catalogLifecycleRedirect } from "../../../lib/sku-variant";
import { buildMetadata } from "@/lib/seo";
import { cleanPublicLabel } from "../../../lib/public-label";
import { selectedOffer, productMetadataFields } from "../../../lib/selected-offer";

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

export async function generateMetadata({ params, searchParams }) {
  await connection();
  const { handle } = await params;
  const query = searchParams ? await searchParams : {};
  let product;
  try {
    product = await loadCatalogProduct(handle);
  } catch (error) {
    const to = catalogLifecycleRedirect(error);
    if (to) permanentRedirect(to);
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }
  if (!product?.title) notFound();
  const mapped = catalogKeyShopFromProduct(product);
  const shop = isCatalogKeyProduct(product) ? mapped : null;
  if (shop && !shop.amounts.length && !shop.temporarilyUnavailable) notFound();
  const dest = canonicalOfferPath(amountForSku(mapped.amounts, query.sku));
  if (dest) permanentRedirect(dest);
  const shopHref = storefrontProductHref(product);
  const path = shopHref || productHref(handle);
  const offer = shop
    ? selectedOffer(shop.amounts, query.sku, shop.initialRegion, !shop.temporarilyUnavailable)
    : null;
  const name = cleanPublicLabel(product.title);
  const seoTitle = cleanPublicLabel(product.seoTitle);
  return buildMetadata({
    title: seoTitle || `خرید ${name} با تومان | شارژینو`,
    description: catalogMetaDescription(product, name),
    path,
    image: product.thumbnail || product.image || undefined,
    noIndex: product.indexable === false || product.temporarilyUnavailable === true,
    follow: product.temporarilyUnavailable === true ? true : undefined,
    product: productMetadataFields(offer),
  });
}

export default async function CatalogProductPage({ params, searchParams }) {
  await connection();
  const { handle } = await params;
  const query = searchParams ? await searchParams : {};
  let product;
  try {
    product = await loadCatalogProduct(handle);
  } catch (error) {
    const to = catalogLifecycleRedirect(error);
    if (to) permanentRedirect(to);
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }
  if (!product?.title) notFound();
  const mapped = catalogKeyShopFromProduct(product);
  const dest = canonicalOfferPath(amountForSku(mapped.amounts, query.sku));
  if (dest) permanentRedirect(dest);
  const shopHref = storefrontProductHref(product);
  if (shopHref && shopHref !== productHref(handle)) {
    redirect(hrefWithSku(shopHref, query.sku));
  }
  return <GameKeyShopPage product={product} initialSkuId={skuIdFromQuery(query.sku)} />;
}
