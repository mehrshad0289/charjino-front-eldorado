import { notFound } from "next/navigation";
import { connection } from "next/server";
import { generateShopListingMetadata, ShopListingPage } from "@/lib/shop-listing-route";
import TopupShopPage from "../../../../../components/eldorado/TopupShopPage";
import {
  activeHubTabKey,
  bannerTabsFromHub,
  isFcFamilyHub,
  loadProductHub,
  loadTopupShop,
  topupBannerName,
  topupTabsFromShop,
} from "../../../../../lib/gift-card-shop";
import { withCanonicalShopTabs } from "../../../../../lib/shop-hub-canonical";
import { canonicalTopupHrefKey, topupShopHref } from "../../../../../lib/topup-hub";
import { cleanPublicLabel } from "../../../../../lib/public-label";
import { selectedOffer, productMetadataFields } from "../../../../../lib/selected-offer";
import { findAmountByVariantSlug, normalizeVariantSlug, skuVariantDocumentTitle } from "../../../../../lib/sku-variant";
import { buildMetadata } from "@/lib/seo";

export const instant = false;

async function resolveTopupVariant(category, hub, listingSlug) {
  await connection();
  if (String(category || "").toLowerCase() !== "top-ups") return null;
  const hubKey = canonicalTopupHrefKey(hub) || String(hub || "").toLowerCase();
  const slug = normalizeVariantSlug(listingSlug);
  if (!hubKey || !slug) return null;
  const catalog = await loadTopupShop(hubKey);
  if (!catalog?.gameName) return null;
  catalog.bannerName = topupBannerName(catalog.shop, hubKey, catalog.bannerName);
  const amount = findAmountByVariantSlug(catalog.allAmounts || catalog.amounts, slug);
  if (!amount) return null;
  const name = cleanPublicLabel(catalog.bannerName || catalog.gameName);
  const href = topupShopHref(hubKey);
  return { catalog, amount, name, href, hubKey, slug };
}

export async function generateMetadata({ params }) {
  const { category, hub, listingSlug } = await params;
  if (String(category || "").toLowerCase() === "top-ups") {
    const found = await resolveTopupVariant(category, hub, listingSlug);
    if (!found) notFound();
    const offer = selectedOffer([found.amount], found.amount.skuId, found.amount.region);
    return buildMetadata({
      title: skuVariantDocumentTitle(found.name, found.amount),
      description:
        found.catalog.seoDescription
        || found.catalog.heroProduct?.description
        || `خرید شارژ ${found.name} از شارژینو با پرداخت تومانی. تحویل فوری.`,
      path: found.amount.href,
      noIndex: found.catalog.indexable === false,
      product: productMetadataFields(offer),
    });
  }
  return generateShopListingMetadata({ category, hub, slug: listingSlug });
}

export default async function Page({ params }) {
  const { category, hub, listingSlug } = await params;
  if (String(category || "").toLowerCase() === "top-ups") {
    const found = await resolveTopupVariant(category, hub, listingSlug);
    if (!found) notFound();
    const catalogHub = await loadProductHub(found.hubKey);
    const tabs = await withCanonicalShopTabs(
      topupTabsFromShop(found.catalog.shop, bannerTabsFromHub(catalogHub), found.hubKey),
    );
    return (
      <TopupShopPage
        catalog={found.catalog}
        tabs={tabs}
        activeTab={activeHubTabKey(
          tabs,
          found.href,
          isFcFamilyHub(found.hubKey) || tabs.some((item) => item.key === found.hubKey) ? found.hubKey : "top-up",
        )}
        href={found.href}
        initialSkuId={found.amount.skuId}
        variantSlug={found.slug}
      />
    );
  }
  return ShopListingPage({ category, hub, slug: listingSlug });
}
