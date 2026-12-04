import GiftCardShopPage from "../../../components/eldorado/GiftCardShopPage";
import {
  giftBrandPageMeta,
  giftShopFamilyKey,
  isTelegramShopId,
  loadGiftBrandPage,
  loadGiftCardShop,
  normalizeGiftPlatform,
} from "../../../lib/gift-card-shop";
import { skuIdFromQuery } from "../../../lib/sku-query";
import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { cleanPublicLabel, loadCatalogGroupSeo } from "../../../lib/shop-seo";

export const instant = false;

export async function generateMetadata({ params }) {
  const { platform } = await params;
  const id = normalizeGiftPlatform(platform);
  if (!id) notFound();
  const shop = await loadGiftCardShop(id);
  const plus = id === "playstation" ? await loadGiftCardShop("playstation-plus") : null;
  if (!shop?.gameName && !plus?.gameName) notFound();
  if (!(shop?.amounts?.length) && !(plus?.amounts?.length)) notFound();
  const family = shop?.familyId || giftShopFamilyKey(id) || id;
  const [brandPage, group] = await Promise.all([
    family ? loadGiftBrandPage(family) : Promise.resolve(null),
    family ? loadCatalogGroupSeo(family) : Promise.resolve(null),
  ]);
  const name = cleanPublicLabel(shop?.bannerName || shop?.gameName || plus?.bannerName || plus?.gameName || "گیفت کارت");
  const telegram = isTelegramShopId(id);
  const fallback = telegram
    ? {
        title: `خرید ${name} با تومان | شارژینو`,
        description: shop?.subtitle || `خرید ${name} از شارژینو با پرداخت تومانی.`,
      }
    : {
        title: `خرید گیفت کارت ${name} با تومان | شارژینو`,
        description: `خرید گیفت کارت ${name} از شارژینو با پرداخت تومانی. ریجن و مبلغ را از کاتالوگ همین صفحه انتخاب کنید.`,
      };
  const meta = giftBrandPageMeta(brandPage, fallback);
  return buildMetadata({
    title: shop?.seoTitle || group?.seoTitle || meta.title || fallback.title,
    description: shop?.seoDescription || group?.seoDescription || meta.description || fallback.description,
    path: shop?.redirectTo || shop?.canonicalHref || `/gift-card/${id}`,
    noIndex: shop?.indexable === false,
  });
}

export default async function GiftCardPlatformPage({ params, searchParams }) {
  const { platform } = await params;
  const query = searchParams ? await searchParams : {};
  return <GiftCardShopPage platform={platform} initialSkuId={skuIdFromQuery(query.sku)} />;
}
