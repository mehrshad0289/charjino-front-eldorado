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
import {
  GIFT_SHOP_CHROME,
  psPlusFaq,
  psPlusSeo,
} from "./data/giftShopCopy";
import { FA } from "./data/faCopy";
import {
  SHOP_SUBSCRIPTION_IMAGES,
  PS_PLUS_BANNER,
} from "./data/shopSubscriptionData";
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
import { collectionPageJsonLd, faqFromShopItems, faqPageJsonLd, howToJsonLd, shopHubProductJsonLd, shopVariantProductJsonLd } from "../../lib/json-ld";
import { selectedOffer, productPathWithSku, productMetadataFields } from "../../lib/selected-offer";
import {
  amountsForVariantGrid,
  canonicalOfferPath,
  findAmountByVariantSlug,
  skuVariantDocumentTitle,
  skuVariantHeading,
  variantCrawlerLinks,
} from "../../lib/sku-variant";

const HUB = "/playstation-plus";

export async function generatePlayStationPlusMetadata({ searchParams, variantSlug = null }) {
  await connection();
  const query = searchParams ? await searchParams : {};
  const shop = await loadGiftCardShop("playstation-plus");
  if (variantSlug && !shop?.amounts?.length) notFound();
  if (!shop?.amounts?.length) {
    return buildMetadata({
      title: "خرید پلی‌استیشن پلاس با تومان | شارژینو",
      description: "خرید پلی‌استیشن پلاس از شارژینو. این اشتراک فعلاً در کاتالوگ موجود نیست.",
      path: HUB,
      noIndex: true,
    });
  }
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
  const name = shop.bannerName || shop.gameName || "پلی‌استیشن پلاس";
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
  const brandPage = await loadGiftBrandPage("playstation-plus");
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

export default async function PlayStationPlusShopPage({ searchParams, variantSlug = null }) {
  await connection();
  const query = searchParams ? await searchParams : {};
  const catalog = await loadGiftCardShop("playstation-plus");
  if (!catalog.amounts?.length) {
    if (variantSlug) notFound();
    return (
      <>
        <CategoryNav activeCategory="Gift cards" />
        <main className="mx-auto max-w-[682px] px-4 py-24 text-center">
          <h1 className="text-2xl font-bold">خرید پلی‌استیشن پلاس</h1>
          <p className="mt-4 text-base text-graytext">این اشتراک فعلاً در کاتالوگ موجود نیست.</p>
          <Link href="/gift-card/playstation" className="mt-6 inline-flex font-bold text-linkblue">
            گیفت کارت پلی‌استیشن
          </Link>
        </main>
        <Footer />
        <ChatBubble />
      </>
    );
  }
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
  const gifts = catalog.gameName ? null : await loadGiftCardShop("playstation");
  const brandPage = await loadGiftBrandPage("playstation-plus");
  const hub = await loadProductHub("playstation");
  const name = catalog.bannerName || catalog.gameName || "پلی‌استیشن پلاس";
  const icon = catalog.bannerIcon || gifts?.bannerIcon || PS_PLUS_BANNER.icon;
  const variantHeading = variantAmount ? skuVariantHeading(name, variantAmount) : "";
  const seo = giftBrandPageSeo(brandPage, `خرید ${name}`) || psPlusSeo();
  const tabs = bannerTabsFromHub(hub);
  const activeTab = activeHubTabKey(tabs, HUB, "subscription");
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
                image: icon,
                platform: "playstation-plus",
                family: "giftcard",
                amount: variantAmount,
                product: catalog.heroProduct,
              })
            : shopHubProductJsonLd({
                name,
                path: HUB,
                description: catalog.seoDescription || catalog.description || catalog.subtitle,
                image: icon,
                platform: "playstation-plus",
                family: "giftcard",
                amounts: catalog.amounts,
                product: catalog.heroProduct,
                selectedSkuId: skuId,
                selectedAmount: offer.amount,
              })
        }
      />
      <CrawlerLinkList items={crawlerItems} label={`مبالغ ${name}`} />
      <JsonLd data={faqPageJsonLd(faqFromShopItems(psPlusFaq()))} />
      <JsonLd data={howToJsonLd({ name: GIFT_SHOP_CHROME.processTitle, steps: GIFT_SHOP_CHROME.processSteps })} />
      <CategoryNav activeCategory="Gift cards" />
      <RecordRecentView
        product={{
          title: name,
          thumbnail: icon,
          category: { slug: "gift-card" },
        }}
        href={productPath}
      />
      <main className="relative">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 z-0 h-[465px] w-full overflow-hidden">
          <div
            className="-bottom-px absolute inset-x-0 z-[2] h-[340px]"
            style={{ backgroundImage: "linear-gradient(rgba(246, 246, 246, 0) 0%, rgb(246, 246, 246) 100%)" }}
          />
          <img
            alt=""
            src={SHOP_SUBSCRIPTION_IMAGES.artwork}
            className="block h-[465px] w-full object-cover align-middle"
            style={{ objectPosition: "50% 15%" }}
          />
        </div>
        <div className="relative z-10 ">
          <GiftCardBanner
            active={activeTab}
            iconAlt={name}
            gameName={PS_PLUS_BANNER.gameName}
            gameIcon={icon}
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
                offerTitle={FA.subscription}
                productIcon={icon}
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
              <GiftCardFaq items={psPlusFaq()} title={GIFT_SHOP_CHROME.faqTitle} />
              <GiftCardTrustCard
                title={GIFT_SHOP_CHROME.trustTitle}
                subtitle={GIFT_SHOP_CHROME.trustSubtitle}
                rows={GIFT_SHOP_CHROME.trustRows}
              />
            </div>
            <GiftCardSeoText title={variantHeading || seo.title} blocks={seo.blocks} />
          </div>
        </div>
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
