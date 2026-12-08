import GiftCardShopPage from "../../../../components/eldorado/GiftCardShopPage";
import { loadGiftCardShop, normalizeGiftPlatform } from "../../../../lib/gift-card-shop";
import { cleanPublicLabel } from "../../../../lib/shop-seo";
import { selectedOffer, productMetadataFields } from "../../../../lib/selected-offer";
import { findAmountByVariantSlug, normalizeVariantSlug, skuVariantDocumentTitle } from "../../../../lib/sku-variant";
import { buildMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";

export const instant = false;

async function resolveGiftVariant(params) {
  const { platform, variant } = await params;
  const id = normalizeGiftPlatform(platform);
  const slug = normalizeVariantSlug(variant);
  if (!id || !slug) return null;
  const shop = await loadGiftCardShop(id);
  if (!shop?.gameName) return null;
  const amount = findAmountByVariantSlug(shop.allAmounts || shop.amounts, slug);
  if (!amount) return null;
  const name = cleanPublicLabel(shop.bannerName || shop.gameName);
  return { shop, amount, name, slug };
}

export async function generateMetadata({ params }) {
  const found = await resolveGiftVariant(params);
  if (!found) notFound();
  const offer = selectedOffer([found.amount], found.amount.skuId, found.amount.region);
  return buildMetadata({
    title: skuVariantDocumentTitle(found.name, found.amount),
    description:
      found.shop.seoDescription
      || found.shop.subtitle
      || `خرید ${found.name} از شارژینو با پرداخت تومانی. تحویل فوری.`,
    path: found.amount.href,
    noIndex: found.shop.indexable === false,
    product: productMetadataFields(offer),
  });
}

export default async function GiftCardVariantPage({ params }) {
  const { platform, variant } = await params;
  const slug = normalizeVariantSlug(variant);
  if (!slug) notFound();
  return <GiftCardShopPage platform={platform} variantSlug={slug} />;
}
