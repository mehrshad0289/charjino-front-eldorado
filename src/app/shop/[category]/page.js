import { notFound } from "next/navigation";
import DynamicShopPage from "../../../components/eldorado/DynamicShopPage";
import {
  dedupeShopGameCards,
  hubCardsFromCategory,
  isStoreCategoryKey,
  loadCatalogGroupCards,
  loadMarketGameCards,
  loadStoreCategory,
} from "../../../lib/store-engine";
import JsonLd from "../../../components/seo/json-ld";
import { breadcrumbJsonLd, collectionPageJsonLd, shopHubItemListJsonLd } from "@/lib/json-ld";
import CrawlerLinkList from "../../../components/seo/crawler-link-list";
import { SHOP_KIND_FA } from "@/lib/seo";
import { metadataFromSeo, resolveShopCategorySeo } from "../../../lib/shop-seo";
import { boostingShelfEmpty } from "../../../lib/empty-shelf";

function shopCategoryJsonLd(label, path, description, items = []) {
  const offers = (Array.isArray(items) ? items : [])
    .filter((item) => item?.href && (item.name || item.title))
    .map((item) => ({ href: item.href, title: item.name || item.title }));
  const itemList = shopHubItemListJsonLd({ name: label, path, offers });
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "خانه", path: "/" }, { name: label, path }])} />
      <JsonLd
        data={collectionPageJsonLd({
          name: label,
          description: description || `خرید ${label} از شارژینو.`,
          path,
          itemList,
        })}
      />
      <JsonLd data={itemList} />
      <CrawlerLinkList items={offers} label={label} />
    </>
  );
}

export const instant = false;

export async function generateMetadata({ params }) {
  const { category } = await params;
  const key = String(category || "").toLowerCase();
  if (!isStoreCategoryKey(key)) notFound();
  const seo = await resolveShopCategorySeo(key);
  const label = seo?.h1 || SHOP_KIND_FA[key] || "فروشگاه";
  const emptyBoosting = key === "boosting" && (await boostingShelfEmpty());
  return metadataFromSeo({
    ...(seo || {
      title: `خرید ${label} با تومان | شارژینو`,
      description: `خرید ${label} از شارژینو با پرداخت تومانی. قیمت همان صفحه است؛ پول تا تأیید تحویل نزد ما می‌ماند.`,
      path: `/shop/${key}`,
    }),
    noIndex: seo?.noIndex === true || emptyBoosting,
    follow: emptyBoosting ? true : seo?.follow,
  });
}

export default async function ShopCategoryPage({ params }) {
  const { category } = await params;
  const key = String(category || "").toLowerCase();
  if (!isStoreCategoryKey(key)) notFound();
  const [row, seo] = await Promise.all([loadStoreCategory(key), resolveShopCategorySeo(key)]);
  if (!row) {
    if (key === "gift-cards") {
      const telegram = await loadCatalogGroupCards("telegram", { gift: true });
      const gift = await loadCatalogGroupCards("gift-card", { gift: true });
      const seen = new Set();
      const items = [];
      for (const card of [...telegram, ...gift]) {
        if (!card?.href || seen.has(card.href)) continue;
        seen.add(card.href);
        items.push(card);
      }
      const label = seo?.h1 || "گیفت کارت";
      return (
        <>
          {shopCategoryJsonLd(label, "/shop/gift-cards", seo?.description, items)}
          <DynamicShopPage
            activeCategory="Gift cards"
            title={label}
            description={seo?.body || seo?.description || ""}
            items={items}
            searchable
            categoryKey="gift-cards"
          />
        </>
      );
    }
    if (key === "top-ups") {
      const items = await loadCatalogGroupCards("game-topup");
      const label = seo?.h1 || "شارژ بازی";
      return (
        <>
          {shopCategoryJsonLd(label, "/shop/top-ups", seo?.description, items)}
          <DynamicShopPage
            activeCategory="Top ups"
            title={label}
            description={seo?.body || seo?.description || ""}
            items={items}
            searchable
            categoryKey="top-ups"
          />
        </>
      );
    }
    if (key === "boosting") {
      const items = await loadMarketGameCards("RequestedBoosting", "boosting");
      const label = seo?.h1 || "بوستینگ";
      return (
        <>
          {shopCategoryJsonLd(label, "/shop/boosting", seo?.description, items)}
          <DynamicShopPage
            activeCategory="Boosting"
            title={label}
            description={seo?.body || seo?.description || ""}
            items={items}
            searchable
            categoryKey="boosting"
          />
        </>
      );
    }
    notFound();
  }
  const hubCards = hubCardsFromCategory(row);
  const catalogCards =
    hubCards.length > 0
      ? []
      : row.catalogGroupSlug
        ? await loadCatalogGroupCards(row.catalogGroupSlug, { gift: key === "gift-cards" })
        : [];
  const boundMarketIds = new Set();
  for (const hub of Array.isArray(row.hubs) ? row.hubs : []) {
    for (const tab of Array.isArray(hub?.tabs) ? hub.tabs : []) {
      if (String(tab?.sourceType || "") === "market_game" && tab?.sourceId != null) {
        boundMarketIds.add(String(tab.sourceId));
      }
    }
  }
  const marketCards = (row.marketOffer ? await loadMarketGameCards(row.marketOffer, key) : []).filter(
    (card) => !boundMarketIds.has(String(card.key)),
  );
  const items = dedupeShopGameCards([...hubCards, ...catalogCards, ...marketCards]);
  const label = seo?.h1 || row.label || SHOP_KIND_FA[key] || "فروشگاه";
  return (
    <>
      {shopCategoryJsonLd(label, `/shop/${key}`, seo?.description, items)}
      <DynamicShopPage
        activeCategory={row.navKey || row.label}
        title={label}
        description={seo?.body || seo?.description || ""}
        items={items}
        searchable
        categoryKey={key}
      />
    </>
  );
}
