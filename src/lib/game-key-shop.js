import { cache } from "react";
import { serverFetch, ApiError } from "./server-fetcher";
import { burstAsync } from "./request-burst";
import { apiPaths } from "./api-paths";
import { catalogNeedsIdAck } from "./catalog-checkout";
import { formatTomanPrice, productHref } from "./format-toman";
import { hrefWithSku } from "./sku-query";
import { withVariantPaths } from "./sku-variant";
import { preferFaTitle } from "./catalog-region";
import {
  CONSOLE_PLATFORMS,
  GAME_KEY_LAUNCHERS,
  consolePlatform,
  consoleShopKey,
} from "./console-games";
import {
  isGameKeyProduct,
  isSteamGiftsProduct,
  loadProductHub,
  tabForStoreCategory,
} from "./gift-card-shop";
import { hubCardsFromCategory, loadStoreCategory } from "./store-engine";

export { GAME_KEY_LAUNCHERS };

const LAUNCHER_SET = new Set(GAME_KEY_LAUNCHERS);
export const GAME_KEY_PAGE_SIZE = 20;

function asRecord(value) {
  return value && typeof value === "object" ? value : {};
}

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function stripRegion(title) {
  return asString(title).replace(/\s*\([^)]*\)\s*$/, "").trim();
}

export function isCatalogKeyProduct(product) {
  return isGameKeyProduct(product) || isSteamGiftsProduct(product);
}

export function catalogKeyHubKey(product) {
  const rec = asRecord(product);
  const platform = asString(rec.platform).toLowerCase();
  if (isGameKeyLauncher(platform) || consolePlatform(platform)) return platform;
  return consoleShopKey(platform) || "pc";
}

export function catalogKeyShopFromProduct(product) {
  const rec = asRecord(product);
  const handle = asString(rec.handle);
  const gameName =
    stripRegion(preferFaTitle(rec)) || stripRegion(rec.title) || stripRegion(rec.titleEn) || handle;
  const thumbnail = asString(rec.thumbnail) || asString(rec.imageUrl) || asString(rec.image);
  const skus = Array.isArray(rec.skus) ? rec.skus : [];
  const regions = [];
  const seenRegion = new Set();
  const amounts = [];
  const orderable = rec.isOrderable !== false && rec.available !== false && !rec.temporarilyUnavailable;

  for (const raw of skus) {
    const sku = asRecord(raw);
    const price = Number(sku.price);
    const name = asString(sku.name) || asString(sku.nameEn);
    if (!Number.isFinite(price) || price <= 0) continue;
    const region = asString(sku.region) || asString(rec.region);
    if (region && !seenRegion.has(region)) {
      seenRegion.add(region);
      regions.push(region);
    }
    const face = sku.face && typeof sku.face === "object" ? sku.face : null;
    const shopHref = handle ? productHref(handle) : "";
    amounts.push({
      key: `${handle}:${sku.id || name}`,
      skuId: sku.id || null,
      priceToman: price,
      orderable,
      label: name || gameName,
      faceLabel: asString(face?.label),
      usdLabel: asString(face?.usdLabel),
      faceCurrency: asString(face?.currency),
      faceApproximate: face?.approximate === true,
      from: formatTomanPrice(price),
      img: thumbnail,
      region,
      path: asString(sku.path),
      variantSlug: asString(sku.variantSlug),
      href: asString(sku.path) || (sku.id && shopHref ? hrefWithSku(shopHref, sku.id) : shopHref || null),
      handle,
      code: asString(sku.code),
      name,
      nameEn: asString(sku.nameEn || sku.name_en),
      instantUse: rec.instantUse === true,
      needsIdAck: catalogNeedsIdAck(rec),
    });
  }

  regions.sort((a, b) => a.localeCompare(b, "fa"));
  const shopHref = handle ? productHref(handle) : "";
  const routedAmounts = withVariantPaths(amounts, shopHref);

  return {
    gameName,
    bannerIcon: thumbnail,
    regions,
    amounts: routedAmounts,
    allAmounts: routedAmounts,
    buyerFieldsByHandle: handle
      ? { [handle]: Array.isArray(rec.inputFields) ? rec.inputFields : [] }
      : {},
    heroProduct: rec,
    subtitle: asString(rec.subtitle) || asString(rec.shortDescription),
    seoTitle: asString(rec.seoTitle),
    seoDescription: asString(rec.seoDescription),
    description: asString(rec.description),
    indexable: rec.indexable !== false,
    initialRegion: asString(rec.region) || regions[0] || "",
    platform: asString(rec.platform),
    temporarilyUnavailable: rec.temporarilyUnavailable === true,
    kind: isSteamGiftsProduct(rec) ? "steam-gift" : "gamekey",
  };
}

export function isGameKeyLauncher(value) {
  return LAUNCHER_SET.has(asString(value).toLowerCase());
}

/** Hub slug for /shop/games/{slug}. Steam/EA/Rockstar stay their own hubs. */
export function gameKeyShopSlug(value) {
  const id = asString(value).toLowerCase();
  if (!id) return "";
  if (consolePlatform(id) || isGameKeyLauncher(id)) return id;
  return "";
}

export function isGameKeyCatalogTab(tab) {
  const rec = asRecord(tab);
  const fulfillment = asString(rec.fulfillmentType).toLowerCase();
  const group = asString(rec.catalogGroupSlug).toLowerCase();
  return fulfillment === "gamekey" || group === "game-keys";
}

export function catalogPlatformForGameKeys(shopSlug, gamesTab) {
  const fromTab = asString(asRecord(gamesTab).sourceId).toLowerCase();
  if (fromTab) return fromTab;
  const id = asString(shopSlug).toLowerCase();
  if (id === "pc") return "pc";
  if (isGameKeyLauncher(id) || consolePlatform(id)) return id;
  return consoleShopKey(id) || id;
}

export function showGameKeyCatalog({ shopSlug, sell, gamesTab }) {
  if (isGameKeyCatalogTab(gamesTab)) return true;
  if (isGameKeyLauncher(shopSlug) || shopSlug === "pc") return true;
  return !sell;
}

function mapGameKeyCard(item) {
  const rec = asRecord(item);
  const handle = asString(rec.handle);
  const name = preferFaTitle(rec) || asString(rec.title);
  if (!handle || !name) return null;
  return {
    handle,
    name,
    price: formatTomanPrice(rec.minPrice),
    img: asString(rec.thumbnail) || asString(rec.imageUrl),
    href: productHref(handle),
  };
}

export async function loadIndexableGameKeyCards(limit = 24) {
  const size = Math.min(100, Math.max(1, Number(limit) || 24));
  try {
    const payload = await serverFetch(
      apiPaths.catalogProducts({
        category: "game-keys",
        page: 1,
        perPage: size,
        indexable: 1,
      }),
    );
    return (Array.isArray(payload?.items) ? payload.items : []).map(mapGameKeyCard).filter(Boolean).slice(0, size);
  } catch (error) {
    if (error instanceof ApiError) return [];
    throw error;
  }
}

export async function loadGameKeyProducts({ platform, q, page = 1, perPage = GAME_KEY_PAGE_SIZE } = {}) {
  const id = asString(platform).toLowerCase();
  const current = Math.max(1, Number(page) || 1);
  const size = Math.min(100, Math.max(1, Number(perPage) || GAME_KEY_PAGE_SIZE));
  return burstAsync(
    `game-keys:${id}:${asString(q)}:${current}:${size}`,
    () => loadGameKeyProductsCached(id, asString(q), current, size),
  );
}

const loadGameKeyProductsCached = cache(async function loadGameKeyProductsCached(id, q, current, size) {
  try {
    const payload = await serverFetch(
      apiPaths.catalogProducts({
        category: "game-keys",
        platform: id || undefined,
        q: q || undefined,
        page: current,
        perPage: size,
      }),
    );
    const items = (Array.isArray(payload?.items) ? payload.items : []).map(mapGameKeyCard).filter(Boolean);
    const meta = asRecord(payload?.meta);
    const total = Number(meta.total);
    const totalPages = Number(meta.totalPages);
    return {
      items,
      total: Number.isFinite(total) ? total : items.length,
      totalPages: Number.isFinite(totalPages) && totalPages > 0 ? totalPages : 1,
      page: current,
    };
  } catch (error) {
    if (error instanceof ApiError) return { items: [], total: 0, totalPages: 1, page: current };
    throw error;
  }
});

export async function loadGameKeyShopContext(platform) {
  const slug = gameKeyShopSlug(platform) || asString(platform).toLowerCase();
  const [hub, row] = await Promise.all([loadProductHub(slug), Promise.resolve(consolePlatform(slug))]);
  const gamesTab = tabForStoreCategory(hub, "games");
  return { slug, hub, row, gamesTab };
}

export async function gamesLandingCards() {
  const consoles = CONSOLE_PLATFORMS.map((row) => ({
    key: row.key,
    title: row.title,
    text: row.text,
    img: row.image,
    href: `/shop/games/${row.key}`,
  }));
  const seen = new Set(consoles.map((row) => row.href));
  let cards = [];
  try {
    cards = hubCardsFromCategory(await loadStoreCategory("games"));
  } catch {
    cards = [];
  }
  const extra = [];
  for (const card of cards) {
    const href = asString(card.href);
    if (!href.startsWith("/shop/games/") || seen.has(href)) continue;
    seen.add(href);
    extra.push({
      key: asString(card.key) || href,
      title: asString(card.hubTitle) || asString(card.name),
      text: asString(card.tag),
      img: asString(card.img),
      href,
    });
  }
  return [...consoles, ...extra.filter((row) => row.title)];
}
