import { cache } from "react";
import { apiPaths } from "./api-paths";
import { serverFetch, ApiError } from "./server-fetcher";
import {
  giftShopHref,
  loadGiftCardShop,
  loadTopupShop,
  normalizeGiftPlatform,
} from "./gift-card-shop";
import { canonicalShopHubPath, MARKET_SHOP_CATEGORIES, shopHubPath } from "./shop-hub-canonical";
import { canonicalTopupHrefKey } from "./topup-hub";
import { isStoreCategoryKey, loadStoreCategoryMeta, resolveMarketGame } from "./store-engine";
import { consolePlatform } from "./console-games";
import { buildMetadata, SHOP_KIND_FA } from "./seo";

export const CATALOG_GROUP_BY_SHOP_KEY = {
  "gift-cards": "gift-card",
  "top-ups": "game-topup",
  games: "game-keys",
};

function asRecord(value) {
  return value && typeof value === "object" ? value : {};
}

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function clipMeta(text, max = 160) {
  return asString(text).replace(/\s+/g, " ").trim().slice(0, max);
}

export function headingFromSeoTitle(title) {
  return asString(title)
    .replace(/\s*[|\-–]\s*قیمت مناسب\s*[|\-–]\s*شارژینو\s*$/u, "")
    .replace(/\s*[|\-–]\s*شارژینو\s*$/u, "")
    .replace(/\s*[|\-–]\s*قیمت مناسب\s*$/u, "")
    .trim();
}

export function shopKindLabel(categoryKey) {
  return SHOP_KIND_FA[asString(categoryKey).toLowerCase()] || "";
}

export function catalogGroupSlugForShop(categoryKey) {
  return CATALOG_GROUP_BY_SHOP_KEY[asString(categoryKey).toLowerCase()] || "";
}

export const loadCatalogGroups = cache(async () => {
  try {
    const data = await serverFetch(apiPaths.catalogCategories);
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.items)) return data.items;
    return [];
  } catch (error) {
    if (error instanceof ApiError) return [];
    throw error;
  }
});

export async function loadCatalogGroupSeo(slug) {
  const id = asString(slug).toLowerCase();
  if (!id) return null;
  const groups = await loadCatalogGroups();
  const row = groups.find((item) => asString(asRecord(item).slug).toLowerCase() === id);
  return row ? asRecord(row) : null;
}

function fallbackCategoryDescription(label) {
  return `خرید ${label} از شارژینو. آگهی‌ها و محصولات واقعی همین صفحه است.`;
}

function fallbackHubDescription(kind, name) {
  if (!kind) return `صفحه ${name} در شارژینو.`;
  return `خرید ${kind} ${name} در شارژینو. مشخصات و قیمت همان صفحه است.`;
}

export function pickDocumentSeo({
  seoTitle,
  seoDescription,
  description,
  fallbackTitle,
  fallbackDescription,
  path,
  image,
  noIndex = false,
} = {}) {
  const title = asString(seoTitle) || asString(fallbackTitle);
  const metaDescription =
    clipMeta(seoDescription) || clipMeta(description) || asString(fallbackDescription);
  return {
    title,
    description: metaDescription,
    h1: headingFromSeoTitle(seoTitle) || headingFromSeoTitle(fallbackTitle) || title,
    path,
    image: asString(image) || undefined,
    noIndex: noIndex === true,
    body: asString(description),
  };
}

export function metadataFromSeo(seo) {
  const rec = asRecord(seo);
  if (!rec.title) return {};
  return buildMetadata({
    title: rec.title,
    description: rec.description,
    path: rec.path || "/",
    image: rec.image,
    noIndex: rec.noIndex === true,
  });
}

export async function resolveShopCategorySeo(categoryKey) {
  const key = asString(categoryKey).toLowerCase();
  if (!isStoreCategoryKey(key)) return null;
  const [store, group] = await Promise.all([
    loadStoreCategoryMeta(key),
    loadCatalogGroupSeo(catalogGroupSlugForShop(key)),
  ]);
  const label = asString(store?.label) || shopKindLabel(key) || "فروشگاه";
  const path = `/shop/${key}`;
  return pickDocumentSeo({
    seoTitle: group?.seoTitle,
    seoDescription: group?.seoDescription,
    description: group?.description,
    fallbackTitle: `${label} | شارژینو`,
    fallbackDescription: fallbackCategoryDescription(label),
    path,
  });
}

export async function resolveShopHubSeo(categoryKey, hub) {
  const key = asString(categoryKey).toLowerCase();
  const raw = decodeURIComponent(asString(hub));
  if (!isStoreCategoryKey(key) || !raw) return null;
  const kind = shopKindLabel(key);
  const currentPath = shopHubPath(key, raw) || `/shop/${key}/${encodeURIComponent(raw)}`;

  if (key === "top-ups") {
    const hubKey = canonicalTopupHrefKey(raw) || normalizeGiftPlatform(raw) || raw;
    const shop = await loadTopupShop(hubKey);
    const group = await loadCatalogGroupSeo(hubKey);
    const name = asString(shop?.bannerName) || asString(shop?.gameName) || asString(group?.title) || hubKey;
    return {
      ...pickDocumentSeo({
        seoTitle: shop?.seoTitle || group?.seoTitle,
        seoDescription: shop?.seoDescription || group?.seoDescription,
        description: shop?.heroProduct?.description || shop?.shop?.description || group?.description,
        fallbackTitle: kind ? `خرید ${kind} ${name} | شارژینو` : `${name} | شارژینو`,
        fallbackDescription: fallbackHubDescription(kind, name),
        path: `/shop/top-ups/${encodeURIComponent(hubKey)}`,
        image: shop?.bannerIcon,
        noIndex: shop?.indexable === false,
      }),
      name,
      kind,
      redirectTo: hubKey !== raw ? `/shop/top-ups/${encodeURIComponent(hubKey)}` : "",
    };
  }

  if (key === "gift-cards") {
    const id = normalizeGiftPlatform(raw) || raw;
    const shop = await loadGiftCardShop(id);
    const family = asString(shop?.familyId) || id;
    const group = (await loadCatalogGroupSeo(id)) || (await loadCatalogGroupSeo(family));
    const href = asString(shop?.redirectTo) || asString(shop?.canonicalHref) || giftShopHref(id);
    const name = asString(shop?.bannerName) || asString(shop?.gameName) || asString(group?.title) || id;
    return {
      ...pickDocumentSeo({
        seoTitle: shop?.seoTitle || group?.seoTitle,
        seoDescription: shop?.seoDescription || group?.seoDescription,
        description: shop?.description || group?.description,
        fallbackTitle: kind ? `خرید ${kind} ${name} | شارژینو` : `${name} | شارژینو`,
        fallbackDescription: fallbackHubDescription(kind, name),
        path: href || currentPath,
        image: shop?.bannerIcon,
        noIndex: shop?.indexable === false,
      }),
      name,
      kind,
      redirectTo: href && href !== currentPath ? href : "",
    };
  }

  if (MARKET_SHOP_CATEGORIES.includes(key)) {
    const game = await resolveMarketGame(key, raw);
    const name = asString(game?.game_name_fa) || asString(game?.game_name) || raw;
    const canonical = (await canonicalShopHubPath(key, raw)) || currentPath;
    return {
      ...pickDocumentSeo({
        fallbackTitle: kind ? `خرید ${kind} ${name} | شارژینو` : `${name} | شارژینو`,
        fallbackDescription: fallbackHubDescription(kind, name),
        path: canonical,
      }),
      name,
      kind,
      redirectTo: canonical && canonical !== currentPath ? canonical : "",
    };
  }

  if (key === "games") {
    const group = await loadCatalogGroupSeo("game-keys");
    const row = consolePlatform(raw);
    const name = asString(row?.title) || raw;
    return {
      ...pickDocumentSeo({
        seoDescription: group?.seoDescription,
        description: group?.description || asString(row?.text),
        fallbackTitle: `خرید بازی ${name} | شارژینو`,
        fallbackDescription: asString(row?.text) || fallbackHubDescription("بازی", name),
        path: `/shop/games/${encodeURIComponent(raw)}`,
      }),
      name,
      kind: "بازی",
      redirectTo: "",
    };
  }

  return pickDocumentSeo({
    fallbackTitle: kind ? `خرید ${kind} ${raw} | شارژینو` : `${raw} | شارژینو`,
    fallbackDescription: fallbackHubDescription(kind, raw),
    path: currentPath,
  });
}
