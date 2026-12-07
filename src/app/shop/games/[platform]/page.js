import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import CategoryNav from "../../../../components/eldorado/CategoryNav";
import Footer from "../../../../components/eldorado/Footer";
import ChatBubble from "../../../../components/eldorado/ChatBubble";
import AccountOffersBrowser from "../../../../components/eldorado/AccountOffersBrowser";
import GiftCardBanner from "../../../../components/eldorado/GiftCardBanner";
import { GIFT_CARD_IMAGES } from "../../../../components/eldorado/data/giftCardData";
import { getConsoles, getConsoleSchema } from "../../../../actions/market.actions";
import {
  consoleOfferFacets,
  consolePlatform,
  consoleShopKey,
  defaultConsoleSchemaFields,
  labelConsoleOffer,
  schemaConsoleFacets,
} from "../../../../lib/console-games";
import { activeHubTabKey, bannerTabsFromHub, loadProductHub, tabForStoreCategory, withFallbackHubTab, withRegionGiftCardTabs } from "../../../../lib/gift-card-shop";
import { productHref } from "../../../../lib/format-toman";
import { listingToOffer, loadPlatformListings } from "../../../../lib/store-engine";
import {
  GAME_KEY_PAGE_SIZE,
  catalogPlatformForGameKeys,
  loadGameKeyProducts,
  showGameKeyCatalog,
} from "../../../../lib/game-key-shop";
import { parseShopPage, shopPageHref } from "../../../../lib/shop-pagination";
import GameKeyProductGrid from "../../../../components/eldorado/GameKeyProductGrid";
import GameKeyInfiniteList from "../../../../components/eldorado/GameKeyInfiniteList";
import ShopPagination from "../../../../components/eldorado/ShopPagination";
import { metadataFromSeo, resolveShopHubSeo } from "../../../../lib/shop-seo";
import JsonLd from "../../../../components/seo/json-ld";
import { breadcrumbJsonLd, collectionPageJsonLd, shopHubItemListJsonLd } from "../../../../lib/json-ld";
import CrawlerLinkList from "../../../../components/seo/crawler-link-list";
import ShopHubSeo from "../../../../components/eldorado/ShopHubSeo";
import { toFaDigits } from "../../../../lib/fa-digits";
import { gamesPlatformShelfEmpty } from "../../../../lib/empty-shelf";

export const instant = false;

export async function generateMetadata({ params, searchParams }) {
  const { platform } = await params;
  const query = searchParams ? await searchParams : {};
  const key = consoleShopKey(platform);
  const row = consolePlatform(key);
  const seo = await resolveShopHubSeo("games", key || String(platform || ""));
  const name = row?.title || key || "بازی";
  const page = parseShopPage(query.page);
  const q = typeof query.q === "string" ? query.q.trim() : "";
  const emptyShelf = key && page === 1 && !q ? await gamesPlatformShelfEmpty(key) : false;
  return metadataFromSeo({
    ...(seo || {}),
    title: seo?.title || `خرید بازی ${name} با تومان | شارژینو`,
    description: seo?.description || `خرید بازی ${name} از شارژینو با پرداخت تومانی.`,
    path: shopPageHref(`/shop/games/${key || String(platform || "")}`, page, { q }),
    noIndex: Boolean(q) || seo?.noIndex === true || emptyShelf,
    follow: emptyShelf ? true : seo?.follow,
  });
}

export default async function ConsolePlatformPage({ params, searchParams }) {
  const { platform } = await params;
  const query = await searchParams;
  const requested = String(platform || "").toLowerCase();
  const hubKey = consoleShopKey(requested);
  if (!hubKey) notFound();
  if (hubKey !== requested) redirect(`/shop/games/${hubKey}`);

  const row = consolePlatform(hubKey);
  if (!row) notFound();
  const [catalog, schema] = await Promise.all([getConsoles(), getConsoleSchema(hubKey)]);
  const apiRow = catalog.ok ? catalog.items.find((item) => item.platform === hubKey) : null;
  const sell = apiRow ? Boolean(apiRow.sell_enabled) : Boolean(row.sell);
  const titleFa = apiRow?.title_fa || row.title;
  const hub = await loadProductHub(hubKey);
  const tabs = await withRegionGiftCardTabs(
    withFallbackHubTab(
      bannerTabsFromHub(hub).filter((tab) =>
        ["games", "gift-cards", "subscription", "game-pass", "instant-use"].includes(tab.key),
      ),
      { key: "games", label: "بازی", href: `/shop/games/${hubKey}` },
    ),
  );
  const href = `/shop/games/${hubKey}`;
  const q = typeof query.q === "string" ? query.q.trim() : "";
  const page = parseShopPage(query.page);
  const gamesTab = tabForStoreCategory(hub, "games");
  const showKeys = showGameKeyCatalog({ shopSlug: hubKey, sell, gamesTab });
  const keyPlatform = catalogPlatformForGameKeys(hubKey, gamesTab);
  const [listings, keyPage] = await Promise.all([
    sell
      ? loadPlatformListings({
          platform: hubKey,
          offer: "ConsoleGame",
          q,
          page: showKeys ? 1 : page,
          perPage: GAME_KEY_PAGE_SIZE,
        })
      : Promise.resolve({ items: [], meta: null }),
    showKeys
      ? loadGameKeyProducts({
          platform: keyPlatform,
          q,
          page,
          perPage: GAME_KEY_PAGE_SIZE,
        })
      : Promise.resolve({ items: [], page, totalPages: 1, total: 0 }),
  ]);
  const keys = keyPage.items;
  const listingPages = Math.max(1, Number(listings.meta?.totalPages) || 1);
  if (page > 1 && keys.length === 0 && (!sell || showKeys || page > listingPages)) notFound();
  const offers = listings.items
    .map((item) => listingToOffer(item, "games"))
    .filter(Boolean)
    .map(labelConsoleOffer);
  const schemaFields = schema.ok && schema.fields?.length ? schema.fields : defaultConsoleSchemaFields(hubKey);
  const facets = schemaFields.length ? schemaConsoleFacets(schemaFields, offers) : consoleOfferFacets(hubKey, offers);
  const keyLinks = keys.map((item) => ({ href: item.href || productHref(item.handle), title: item.name }));
  const pageHref = shopPageHref(href, page, { q });

  return (
    <div className="min-h-screen bg-page text-ink">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "خانه", path: "/" },
          { name: "بازی", path: "/shop/games" },
          { name: titleFa, path: href },
        ])}
      />
      <JsonLd
        data={collectionPageJsonLd({
          name: `خرید بازی ${titleFa}`,
          description: row.text,
          path: pageHref,
          itemList: shopHubItemListJsonLd({
            name: `بازی ${titleFa}`,
            path: pageHref,
            offers: keyLinks.length ? keyLinks : offers,
          }),
        })}
      />
      <JsonLd
        data={shopHubItemListJsonLd({
          name: `بازی ${titleFa}`,
          path: pageHref,
          offers: keyLinks.length ? keyLinks : offers,
        })}
      />
      <CrawlerLinkList items={offers} label={`آگهی بازی ${titleFa}`} />
      <CrawlerLinkList items={keyLinks} label={`کلید بازی ${titleFa}`} />
      <CategoryNav activeCategory="Games" />
      <main className="relative">
        <div className="absolute inset-x-0 top-0 z-0 hidden h-[465px] overflow-hidden md:block" aria-hidden="true">
          <img alt="" src={GIFT_CARD_IMAGES.heroBackdrop} width={1920} height={465} loading="lazy" className="block h-[465px] w-full object-cover" style={{ objectPosition: "50% 15%" }} />
          <div className="absolute inset-x-0 bottom-0 z-[2] h-[340px] bg-gradient-to-b from-transparent to-page" />
        </div>
        <div className="relative z-10">
          <GiftCardBanner
            active={activeHubTabKey(tabs, href, "games")}
            iconAlt={titleFa}
            gameName={titleFa}
            gameIcon={row.image || ""}
            tabs={tabs}
          />
          {sell ? (
            <>
              <AccountOffersBrowser
                offers={offers}
                facets={facets}
                searchPlaceholder="جستجوی بازی"
                countLabel="آگهی"
                foundSuffix=""
              />
              <div className="mx-auto w-full max-w-[1208px] px-4 md:px-6">
                <ShopHubSeo kind="games" gameName={titleFa} countLabel={toFaDigits(offers.length || keys.length)} />
              </div>
              {!showKeys ? <ShopPagination path={href} page={page} totalPages={listingPages} q={q} /> : null}
            </>
          ) : (
            <div className="mx-auto w-full max-w-[1208px] px-4 py-8 md:px-6">
              <p className="max-w-[640px] text-[15px] leading-7 text-graytext">{row.text}</p>
              {row.services?.length ? (
                <ul className="mt-4 flex flex-col gap-2">
                  {row.services.map((service) => (
                    <li key={service.href + service.title}>
                      <Link href={service.href} className="text-[15px] font-bold text-linkblue">
                        {service.title}
                      </Link>
                      <span className="ms-2 text-[14px] text-graytext">{service.text}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <form className="mt-6 flex flex-wrap gap-2" action={href}>
                <input
                  name="q"
                  defaultValue={q}
                  placeholder="اسم بازی"
                  aria-label="اسم بازی"
                  className="h-[42px] w-full max-w-[360px] rounded-lg bg-white px-3 text-[14px]"
                />
                <button type="submit" className="h-[42px] rounded-lg bg-brand px-4 text-[14px] font-bold text-ink">
                  جستجو
                </button>
              </form>
            </div>
          )}
          {keys.length ? (
            <div className="mx-auto mt-8 w-full max-w-[1208px] px-4 pb-8 md:px-6">
              <GameKeyProductGrid items={keys} eagerCount={page === 1 ? 4 : 0} />
              <GameKeyInfiniteList
                platform={keyPlatform}
                q={q}
                page={keyPage.page}
                totalPages={keyPage.totalPages}
              />
              <ShopPagination path={href} page={keyPage.page} totalPages={keyPage.totalPages} q={q} />
            </div>
          ) : null}
        </div>
      </main>
      <Footer />
      <ChatBubble />
    </div>
  );
}
