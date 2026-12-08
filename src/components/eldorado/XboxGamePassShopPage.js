import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import CategoryNav from "./CategoryNav";
import GiftCardBanner from "./GiftCardBanner";
import SubscriptionBuyFlow from "./SubscriptionBuyFlow";
import GiftCardProcessSteps from "./GiftCardProcessSteps";
import GiftCardFaq from "./GiftCardFaq";
import GiftCardTrustCard from "./GiftCardTrustCard";
import GiftCardSeoText from "./GiftCardSeoText";
import Footer from "./Footer";
import ChatBubble from "./ChatBubble";
import RecordRecentView from "./RecordRecentView";
import { GAME_PASS_FAQ, GAME_PASS_SEO } from "./data/gamePassData";
import { GIFT_SHOP_CHROME } from "./data/giftShopCopy";
import { FA } from "./data/faCopy";
import {
  activeHubTabKey,
  bannerTabsFromHub,
  giftBrandPageMeta,
  giftBrandPageSeo,
  loadGiftBrandPage,
  loadGiftCardShop,
  loadProductHub,
} from "../../lib/gift-card-shop";
import { amountForSku, skuIdFromQuery } from "../../lib/sku-query";
import { buildMetadata } from "@/lib/seo";
import JsonLd from "../seo/json-ld";
import CrawlerLinkList from "../seo/crawler-link-list";
import ProductMeta from "../seo/product-meta";
import { collectionPageJsonLd, howToJsonLd, shopHubProductJsonLd, shopVariantProductJsonLd } from "../../lib/json-ld";
import { selectedOffer, productPathWithSku, productMetadataFields } from "../../lib/selected-offer";
import {
  amountsForVariantGrid,
  canonicalOfferPath,
  findAmountByVariantSlug,
  skuVariantDocumentTitle,
  skuVariantHeading,
  variantCrawlerLinks,
} from "../../lib/sku-variant";

const HUB = "/xbox-game-pass";

export async function generateXboxGamePassMetadata({ searchParams, variantSlug = null }) {
  await connection();
  const query = searchParams ? await searchParams : {};
  const shop = await loadGiftCardShop("xbox-game-pass");
  if (!shop?.amounts?.length) notFound();
  const amount = variantSlug
    ? findAmountByVariantSlug(shop.amounts, variantSlug)
      || findAmountByVariantSlug(shop.allAmounts, variantSlug)
    : null;
  if (variantSlug && !amount) notFound();
  if (!variantSlug) {
    const dest = canonicalOfferPath(
      amountForSku(shop.amounts, query.sku) || amountForSku(shop.allAmounts, query.sku),
    );
    if (dest) permanentRedirect(dest);
  }
  const name = shop.bannerName || shop.gameName || "Xbox Game Pass";
  if (amount) {
    const offer = selectedOffer([amount], amount.skuId, amount.region);
    return buildMetadata({
      title: skuVariantDocumentTitle(name, amount),
      description:
        shop.seoDescription
        || shop.subtitle
        || `خرید ${name} از شارژینو با پرداخت تومانی. ریجن و مدت اشتراک را از کاتالوگ همین صفحه انتخاب کنید.`,
      path: amount.href || HUB,
      noIndex: shop.indexable === false,
      product: productMetadataFields(offer),
    });
  }
  const brandPage = await loadGiftBrandPage("xbox-game-pass");
  const fallback = {
    title: `خرید ${name} با تومان | شارژینو`,
    description: `خرید ${name} از شارژینو با پرداخت تومانی. ریجن و مدت اشتراک را از کاتالوگ همین صفحه انتخاب کنید.`,
  };
  const meta = giftBrandPageMeta(brandPage, fallback);
  const offer = selectedOffer(shop.amounts, query.sku, shop.initialRegion);
  return buildMetadata({
    title: meta.title || fallback.title,
    description: meta.description || fallback.description,
    path: HUB,
    product: productMetadataFields(offer),
  });
}

export default async function XboxGamePassShopPage({ searchParams, variantSlug = null }) {
  await connection();
  const query = searchParams ? await searchParams : {};
  const catalog = await loadGiftCardShop("xbox-game-pass");
  if (!catalog.amounts?.length) notFound();
  const variantAmount = variantSlug
    ? findAmountByVariantSlug(catalog.amounts, variantSlug)
      || findAmountByVariantSlug(catalog.allAmounts, variantSlug)
    : null;
  if (variantSlug && !variantAmount) notFound();
  if (!variantSlug) {
    const dest = canonicalOfferPath(
      amountForSku(catalog.amounts, query.sku) || amountForSku(catalog.allAmounts, query.sku),
    );
    if (dest) permanentRedirect(dest);
  }
  const hub = await loadProductHub("xbox");
  const brandPage = await loadGiftBrandPage("xbox-game-pass");
  const name = catalog.bannerName || catalog.gameName || "Xbox Game Pass";
  const variantHeading = variantAmount ? skuVariantHeading(name, variantAmount) : "";
  const seo = giftBrandPageSeo(brandPage, `خرید ${name}`) || GAME_PASS_SEO;
  const tabs = bannerTabsFromHub(hub);
  const activeTab = activeHubTabKey(tabs, HUB, "game-pass");
  const gridAmounts = variantAmount
    ? amountsForVariantGrid(catalog.amounts, variantAmount)
    : catalog.amounts;
  const offer = selectedOffer(
    gridAmounts,
    variantAmount?.skuId || query.sku,
    variantAmount?.region || catalog.initialRegion,
    variantAmount ? variantAmount.orderable !== false : true,
  );
  const skuId = offer.skuId || variantAmount?.skuId || skuIdFromQuery(query.sku);
  const productPath = variantAmount?.href || productPathWithSku(HUB, skuId);
  const crawlerItems = variantAmount
    ? variantCrawlerLinks({
        hubHref: HUB,
        hubTitle: name,
        amounts: catalog.allAmounts || catalog.amounts,
        currentSlug: variantAmount.variantSlug,
      })
    : (Array.isArray(catalog.amounts) ? catalog.amounts : [])
      .filter((row) => row?.href && (row.label || row.name))
      .map((row) => ({ href: row.href, title: row.label || row.name }));

  return (
    <>
      <ProductMeta amountIrr={offer.amountIrr} availability={offer.availability} />
      {variantAmount ? null : <JsonLd data={collectionPageJsonLd({ name, path: HUB })} />}
      <JsonLd
        data={
          variantAmount
            ? shopVariantProductJsonLd({
                name: skuVariantDocumentTitle(name, variantAmount),
                path: variantAmount.href,
                description: catalog.seoDescription || catalog.description || catalog.subtitle,
                image: catalog.bannerIcon,
                platform: "xbox-game-pass",
                family: "giftcard",
                amount: variantAmount,
                product: catalog.heroProduct,
              })
            : shopHubProductJsonLd({
                name,
                path: HUB,
                description: catalog.seoDescription || catalog.description || catalog.subtitle,
                image: catalog.bannerIcon,
                platform: "xbox-game-pass",
                family: "giftcard",
                amounts: catalog.amounts,
                product: catalog.heroProduct,
                selectedSkuId: skuId,
                selectedAmount: offer.amount,
              })
        }
      />
      <CrawlerLinkList items={crawlerItems} label={`مبالغ ${name}`} />
      <JsonLd data={howToJsonLd({ name: GIFT_SHOP_CHROME.processTitle, steps: GIFT_SHOP_CHROME.processSteps })} />
      <CategoryNav activeCategory="Gift cards" />
      <RecordRecentView
        product={{
          title: name,
          thumbnail: catalog.bannerIcon,
          category: { slug: "gift-card" },
        }}
        href={productPath}
      />
      <main className="relative">
        <div className="relative z-10 ">
          <GiftCardBanner
            active={activeTab}
            iconAlt={name}
            gameName={name}
            gameIcon={catalog.bannerIcon}
            tabs={tabs}
          />
          <div className="mt-6 lg:mt-8">
            <div className="mx-auto w-full max-w-[1208px] px-4 lg:px-6">
              {variantAmount ? (
                <p className="mb-4 text-[14px] leading-[21px]">
                  <Link href={HUB} className="font-bold text-linkblue">
                    {`همه بسته‌های ${name}`}
                  </Link>
                </p>
              ) : null}
              <SubscriptionBuyFlow
                regions={catalog.regions}
                amounts={gridAmounts}
                offerTitle={FA.gamePass}
                productIcon={catalog.bannerIcon}
                initialSkuId={skuId}
              />
            </div>
            <div className="mx-auto mt-12 flex w-full max-w-[1208px] flex-col gap-10 px-4 lg:mt-12 lg:gap-[128px] lg:px-6">
              <GiftCardProcessSteps
                title={GIFT_SHOP_CHROME.processTitle}
                steps={GIFT_SHOP_CHROME.processSteps}
              />
            </div>
            <div className="mx-auto mt-12 w-full max-w-3xl px-4 lg:mt-[128px] lg:px-3.5">
              <GiftCardFaq items={GAME_PASS_FAQ} title={GIFT_SHOP_CHROME.faqTitle} />
              <GiftCardTrustCard
                title={GIFT_SHOP_CHROME.trustTitle}
                subtitle={GIFT_SHOP_CHROME.trustSubtitle}
                rows={GIFT_SHOP_CHROME.trustRows}
              />
            </div>
            <GiftCardSeoText title={variantHeading || seo.title} blocks={seo.blocks} orders={seo.orders} />
          </div>
        </div>
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
