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
import ShopNoResults from "./ShopNoResults";
import RecordRecentView from "./RecordRecentView";
import { GIFT_CARD_IMAGES } from "./data/giftCardData";
import {
  GAME_KEY_SHOP_CHROME,
  catalogKeyShopFaq,
  catalogKeyShopSeo,
} from "./data/giftShopCopy";
import { FA, SHOP_GAMES_HREF, SHOP_GIFT_CARDS_HREF } from "./data/faCopy";
import JsonLd from "../seo/json-ld";
import {
  breadcrumbJsonLd,
  catalogProductJsonLd,
  faqFromShopItems,
  faqPageJsonLd,
  howToJsonLd,
  shopVariantProductJsonLd,
} from "../../lib/json-ld";
import { buyGuideFaqItems, buyGuideSeoBlocks } from "../../lib/buy-guide";
import {
  activeHubTabKey,
  bannerTabsFromHub,
  catalogProductSeoBlocks,
  loadProductHub,
  withFallbackHubTab,
  withRegionGiftCardTabs,
} from "../../lib/gift-card-shop";
import { catalogKeyHubKey, catalogKeyShopFromProduct, loadGameKeyProducts } from "../../lib/game-key-shop";
import CrawlerLinkList from "../seo/crawler-link-list";
import { consoleShopKey } from "../../lib/console-games";
import { headingFromSeoTitle } from "../../lib/shop-seo";
import { formatTomanPrice, productHref } from "../../lib/format-toman";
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
} from "../../lib/sku-variant";

export default async function GameKeyShopPage({ product, initialSkuId = null, variantSlug = null }) {
  await connection();
  const catalog = catalogKeyShopFromProduct(product);
  if (!catalog.amounts.length && !catalog.temporarilyUnavailable) notFound();
  const name = catalog.gameName;
  const handle = String(product?.handle || "").trim();
  const path = handle ? productHref(handle) : "";
  const variantAmount = variantSlug
    ? findAmountByVariantSlug(catalog.amounts, variantSlug)
    : null;
  if (variantSlug && !variantAmount) notFound();
  if (!variantSlug && initialSkuId) {
    const dest = canonicalOfferPath(amountForSku(catalog.amounts, initialSkuId));
    if (dest) permanentRedirect(dest);
  }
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
  const productPath = variantAmount?.href || productPathWithSku(path, skuId);
  const variantHeading = variantAmount ? skuVariantHeading(name, variantAmount) : "";
  const crawlerItems = variantAmount
    ? variantCrawlerLinks({
        hubHref: path,
        hubTitle: name,
        amounts: catalog.amounts,
        currentSlug: variantAmount.variantSlug,
      })
    : [];
  const steamGift = catalog.kind === "steam-gift";
  const chrome = GAME_KEY_SHOP_CHROME;
  const hubKey = catalogKeyHubKey(product);
  const hub = (await loadProductHub(hubKey)) || (hubKey !== "pc" ? await loadProductHub("pc") : null);
  const gamesHref = `${SHOP_GAMES_HREF}/${encodeURIComponent(consoleShopKey(catalog.platform) || "pc")}`;
  const tabs = await withRegionGiftCardTabs(
    withFallbackHubTab(bannerTabsFromHub(hub), {
      key: "games",
      label: FA.games,
      href: gamesHref,
    }),
  );
  const activeTab = activeHubTabKey(tabs, path, steamGift ? "gift-cards" : "games");
  const guideFaq = buyGuideFaqItems(product?.buyGuide);
  const faqItems = guideFaq.length ? guideFaq : catalogKeyShopFaq(name, catalog.kind);
  const productSeo = catalogProductSeoBlocks(product, catalog.seoTitle || `خرید ${name}`);
  const guideSeo = buyGuideSeoBlocks(product?.buyGuide, productSeo?.title || `خرید ${name}`);
  const fallbackSeo = catalogKeyShopSeo(name, catalog.kind);
  const seo = {
    title:
      variantHeading ||
      headingFromSeoTitle(catalog.seoTitle) ||
      headingFromSeoTitle(productSeo?.title) ||
      headingFromSeoTitle(guideSeo?.title) ||
      fallbackSeo.title,
    blocks: productSeo?.blocks?.length
      ? productSeo.blocks
      : guideSeo?.blocks?.length
        ? guideSeo.blocks
        : fallbackSeo.blocks,
  };
  const parent = steamGift
    ? { name: FA.giftCards, path: SHOP_GIFT_CARDS_HREF }
    : { name: FA.games, path: SHOP_GAMES_HREF };
  const icon = catalog.bannerIcon || "";
  const price = Array.isArray(catalog.amounts) ? catalog.amounts.find((row) => row?.from)?.from || "" : "";
  const siblingKeys = steamGift
    ? []
    : ((await loadGameKeyProducts({ platform: hubKey || "pc", page: 1, perPage: 24 })).items || [])
        .filter((item) => item.handle && item.handle !== handle)
        .slice(0, 20)
        .map((item) => ({ href: item.href || productHref(item.handle), title: item.name }));

  return (
    <>
      <ProductMeta amountIrr={offer.amountIrr} availability={offer.availability} />
      <JsonLd data={breadcrumbJsonLd([{ name: "خانه", path: "/" }, parent, { name, path: productPath || path }])} />
      <JsonLd
        data={
          variantAmount
            ? shopVariantProductJsonLd({
                name: skuVariantDocumentTitle(name, variantAmount),
                path: variantAmount.href || productPath,
                description: catalog.description || catalog.subtitle,
                image: catalog.bannerIcon,
                platform: catalog.platform,
                family: catalog.kind === "steam-gift" ? "steam-gift" : "gamekey",
                amount: variantAmount,
                product,
              })
            : catalogProductJsonLd({
                product,
                path,
                skus: product?.skus,
                amounts: catalog.amounts,
                selectedSkuId: skuId,
                selectedAmount: offer.amount,
              })
        }
      />
      <JsonLd data={faqPageJsonLd(faqFromShopItems(faqItems))} />
      <JsonLd data={howToJsonLd({ name: chrome.processTitle, steps: chrome.processSteps })} />
      <CrawlerLinkList items={crawlerItems.length ? crawlerItems : siblingKeys} label={crawlerItems.length ? "سایر مبالغ" : "کلید بازی مرتبط"} />
      <CategoryNav activeCategory={steamGift ? "Gift cards" : "Games"} />
      <RecordRecentView
        product={product}
        href={productPath}
        price={offer.amount?.from || price || (product?.minPrice ? formatTomanPrice(product.minPrice) : "")}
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
            gameIcon={icon}
            tabs={tabs}
          />
          <div className="pt-6 lg:pt-8">
            <div className="mx-auto w-full max-w-[1208px] px-4 lg:px-6">
              {catalog.temporarilyUnavailable ? (
                <div className="mb-6 text-base text-graytext">
                  <p>این کالا فعلاً موجود نیست.</p>
                  <p className="mt-2">
                    <Link href={parent.path} className="font-bold text-linkblue">
                      {parent.name}
                    </Link>
                  </p>
                  {siblingKeys.length ? (
                    <ul className="mt-3 flex flex-col gap-1">
                      {siblingKeys.slice(0, 8).map((item) => (
                        <li key={item.href}>
                          <Link href={item.href} className="text-linkblue">
                            {item.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
              {gridAmounts.length ? (
                <GiftCardBuyFlow
                  key={handle}
                  regions={catalog.regions}
                  amounts={gridAmounts}
                  productIcon={icon}
                  buyerFieldsByHandle={catalog.buyerFieldsByHandle}
                  initialSkuId={skuId}
                  initialRegion={catalog.initialRegion}
                  itemCategory={steamGift ? "giftcard" : "gamekey"}
                  selectLabel={chrome.selectAmount}
                  valueLabel=""
                  offerTitle={steamGift ? chrome.steamGiftTitle : chrome.offerTitle}
                  deliveryInstructions={chrome.deliveryInstructions}
                  deliveryInstructionsBody={
                    steamGift ? chrome.steamGiftDeliveryBody : chrome.deliveryInstructionsBody
                  }
                />
              ) : catalog.temporarilyUnavailable ? null : (
                <ShopNoResults title={FA.nothingFound} text={FA.shopEmpty} />
              )}
            </div>
            <div className="mx-auto mt-10 flex w-full max-w-[1208px] flex-col gap-10 px-4 lg:mt-16 lg:gap-[128px] lg:px-6">
              <GiftCardProcessSteps title={chrome.processTitle} steps={chrome.processSteps} />
            </div>
            <div className="mx-auto mt-12 w-full max-w-3xl px-4 lg:mt-0 lg:px-3.5">
              <GiftCardFaq items={faqItems} title={chrome.faqTitle} />
              <GiftCardTrustCard
                title={chrome.trustTitle}
                subtitle={chrome.trustSubtitle}
                rows={chrome.trustRows}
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
