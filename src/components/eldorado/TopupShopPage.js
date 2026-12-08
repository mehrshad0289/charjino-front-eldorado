import Link from "next/link";
import CategoryNav from "./CategoryNav";
import GiftCardBanner from "./GiftCardBanner";
import TopupBuyFlow from "./TopupBuyFlow";
import GiftCardProcessSteps from "./GiftCardProcessSteps";
import GiftCardFaq from "./GiftCardFaq";
import GiftCardTrustCard from "./GiftCardTrustCard";
import GiftCardSeoText from "./GiftCardSeoText";
import Footer from "./Footer";
import ChatBubble from "./ChatBubble";
import RecordRecentView from "./RecordRecentView";
import { TOPUP_SHOP_CHROME, topupShopFaq, topupShopSeo } from "./data/giftShopCopy";
import { SHOP_SUBSCRIPTION_IMAGES } from "./data/shopSubscriptionData";
import JsonLd from "../seo/json-ld";
import CrawlerLinkList from "../seo/crawler-link-list";
import { faqFromShopItems, faqPageJsonLd, shopHubProductJsonLd, shopVariantProductJsonLd } from "../../lib/json-ld";
import { preferFaTitle } from "../../lib/catalog-region";
import { headingFromSeoTitle } from "../../lib/shop-seo";
import ProductMeta from "../seo/product-meta";
import { selectedOffer, productPathWithSku } from "../../lib/selected-offer";
import {
  amountsForVariantGrid,
  canonicalOfferPath,
  findAmountByVariantSlug,
  skuVariantDocumentTitle,
  skuVariantHeading,
  variantCrawlerLinks,
} from "../../lib/sku-variant";
import { notFound, permanentRedirect } from "next/navigation";
import { amountForSku } from "../../lib/sku-query";

function hubFaq(shop, name) {
  const rows = Array.isArray(shop?.faq) ? shop.faq : [];
  const custom = rows
    .map((item) => ({
      q: String(item?.q || "").trim(),
      paragraphs: String(item?.a || "")
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean),
    }))
    .filter((item) => item.q && item.paragraphs.length);
  return custom.length ? custom : topupShopFaq(name);
}

function hubSeo(shop, name, product) {
  const fa = preferFaTitle(product) || name;
  const title = headingFromSeoTitle(product?.seoTitle) || `خرید شارژ ${fa}`;
  const text = String(product?.description || shop?.description || "").trim();
  if (!text || !/[\u0600-\u06FF]/.test(text)) return { ...topupShopSeo(fa), title };
  const blocks = text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((paragraph) => ({ p: paragraph }));
  return { title, blocks: blocks.length ? blocks : [{ p: text }] };
}

export default function TopupShopPage({
  catalog,
  tabs = [],
  activeTab = "top-up",
  href,
  initialSkuId = null,
  variantSlug = null,
}) {
  const name = catalog?.bannerName || catalog?.gameName || "";
  const icon = catalog?.bannerIcon || "";
  const path = href || "/shop/top-ups";
  const routedAmounts = Array.isArray(catalog?.allAmounts) && catalog.allAmounts.length
    ? catalog.allAmounts
    : catalog?.amounts;
  const variantAmount = variantSlug
    ? findAmountByVariantSlug(catalog?.amounts, variantSlug)
      || findAmountByVariantSlug(routedAmounts, variantSlug)
    : null;
  if (variantSlug && !variantAmount) notFound();
  if (!variantSlug && initialSkuId) {
    const dest = canonicalOfferPath(
      amountForSku(catalog?.amounts, initialSkuId) || amountForSku(routedAmounts, initialSkuId),
    );
    if (dest) permanentRedirect(dest);
  }
  const variantHeading = variantAmount ? skuVariantHeading(name, variantAmount) : "";
  const seo = hubSeo(catalog?.shop, name, catalog?.heroProduct);
  const faqItems = hubFaq(catalog?.shop, name);
  const gridAmounts = variantAmount
    ? amountsForVariantGrid(catalog?.amounts, variantAmount)
    : catalog?.amounts;
  const offer = selectedOffer(
    gridAmounts,
    variantAmount?.skuId || initialSkuId,
    variantAmount?.region || catalog?.initialRegion,
  );
  const skuId = offer.skuId || variantAmount?.skuId || initialSkuId;
  const productPath = variantAmount?.href || productPathWithSku(String(path).startsWith("/shop/") ? path : "/shop/top-ups", skuId);
  const skuOffers = (Array.isArray(gridAmounts) ? gridAmounts : [])
    .filter((row) => row?.href && (row.label || row.name || row.sub))
    .map((row) => ({ href: row.href, title: [row.label, row.sub].filter(Boolean).join(" ") || row.name }));
  const crawlerItems = variantAmount
    ? variantCrawlerLinks({
        hubHref: path,
        hubTitle: name,
        amounts: routedAmounts,
        currentSlug: variantAmount.variantSlug,
      })
    : skuOffers;
  return (
    <>
      <ProductMeta amountIrr={offer.amountIrr} availability={offer.availability} />
      <JsonLd
        data={
          variantAmount
            ? shopVariantProductJsonLd({
                name: skuVariantDocumentTitle(name, variantAmount),
                path: variantAmount.href,
                description: catalog?.seoDescription || catalog?.heroProduct?.description || catalog?.shop?.description,
                image: icon,
                platform: catalog?.platform,
                family: "topup",
                amount: variantAmount,
                product: catalog?.heroProduct,
              })
            : shopHubProductJsonLd({
                name,
                path,
                description: catalog?.seoDescription || catalog?.heroProduct?.description || catalog?.shop?.description,
                image: icon,
                platform: catalog?.platform,
                family: "topup",
                amounts: catalog?.amounts,
                product: catalog?.heroProduct,
                selectedSkuId: skuId,
                selectedAmount: offer.amount,
              })
        }
      />
      <JsonLd data={faqPageJsonLd(faqFromShopItems(faqItems))} />
      <CrawlerLinkList items={crawlerItems} label={`بسته‌های ${name}`} />
      <CategoryNav activeCategory="Top ups" />
      <RecordRecentView
        product={{
          title: name,
          thumbnail: icon,
          category: { slug: "game-topup" },
        }}
        href={productPath}
        price={offer.amount?.from || (Array.isArray(catalog?.amounts) ? catalog.amounts.find((row) => row?.from)?.from || "" : "")}
      />
      <main className="relative">
        <div aria-hidden="true" className="absolute left-0 top-0 z-0 h-[465px] w-full overflow-hidden">
          <div
            className="-bottom-px absolute left-0 z-[2] h-[340px] w-full"
            style={{ backgroundImage: "linear-gradient(rgba(246, 246, 246, 0) 0%, rgb(246, 246, 246) 100%)" }}
          />
          <img
            alt=""
            src={SHOP_SUBSCRIPTION_IMAGES.artwork}
            width={1920}
            height={465}
            fetchPriority="high"
            decoding="sync"
            className="block h-[465px] w-full object-cover align-middle"
            style={{ objectPosition: "50% 15%" }}
          />
        </div>
        <div className="relative z-10 ">
          <GiftCardBanner active={activeTab} iconAlt={name} gameName={name} gameIcon={icon} tabs={tabs} />
          <div className="mt-6 lg:mt-8">
            <div className="mx-auto w-full max-w-[1208px] px-4 lg:px-6">
              {variantAmount ? (
                <p className="mb-4 text-[14px] leading-[21px]">
                  <Link href={path} className="font-bold text-linkblue">
                    {`همه بسته‌های ${name}`}
                  </Link>
                </p>
              ) : null}
              <TopupBuyFlow
                regions={catalog?.regions || []}
                amounts={gridAmounts || []}
                productIcon={icon}
                buyerFieldsByHandle={catalog?.buyerFieldsByHandle || {}}
                shop={catalog?.shop || null}
                initialSkuId={skuId}
              />
            </div>
            <div className="mx-auto mt-12 flex w-full max-w-[1208px] flex-col gap-10 px-4 lg:mt-12 lg:gap-[128px] lg:px-6">
              <GiftCardProcessSteps title={TOPUP_SHOP_CHROME.processTitle} steps={TOPUP_SHOP_CHROME.processSteps} />
            </div>
            <div className="mx-auto mt-12 w-full max-w-3xl px-4 lg:mt-[128px] lg:px-3.5">
              <GiftCardFaq items={faqItems} title={TOPUP_SHOP_CHROME.faqTitle} />
              <GiftCardTrustCard
                title={TOPUP_SHOP_CHROME.trustTitle}
                subtitle={TOPUP_SHOP_CHROME.trustSubtitle}
                rows={TOPUP_SHOP_CHROME.trustRows}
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
