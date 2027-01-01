import { connection } from "next/server";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import AccountOffersBrowser from "../../../../components/eldorado/AccountOffersBrowser";
import BoostingRequest from "../../../../components/eldorado/BoostingRequest";
import GiftCardShopPage from "../../../../components/eldorado/GiftCardShopPage";
import DynamicShopPage from "../../../../components/eldorado/DynamicShopPage";
import CategoryNav from "../../../../components/eldorado/CategoryNav";
import GiftCardBanner from "../../../../components/eldorado/GiftCardBanner";
import SubscriptionBuyFlow from "../../../../components/eldorado/SubscriptionBuyFlow";
import TopupShopPage from "../../../../components/eldorado/TopupShopPage";
import Footer from "../../../../components/eldorado/Footer";
import ChatBubble from "../../../../components/eldorado/ChatBubble";
import { FA } from "../../../../components/eldorado/data/faCopy";
import { CURRENCY_LISTING_COPY } from "../../../../components/eldorado/data/listingData";
import { GIFT_CARD_IMAGES } from "../../../../components/eldorado/data/giftCardData";
import { toFaDigits } from "../../../../lib/fa-digits";
import {
  activeHubTabKey,
  bannerTabsFromHub,
  withFallbackHubTab,
  loadHubByMarketGame,
  giftHubPlatform,
  isFcFamilyHub,
  topupBannerName,
  topupTabsFromShop,
  isPlayStationPlusPlatform,
  isXboxGamePassPlatform,
  loadGiftCardShop,
  loadProductHub,
  loadTopupShop,
  normalizeGiftPlatform,
  tabForStoreCategory,
} from "../../../../lib/gift-card-shop";
import {
  canonicalShopHubPath,
  MARKET_SHOP_CATEGORIES,
  sameShopPath,
  shopHubPath,
  withCanonicalShopTabs,
} from "../../../../lib/shop-hub-canonical";
import { canonicalTopupHrefKey, topupShopHref } from "../../../../lib/topup-hub";
import { hrefWithSku, skuIdFromQuery } from "../../../../lib/sku-query";
import { serverFetch, ApiError } from "../../../../lib/server-fetcher";
import { apiPaths } from "../../../../lib/api-paths";
import {
  currencyHubKeyForMarket,
  isStoreCategoryKey,
  loadCurrencyOfferGames,
  ITEM_PRICE_PRESETS,
  catalogNumberFacets,
  itemFacetsFromOffers,
  listingToOffer,
  loadItemOfferGames,
  loadMarketFacets,
  loadMarketListingsForHub,
  loadStoreCategoryMeta,
  mergeFacetFields,
  resolveMarketGame,
  storeHubCover,
} from "../../../../lib/store-engine";
import JsonLd from "../../../../components/seo/json-ld";
import {
  breadcrumbJsonLd,
  collectionPageJsonLd,
  faqPageJsonLd,
  shopHubItemListJsonLd,
  shopHubMarketJsonLd,
  shopHubProductJsonLd,
} from "../../../../lib/json-ld";
import CrawlerLinkList from "../../../../components/seo/crawler-link-list";
import ShopHubSeo, { shopHubFaqItems } from "../../../../components/eldorado/ShopHubSeo";
import { consolePlatform, consoleShopKey } from "../../../../lib/console-games";
import { cleanPublicLabel } from "../../../../lib/public-label";
import { metadataFromSeo, resolveShopHubSeo } from "../../../../lib/shop-seo";

export const instant = false;

async function loadBoostForm(gameId) {
  if (!gameId) return null;
  try {
    return await serverFetch(apiPaths.marketBoostForm(gameId));
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return null;
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { category, hub } = await params;
  const key = String(category || "").toLowerCase();
  if (!isStoreCategoryKey(key)) notFound();
  const raw = decodeURIComponent(String(hub || ""));
  const seo = await resolveShopHubSeo(key, raw);
  if (seo?.redirectTo) permanentRedirect(seo.redirectTo);
  if (!seo || seo.missing) notFound();
  return metadataFromSeo(seo);
}

export default async function ShopHubPage({ params, searchParams }) {
  const { category, hub } = await params;
  const query = searchParams ? await searchParams : {};
  const initialSkuId = skuIdFromQuery(query.sku);
  const key = String(category || "").toLowerCase();
  const rawHub = normalizeGiftPlatform(hub) || decodeURIComponent(String(hub || ""));
  const hubKey = key === "top-ups" ? canonicalTopupHrefKey(rawHub) || rawHub : rawHub;
  if (!isStoreCategoryKey(key) || !hubKey) notFound();
  if (MARKET_SHOP_CATEGORIES.includes(key)) {
    const canonical = await canonicalShopHubPath(key, hubKey);
    const current = shopHubPath(key, hubKey);
    if (canonical && current && !sameShopPath(canonical, current)) {
      permanentRedirect(canonical);
    }
  }
  if (key === "gift-cards") {
    const giftSeo = await resolveShopHubSeo(key, hubKey);
    if (giftSeo?.redirectTo) permanentRedirect(giftSeo.redirectTo);
    if (!giftSeo || giftSeo.missing) notFound();
    return <GiftCardShopPage platform={hubKey} initialSkuId={initialSkuId} />;
  }
  if (key === "top-ups" && hubKey !== rawHub) redirect(hrefWithSku(topupShopHref(hubKey), query.sku));
  if (isPlayStationPlusPlatform(hubKey)) redirect(hrefWithSku("/playstation-plus", query.sku));
  if (isXboxGamePassPlatform(hubKey)) redirect(hrefWithSku("/xbox-game-pass", query.sku));
  let topupCatalog = null;
  if (key === "top-ups") {
    topupCatalog = await loadTopupShop(hubKey);
    const catalogHubEarly = await loadProductHub(hubKey);
    const giftHref = String(tabForStoreCategory(catalogHubEarly, "gift-cards")?.href || "");
    const giftShop =
      giftHref.startsWith("/gift-card/") ||
      giftHref === "/playstation-plus" ||
      giftHref === "/xbox-game-pass";
    if ((!topupCatalog.gameName || !topupCatalog.amounts?.length) && giftShop) {
      permanentRedirect(hrefWithSku(giftHref, query.sku));
    }
    if (!topupCatalog.gameName) {
      if (String(catalogHubEarly?.storeCategoryKey || "").toLowerCase() === "currency") {
        redirect(`/shop/currency/${encodeURIComponent(hubKey)}`);
      }
      const currencyGame = await resolveMarketGame("currency", hubKey);
      if (currencyGame) redirect(`/shop/currency/${encodeURIComponent(hubKey)}`);
      notFound();
    }
  } else if (MARKET_SHOP_CATEGORIES.includes(key)) {
    const game = await resolveMarketGame(key, hubKey);
    if (!game) {
      if (key === "currency") {
        const target = await currencyHubKeyForMarket(hubKey);
        if (target && target !== hubKey) redirect(`/shop/currency/${encodeURIComponent(target)}`);
      }
      notFound();
    }
  } else if (key === "games") {
    if (!consoleShopKey(hubKey) && !consolePlatform(hubKey)) notFound();
  }
  await connection();

  const [store, catalogHub] = await Promise.all([
    loadStoreCategoryMeta(key),
    loadProductHub(key === "top-ups" ? hubKey : giftHubPlatform(hubKey) || hubKey),
  ]);
  if (!store) notFound();
  if (key === "top-ups" && String(catalogHub?.storeCategoryKey || "").toLowerCase() === "currency") {
    redirect(`/shop/currency/${encodeURIComponent(hubKey)}`);
  }
  const tab = tabForStoreCategory(catalogHub, key);
  if (tab?.renderer === "code-card") {
    return <GiftCardShopPage platform={tab.sourceId || hubKey} initialSkuId={initialSkuId} />;
  }
  if (tab?.renderer === "subscription") {
    const sourceId = tab.sourceId || hubKey;
    const catalog = await loadGiftCardShop(sourceId, { giftDelivery: tab.deliveryMode || "standard" });
    if (!catalog.amounts?.length) notFound();
    const tabs = bannerTabsFromHub(catalogHub);
    const href = tab.href || `/shop/${key}/${hubKey}`;
    return (
      <>
        <JsonLd
          data={shopHubProductJsonLd({
            name: catalog.bannerName || catalog.gameName || catalogHub.title,
            path: href,
            description: catalog.heroProduct?.description || catalog.subtitle,
            image: catalog.bannerIcon,
            platform: sourceId,
            family: "giftcard",
            amounts: catalog.amounts,
            product: catalog.heroProduct,
            selectedSkuId: initialSkuId,
          })}
        />
        <CategoryNav activeCategory={store.navKey || store.label} />
        <main className="relative py-8">
          <GiftCardBanner
            active={activeHubTabKey(tabs, href, tab.tabKey)}
            gameName={catalog.bannerName || catalog.gameName || catalogHub.title}
            gameIcon={catalog.bannerIcon}
            tabs={tabs}
          />
          <div className="mx-auto mt-8 max-w-[1208px] px-4 lg:px-6">
            <SubscriptionBuyFlow
              regions={catalog.regions}
              amounts={catalog.amounts}
              offerTitle={tab.label || FA.subscription}
              productIcon={catalog.bannerIcon}
              initialSkuId={initialSkuId}
            />
          </div>
        </main>
        <Footer />
        <ChatBubble />
      </>
    );
  }
  if (tab?.renderer === "unit-price") {
    const sourceId = tab.sourceId || hubKey;
    const isTopup =
      key === "top-ups" ||
      tab.tabKey === "top-up" ||
      tab.fulfillmentType === "topup" ||
      tab.catalogGroupSlug === "game-topup";
    const catalog = {
      ...(isTopup
        ? topupCatalog && (sourceId === hubKey || sourceId === topupCatalog.platform)
          ? topupCatalog
          : await loadTopupShop(sourceId)
        : await loadGiftCardShop(sourceId, { giftDelivery: tab.deliveryMode || "standard" })),
    };
    if (!catalog.gameName || !catalog.amounts?.length) notFound();
    const pageHref = `/shop/${key}/${encodeURIComponent(hubKey)}`;
    const href = String(tab.href || "").startsWith("/shop/") ? tab.href : pageHref;
    const tabs = await withCanonicalShopTabs(
      isTopup ? topupTabsFromShop(catalog.shop, bannerTabsFromHub(catalogHub), hubKey) : bannerTabsFromHub(catalogHub),
    );
    if (isTopup) {
      catalog.bannerName = topupBannerName(catalog.shop, hubKey, catalog.bannerName);
      const title = cleanPublicLabel(catalog.bannerName || catalog.gameName || store.label);
      const description = `خرید ارز ${title} از شارژینو با پرداخت تومانی.`;
      return (
        <>
          <JsonLd
            data={breadcrumbJsonLd([
              { name: "خانه", path: "/" },
              { name: key === "currency" ? "ارز" : "شارژ بازی", path: key === "currency" ? "/shop/currency" : "/shop/top-ups" },
              { name: title, path: pageHref },
            ])}
          />
          <JsonLd data={collectionPageJsonLd({ name: `خرید ارز ${title}`, description, path: pageHref })} />
          <TopupShopPage
            catalog={catalog}
            tabs={tabs}
            activeTab={activeHubTabKey(tabs, href, isFcFamilyHub(hubKey) || tabs.some((item) => item.key === hubKey) ? hubKey : tab.tabKey || "top-up")}
            href={pageHref}
            initialSkuId={initialSkuId}
          />
        </>
      );
    }
    return (
      <>
        <JsonLd
          data={shopHubProductJsonLd({
            name: catalog.bannerName || catalog.gameName || catalogHub?.title,
            path: href,
            description: catalog.heroProduct?.description || catalog.subtitle,
            image: catalog.bannerIcon,
            platform: sourceId,
            family: "giftcard",
            amounts: catalog.amounts,
            product: catalog.heroProduct,
          })}
        />
        <CategoryNav activeCategory={store.navKey || store.label} />
        <main className="relative py-8">
          <GiftCardBanner
            active={activeHubTabKey(tabs, href, tab.tabKey || "top-up")}
            gameName={catalog.bannerName || catalog.gameName || catalogHub?.title}
            gameIcon={catalog.bannerIcon}
            tabs={tabs}
          />
          <div className="mx-auto mt-8 max-w-[1208px] px-4 lg:px-6">
            <SubscriptionBuyFlow
              regions={catalog.regions}
              amounts={catalog.amounts}
              offerTitle={tab.label || FA.subscription}
              productIcon={catalog.bannerIcon}
              initialSkuId={initialSkuId}
            />
          </div>
        </main>
        <Footer />
        <ChatBubble />
      </>
    );
  }
  if (key === "top-ups") {
    const catalog = { ...topupCatalog };
    if (!catalog.gameName || !catalog.amounts?.length) notFound();
    const href = `/shop/top-ups/${encodeURIComponent(hubKey)}`;
    const tabs = await withCanonicalShopTabs(
      topupTabsFromShop(catalog.shop, bannerTabsFromHub(catalogHub), hubKey),
    );
    catalog.bannerName = topupBannerName(catalog.shop, hubKey, catalog.bannerName);
    const title = cleanPublicLabel(catalog.bannerName || catalog.gameName || store.label);
    const description = `خرید شارژ ${title} از شارژینو با پرداخت تومانی.`;
    return (
      <>
        <JsonLd
          data={breadcrumbJsonLd([
            { name: "خانه", path: "/" },
            { name: "شارژ بازی", path: "/shop/top-ups" },
            { name: title, path: href },
          ])}
        />
        <JsonLd data={collectionPageJsonLd({ name: `خرید شارژ ${title}`, description, path: href })} />
        <JsonLd
          data={shopHubProductJsonLd({
            name: title,
            path: href,
            description: catalog.heroProduct?.seoDescription || catalog.heroProduct?.description || description,
            image: catalog.bannerIcon,
            platform: hubKey,
            family: "topup",
            amounts: catalog.amounts,
            product: catalog.heroProduct,
          })}
        />
        <TopupShopPage
          catalog={catalog}
          tabs={tabs}
          activeTab={activeHubTabKey(tabs, href, isFcFamilyHub(hubKey) || tabs.some((item) => item.key === hubKey) ? hubKey : "top-up")}
          href={href}
          initialSkuId={initialSkuId}
        />
      </>
    );
  }
  if (key === "currency") {
    const game = await resolveMarketGame(key, hubKey);
    const setups = await loadCurrencyOfferGames();
    const setup = setups.find(
      (row) => game && (String(row.id) === String(game.id) || row.game_name === game.game_name),
    );
    if (setup) {
      const title = cleanPublicLabel(setup.game_name_fa || setup.game_name || store.label);
      const listings = await loadMarketListingsForHub(setup, hubKey, "Currency", 60);
      const offers = listings.items.map((row) => listingToOffer(row, "currency")).filter(Boolean);
      if (!offers.length) {
        /* fall through to catalog top-up or 404 */
      } else {
      const hubRecord = await loadHubByMarketGame(game?.id || setup.game_name, setup.game_name);
      const href = `/shop/currency/${encodeURIComponent(hubKey)}`;
      const tabs = withFallbackHubTab(bannerTabsFromHub(hubRecord), {
        key: "currency",
        label: "ارز بازی",
        href,
      });
      const facets = itemFacetsFromOffers(offers);
      return (
        <>
          <JsonLd
            data={breadcrumbJsonLd([
              { name: "خانه", path: "/" },
              { name: "ارز", path: "/shop/currency" },
              { name: title, path: href },
            ])}
          />
          <JsonLd
            data={collectionPageJsonLd({
              name: `خرید ارز ${title}`,
              description: `خرید ارز ${title} از شارژینو با پرداخت تومانی.`,
              path: href,
              itemList: shopHubItemListJsonLd({ name: `آگهی ارز ${title}`, path: href, offers }),
            })}
          />
          <JsonLd
            data={shopHubMarketJsonLd({
              name: title,
              path: href,
              description: `خرید ارز ${title} از شارژینو با پرداخت تومانی.`,
              image: storeHubCover(store, hubKey, hubRecord, game, setup),
              offers,
              kind: "currency",
            })}
          />
          <JsonLd data={shopHubItemListJsonLd({ name: `آگهی ارز ${title}`, path: href, offers })} />
          <CrawlerLinkList items={offers} label={`آگهی ارز ${title}`} />
          <JsonLd data={faqPageJsonLd(shopHubFaqItems("currency", title))} />
          <CategoryNav activeCategory={store.navKey || "Currency"} />
          <main className="relative">
            <div className="absolute inset-x-0 top-0 z-0 hidden h-[465px] overflow-hidden md:block" aria-hidden="true">
              <img alt="" src={GIFT_CARD_IMAGES.heroBackdrop} className="block h-[465px] w-full object-cover" style={{ objectPosition: "50% 15%" }} />
              <div className="absolute inset-x-0 bottom-0 z-[2] h-[340px] bg-gradient-to-b from-transparent to-page" />
            </div>
            <div className="relative z-10">
              <GiftCardBanner
                active={activeHubTabKey(tabs, href, "currency")}
                iconAlt={title}
                gameName={title}
                gameIcon={storeHubCover(store, hubKey, hubRecord, game, setup)}
                tabs={tabs}
              />
              <AccountOffersBrowser
                offers={offers}
                facets={facets}
                searchPlaceholder="جستجوی ارز"
                countLabel="آگهی ارز"
                foundSuffix="پیدا شد"
                pricePresets={ITEM_PRICE_PRESETS}
              />
              <p className="mx-auto max-w-[1208px] px-4 pb-10 text-[13px] leading-[20px] text-graytext md:px-6">
                {setup.rwt_notice || CURRENCY_LISTING_COPY.rwtFallback}
              </p>
              <div className="mx-auto w-full max-w-[1208px] px-4 md:px-6">
                <ShopHubSeo kind="currency" gameName={title} countLabel={toFaDigits(offers.length)} />
              </div>
            </div>
          </main>
          <Footer />
          <ChatBubble />
        </>
      );
      }
    }
    const target = await currencyHubKeyForMarket(hubKey);
    if (target && target !== hubKey) redirect(`/shop/currency/${encodeURIComponent(target)}`);
  }

  if (key === "boosting") {
    const game = await resolveMarketGame(key, hubKey);
    const title = cleanPublicLabel(game?.game_name_fa || game?.game_name || store.label);
    const hub = await loadHubByMarketGame(game?.id || game?.game_name || hubKey, game?.game_name);
    const href = `/shop/boosting/${encodeURIComponent(hubKey)}`;
    const tabs = withFallbackHubTab(bannerTabsFromHub(hub), {
      key: "boosting",
      label: "بوستینگ",
      href,
    });
    return (
      <>
        <CategoryNav activeCategory={store.navKey || "Boosting"} />
        <main>
          <GiftCardBanner
            active={activeHubTabKey(tabs, href, "boosting")}
            iconAlt={title}
            gameName={title}
            gameIcon={storeHubCover(store, hubKey, hub, game)}
            tabs={tabs}
          />
          <BoostingRequest gameId={game?.id} gameName={title} form={await loadBoostForm(game?.id)} />
        </main>
        <Footer />
        <ChatBubble />
      </>
    );
  }

  const game = await resolveMarketGame(key, hubKey);
  const gameName = game?.game_name || hubKey;
  const listings = await loadMarketListingsForHub(
    game,
    hubKey,
    key === "items" ? "CustomItem" : undefined,
    key === "items" ? 60 : 24,
  );
  const offers = listings.items.map((row) => listingToOffer(row, key)).filter(Boolean);
  let facets = [];
  if (key === "accounts") {
    facets = await loadMarketFacets(gameName);
  } else if (key === "items") {
    const catalogs = await loadItemOfferGames();
    const setup = catalogs.find(
      (row) => game && (String(row.id) === String(game.id) || row.game_name === game.game_name),
    );
    facets = mergeFacetFields(itemFacetsFromOffers(offers), catalogNumberFacets(setup));
  }
  if (key === "accounts" || key === "items") {
    if (!offers.length && !listings.failed) notFound();
    const title = cleanPublicLabel(game?.game_name_fa || game?.game_name || store.label);
    const hub = await loadHubByMarketGame(game?.id || gameName, game?.game_name || gameName);
    const href = `/shop/${key}/${encodeURIComponent(hubKey)}`;
    const tabKey = key === "items" ? "items" : "accounts";
    const tabs = await withCanonicalShopTabs(
      withFallbackHubTab(bannerTabsFromHub(hub), {
        key: tabKey,
        label: key === "items" ? "آیتم" : "اکانت",
        href,
      }),
    );
    return (
      <>
        <JsonLd
          data={breadcrumbJsonLd([
            { name: "خانه", path: "/" },
            { name: key === "items" ? "آیتم" : "اکانت", path: `/shop/${key}` },
            { name: title, path: href },
          ])}
        />
        <JsonLd
          data={collectionPageJsonLd({
            name: `خرید ${key === "items" ? "آیتم" : "اکانت"} ${title}`,
            description: `خرید ${key === "items" ? "آیتم" : "اکانت"} ${title} از شارژینو با پرداخت تومانی.`,
            path: href,
            itemList: shopHubItemListJsonLd({
              name: `${key === "items" ? "آیتم‌های" : "آگهی‌های اکانت"} ${title}`,
              path: href,
              offers,
            }),
          })}
        />
        <CrawlerLinkList
          items={offers}
          label={`${key === "items" ? "آیتم‌های" : "آگهی‌های اکانت"} ${title}`}
        />
        <JsonLd
          data={shopHubMarketJsonLd({
            name: title,
            path: href,
            description: `خرید ${key === "items" ? "آیتم" : "اکانت"} ${title} از شارژینو با پرداخت تومانی.`,
            image: storeHubCover(store, hubKey, hub, game),
            offers,
            kind: key,
          })}
        />
        <JsonLd
          data={shopHubItemListJsonLd({
            name: `${key === "items" ? "آیتم‌های" : "آگهی‌های اکانت"} ${title}`,
            path: href,
            offers,
          })}
        />
        <JsonLd data={faqPageJsonLd(shopHubFaqItems(key === "items" ? "items" : "accounts", title))} />
        <CategoryNav activeCategory={store.navKey || (key === "items" ? "Items" : "Accounts")} />
        <main className="relative">
          <div className="absolute inset-x-0 top-0 z-0 hidden h-[465px] overflow-hidden md:block" aria-hidden="true">
            <img alt="" src={GIFT_CARD_IMAGES.heroBackdrop} className="block h-[465px] w-full object-cover" style={{ objectPosition: "50% 15%" }} />
            <div className="absolute inset-x-0 bottom-0 z-[2] h-[340px] bg-gradient-to-b from-transparent to-page" />
          </div>
          <div className="relative z-10">
            <GiftCardBanner
              active={activeHubTabKey(tabs, href, tabKey)}
              iconAlt={title}
              gameName={title}
              gameIcon={storeHubCover(store, hubKey, hub, game)}
              tabs={tabs}
            />
            <AccountOffersBrowser
              offers={offers}
              facets={facets}
              searchPlaceholder={key === "items" ? "جستجوی آیتم" : "جستجوی اکانت"}
              countLabel={key === "items" ? "آیتم" : "آگهی"}
              foundSuffix={key === "items" ? "پیدا شد" : ""}
              pricePresets={key === "items" ? ITEM_PRICE_PRESETS : []}
            />
            <div className="mx-auto w-full max-w-[1208px] px-4 md:px-6">
              <ShopHubSeo
                kind={key === "items" ? "items" : "accounts"}
                gameName={title}
                countLabel={toFaDigits(offers.length)}
              />
            </div>
          </div>
        </main>
        <Footer />
        <ChatBubble />
      </>
    );
  }
  if (key === "currency") {
    const catalog = await loadTopupShop(hubKey);
    if (catalog.gameName && catalog.amounts?.length) {
      const href = `/shop/currency/${encodeURIComponent(hubKey)}`;
      catalog.bannerName = topupBannerName(catalog.shop, hubKey, catalog.bannerName);
      const title = cleanPublicLabel(catalog.bannerName || catalog.gameName || store.label);
      const description = `خرید ارز ${title} از شارژینو با پرداخت تومانی.`;
      const tabs = await withCanonicalShopTabs(
        topupTabsFromShop(catalog.shop, bannerTabsFromHub(catalogHub), hubKey),
      );
      return (
        <>
          <JsonLd
            data={breadcrumbJsonLd([
              { name: "خانه", path: "/" },
              { name: "ارز", path: "/shop/currency" },
              { name: title, path: href },
            ])}
          />
          <JsonLd data={collectionPageJsonLd({ name: `خرید ارز ${title}`, description, path: href })} />
          <JsonLd
            data={shopHubProductJsonLd({
              name: title,
              path: href,
              description: catalog.heroProduct?.seoDescription || catalog.heroProduct?.description || description,
              image: catalog.bannerIcon,
              platform: hubKey,
              family: "topup",
              amounts: catalog.amounts,
              product: catalog.heroProduct,
            })}
          />
          <TopupShopPage
            catalog={catalog}
            tabs={tabs}
            activeTab={activeHubTabKey(tabs, href, isFcFamilyHub(hubKey) || tabs.some((item) => item.key === hubKey) ? hubKey : "top-up")}
            href={href}
            initialSkuId={initialSkuId}
          />
        </>
      );
    }
  }

  if (!offers.length && !listings.failed) notFound();
  const seo = await resolveShopHubSeo(key, hubKey);
  const gameTitle = cleanPublicLabel(game?.game_name_fa || game?.game_name || store.label);
  const heading = seo?.h1 || gameTitle;
  const fallbackHref = `/shop/${key}/${encodeURIComponent(hubKey)}`;
  const fallbackKind = key === "currency" ? "currency" : key === "items" ? "items" : "accounts";
  const fallbackDescription =
    seo?.description || `خرید ${heading} از شارژینو با پرداخت تومانی.`;
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "خانه", path: "/" },
          { name: store.label || key, path: `/shop/${key}` },
          { name: gameTitle, path: fallbackHref },
        ])}
      />
      <JsonLd
        data={collectionPageJsonLd({
          name: heading,
          description: fallbackDescription,
          path: fallbackHref,
          itemList: shopHubItemListJsonLd({ name: heading, path: fallbackHref, offers }),
        })}
      />
      <CrawlerLinkList items={offers} label={heading} />
      <JsonLd
        data={shopHubMarketJsonLd({
          name: gameTitle,
          path: fallbackHref,
          description: fallbackDescription,
          image: storeHubCover(store, hubKey, catalogHub, game),
          offers,
          kind: fallbackKind,
        })}
      />
      <JsonLd data={faqPageJsonLd(shopHubFaqItems(fallbackKind, gameTitle))} />
      <DynamicShopPage
        activeCategory={store.navKey || store.label}
        title={heading}
        offers={offers}
      />
    </>
  );
}
