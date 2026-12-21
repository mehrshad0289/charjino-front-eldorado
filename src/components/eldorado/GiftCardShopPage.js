import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import CategoryNav from "./CategoryNav";
import GiftCardBanner from "./GiftCardBanner";
import GiftCardBuyFlow from "./GiftCardBuyFlow";
import GiftCardProcessSteps from "./GiftCardProcessSteps";
import GiftCardFaq from "./GiftCardFaq";
import GiftCardTrustCard from "./GiftCardTrustCard";
import GiftCardSeoText from "./GiftCardSeoText";
import Footer from "./Footer";
import ChatBubble from "./ChatBubble";
import { GIFT_CARD_IMAGES } from "./data/giftCardData";
import {
  GIFT_SHOP_CHROME,
  giftShopFaq,
  giftShopSeo,
  telegramShopFaq,
  telegramShopSeo,
} from "./data/giftShopCopy";
import RecordRecentView from "./RecordRecentView";
import JsonLd from "../seo/json-ld";
import CrawlerLinkList from "../seo/crawler-link-list";
import { collectionPageJsonLd, faqFromShopItems, faqPageJsonLd, howToJsonLd, shopHubItemListJsonLd, shopHubProductJsonLd, shopVariantProductJsonLd } from "../../lib/json-ld";
import {
  activeHubTabKey,
  bannerTabsFromHub,
  catalogProductSeoBlocks,
  giftBrandPageSeo,
  giftHubPlatform,
  giftShopFamilyKey,
  giftShopHref,
  isTelegramShopId,
  loadGiftBrandPage,
  loadGiftCardShop,
  loadProductHub,
  normalizeGiftPlatform,
  withRegionGiftCardTabs,
} from "../../lib/gift-card-shop";
import { headingFromSeoTitle } from "../../lib/shop-seo";
import { shortHubGameName } from "../../lib/catalog-region";
import { SHOP_GIFT_CARDS_HREF } from "./data/faCopy";
import { PS_PLUS_BANNER } from "./data/shopSubscriptionData";
import ProductMeta from "../seo/product-meta";
import { selectedOffer, productPathWithSku } from "../../lib/selected-offer";
import { amountForSku } from "../../lib/sku-query";
import {
  amountsForVariantGrid,
  canonicalOfferPath,
  findAmountByVariantSlug,
  skuVariantDocumentTitle,
  skuVariantHeading,
  variantCrawlerLinks,
  variantShopPath,
} from "../../lib/sku-variant";

export default async function GiftCardShopPage({ platform, initialSkuId = null, variantSlug = null }) {
  await connection();
  const id = normalizeGiftPlatform(platform || "");
  if (!id) notFound();
  const family = giftShopFamilyKey(id) || id;
  const catalog = await loadGiftCardShop(id);
  const requestedShop = `/gift-card/${id}`;
  const requestedPath = variantSlug ? variantShopPath(requestedShop, variantSlug) : requestedShop;
  const liveShop = giftShopHref(id);
  const livePath = variantSlug ? variantShopPath(liveShop, variantSlug) : liveShop;
  if (livePath && requestedPath && livePath !== requestedPath) permanentRedirect(livePath);
  if (catalog.redirectTo) {
    const dest = variantSlug ? variantShopPath(catalog.redirectTo, variantSlug) : catalog.redirectTo;
    if (dest && dest !== requestedPath) permanentRedirect(dest);
  }
  const plus = id === "playstation" ? await loadGiftCardShop("playstation-plus") : null;
  if (!catalog.gameName && !plus?.gameName) notFound();
  if (!(catalog.amounts?.length) && !(plus?.amounts?.length)) {
    if (catalog.temporarilyUnavailable) {
      const name = shortHubGameName(catalog.gameName, id) || id;
      return (
        <>
          <CategoryNav activeCategory="Gift cards" />
          <main className="mx-auto max-w-[682px] px-4 py-24 text-center">
            <h1 className="text-2xl font-bold">{`خرید گیفت کارت ${name}`}</h1>
            <p className="mt-4 text-base text-graytext">این کالا فعلاً موجود نیست.</p>
            <Link href={SHOP_GIFT_CARDS_HREF} className="mt-6 inline-flex font-bold text-linkblue">
              گیفت کارت
            </Link>
          </main>
          <Footer />
          <ChatBubble />
        </>
      );
    }
    notFound();
  }
  const [brandPage, hub] = await Promise.all([
    loadGiftBrandPage(family),
    loadProductHub(giftHubPlatform(id) || family || id),
  ]);
  const href = `/gift-card/${id}`;
  const routedAmounts = Array.isArray(catalog.allAmounts) && catalog.allAmounts.length
    ? catalog.allAmounts
    : catalog.amounts;
  const variantAmount = variantSlug
    ? findAmountByVariantSlug(catalog.amounts, variantSlug)
      || findAmountByVariantSlug(routedAmounts, variantSlug)
    : null;
  if (variantSlug && !variantAmount) notFound();
  if (!variantSlug && initialSkuId) {
    const dest = canonicalOfferPath(
      amountForSku(catalog.amounts, initialSkuId) || amountForSku(routedAmounts, initialSkuId),
    );
    if (dest) permanentRedirect(dest);
  }
  let name = catalog.bannerName || catalog.gameName || plus?.bannerName || plus?.gameName;
  if (id === "playstation" && (!catalog.gameName || /plus|پلاس/i.test(name))) {
    name = PS_PLUS_BANNER.gameName;
  }
  if (!name) notFound();
  const telegram = isTelegramShopId(id);
  const productSeo = catalogProductSeoBlocks(catalog.heroProduct, catalog.seoTitle || `خرید ${name}`);
  const brandSeo = giftBrandPageSeo(brandPage, `خرید ${name}`);
  const fallbackSeo = brandSeo || (telegram ? telegramShopSeo(name, catalog.heroProduct?.description) : giftShopSeo(name));
  const variantHeading = variantAmount ? skuVariantHeading(name, variantAmount) : "";
  const seo = {
    title: variantHeading
      || headingFromSeoTitle(catalog.seoTitle)
      || headingFromSeoTitle(productSeo?.title)
      || fallbackSeo?.title
      || `خرید ${name}`,
    blocks: productSeo?.blocks?.length ? productSeo.blocks : fallbackSeo?.blocks || [],
  };
  const faqItems = telegram ? telegramShopFaq() : giftShopFaq(name);
  const tabs = await withRegionGiftCardTabs(bannerTabsFromHub(hub));
  const activeTab = activeHubTabKey(tabs, href);
  const gridAmounts = variantAmount
    ? amountsForVariantGrid(catalog.amounts, variantAmount)
    : catalog.amounts;
  const offer = selectedOffer(
    gridAmounts,
    variantAmount?.skuId || initialSkuId,
    variantAmount?.region || catalog.initialRegion,
    variantAmount ? variantAmount.orderable !== false : !catalog.temporarilyUnavailable,
  );
  const skuId = offer.skuId || variantAmount?.skuId || initialSkuId;
  const selectedRegion = offer.amount?.region || catalog.initialRegion;
  const productPath = variantAmount?.href || productPathWithSku(href, skuId);
  const skuOffers = (Array.isArray(gridAmounts) ? gridAmounts : [])
    .filter((row) => row?.href && (row.label || row.name))
    .map((row) => ({ href: row.href, title: row.label || row.name }));
  const crawlerItems = variantAmount
    ? variantCrawlerLinks({
        hubHref: href,
        hubTitle: name,
        amounts: routedAmounts,
        currentSlug: variantAmount.variantSlug,
      })
    : skuOffers;
  const itemList = shopHubItemListJsonLd({
    name: `مبالغ گیفت کارت ${name}`,
    path: variantAmount?.href || href,
    offers: skuOffers,
  });

  return (
    <>
      <ProductMeta amountIrr={offer.amountIrr} availability={offer.availability} />
      {variantAmount ? null : (
        <JsonLd
          data={collectionPageJsonLd({
            name: `گیفت کارت ${name}`,
            path: href,
            itemList,
          })}
        />
      )}
      <JsonLd
        data={
          variantAmount
            ? shopVariantProductJsonLd({
                name: skuVariantDocumentTitle(name, variantAmount),
                path: variantAmount.href,
                description: catalog.seoDescription || catalog.description || catalog.subtitle,
                image: catalog.bannerIcon || plus?.bannerIcon,
                platform: catalog.familyId || id,
                family: "giftcard",
                amount: variantAmount,
                product: catalog.heroProduct,
              })
            : shopHubProductJsonLd({
                name,
                path: href,
                description: catalog.seoDescription || catalog.description || catalog.subtitle,
                image: catalog.bannerIcon || plus?.bannerIcon,
                platform: catalog.familyId || id,
                family: "giftcard",
                amounts: catalog.amounts,
                product: catalog.heroProduct,
                selectedSkuId: skuId,
                selectedAmount: offer.amount,
              })
        }
      />
      {variantAmount ? null : <JsonLd data={itemList} />}
      <CrawlerLinkList items={crawlerItems} label={`مبالغ گیفت کارت ${name}`} />
      <JsonLd data={faqPageJsonLd(faqFromShopItems(faqItems))} />
      <JsonLd data={howToJsonLd({ name: GIFT_SHOP_CHROME.processTitle, steps: GIFT_SHOP_CHROME.processSteps })} />
      <CategoryNav activeCategory="Gift cards" />
      <RecordRecentView
        product={{
          title: name,
          thumbnail: catalog.bannerIcon || plus?.bannerIcon,
          category: { slug: "gift-card" },
        }}
        href={productPath}
        price={offer.amount?.from || (Array.isArray(catalog.amounts) ? catalog.amounts.find((row) => row?.from)?.from || "" : "")}
      />
      <main className="relative">
        <div
          className="absolute inset-x-0 top-0 z-0 hidden h-[465px] overflow-hidden md:block"
          aria-hidden="true"
        >
          <img
            alt=""
            src={GIFT_CARD_IMAGES.heroBackdrop}
            className="block h-[465px] w-full object-cover"
            style={{ objectPosition: "50% 15%" }}
          />
          <div className="absolute inset-x-0 bottom-0 z-[2] h-[340px] bg-gradient-to-b from-transparent to-page" />
        </div>
        <div className="relative z-10">
          <GiftCardBanner
            active={activeTab}
            iconAlt={name}
            gameName={name}
            gameIcon={catalog.bannerIcon || plus?.bannerIcon || GIFT_CARD_IMAGES.bannerLogo}
            tabs={tabs}
          />
          <div className="pt-6 lg:pt-8">
            <div className="mx-auto w-full max-w-[1208px] px-4 lg:px-6">
              {variantAmount ? (
                <p className="mb-4 text-[14px] leading-[21px]">
                  <Link href={href} className="font-bold text-linkblue">
                    {`همه بسته‌های ${name}`}
                  </Link>
                </p>
              ) : null}
              <GiftCardBuyFlow
                key={variantAmount?.skuId || catalog.heroProduct?.handle || id}
                regions={catalog.regions}
                amounts={gridAmounts}
                productIcon={catalog.bannerIcon || plus?.bannerIcon || ""}
                buyerFieldsByHandle={catalog?.buyerFieldsByHandle || {}}
                initialSkuId={skuId}
                regionHrefs={catalog.regionHrefs}
                initialRegion={selectedRegion || catalog.initialRegion}
              />
            </div>
            <div className="mx-auto mt-10 flex w-full max-w-[1208px] flex-col gap-10 px-4 lg:mt-16 lg:gap-[128px] lg:px-6">
              <GiftCardProcessSteps
                title={GIFT_SHOP_CHROME.processTitle}
                steps={GIFT_SHOP_CHROME.processSteps}
              />
            </div>
            <div className="mx-auto mt-12 w-full max-w-3xl px-4 lg:mt-0 lg:px-3.5">
              <GiftCardFaq items={faqItems} title={GIFT_SHOP_CHROME.faqTitle} />
              <GiftCardTrustCard
                title={GIFT_SHOP_CHROME.trustTitle}
                subtitle={GIFT_SHOP_CHROME.trustSubtitle}
                rows={GIFT_SHOP_CHROME.trustRows}
              />
            </div>
            <GiftCardSeoText title={seo.title} blocks={seo.blocks} />
          </div>
        </div>
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
