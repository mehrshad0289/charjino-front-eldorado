import { cache } from "react";
import { serverFetch, ApiError } from "./server-fetcher";
import { burstAsync } from "./request-burst";
import { apiPaths } from "./api-paths";
import { ensureAccessToken } from "./ensure-access-token";
import { getBackendUrl } from "./env";
import { toFaDigits } from "./fa-digits";
import { productHref } from "./format-toman";
import { formatTomanInWords } from "./price";
import {
  giftCardPathKey,
  giftShopGroupKey,
  isGiftShopProduct,
  loadHubByMarketGame,
  loadProductHub,
  storefrontProductHref,
  tabForStoreCategory,
} from "./gift-card-shop";
import { preferFaTitle, searchHubTitle } from "./catalog-region";
import {
  canonicalTopupHrefKey,
  hubRegionCode,
  humanizeTopupHub,
  joinTopupSearchText,
  pickTopupDisplayName,
  topupShopHref,
} from "./topup-hub";
import { looksLikeNumericRange, numericExtent } from "./numeric-facet";
import { listingShopHref } from "./listing";
import { EFOOTBALL_ACCOUNTS_HUB, isEfootballMarketName, shopHubSlug } from "./shop-hub-slug";
import { cleanPublicLabel } from "./public-label";

export const STORE_CATEGORY_KEYS = ["currency", "accounts", "top-ups", "items", "boosting", "games", "gift-cards"];

function asRecord(value) {
  return value && typeof value === "object" ? value : {};
}

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function catalogPageItems(payload) {
  return Array.isArray(payload?.items) ? payload.items : Array.isArray(payload) ? payload : [];
}

export function isStoreCategoryKey(value) {
  return STORE_CATEGORY_KEYS.includes(asString(value).toLowerCase());
}

export const loadStoreCategories = cache(async () => {
  try {
    const data = await serverFetch(apiPaths.catalogStoreCategories);
    return Array.isArray(data?.items) ? data.items : [];
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return [];
    throw error;
  }
});

export async function loadStoreCategoryMeta(key) {
  const id = asString(key).toLowerCase();
  if (!isStoreCategoryKey(id)) return null;
  try {
    const items = await loadStoreCategories();
    const row = items.find((item) => asString(asRecord(item).key).toLowerCase() === id);
    return row ? asRecord(row) : null;
  } catch (error) {
    if (error instanceof ApiError && (error.statusCode === 404 || error.statusCode === 503)) return null;
    throw error;
  }
}

export const loadStoreCategory = cache(async (key) => {
  const id = asString(key).toLowerCase();
  if (!isStoreCategoryKey(id)) return null;
  try {
    return asRecord(await serverFetch(apiPaths.catalogStoreCategory(id)));
  } catch (error) {
    if (error instanceof ApiError && (error.statusCode === 404 || error.statusCode === 503)) return null;
    throw error;
  }
});

function tabMatchesStoreCategory(tab, categoryKey) {
  const item = asRecord(tab);
  if (asString(item.storeCategory) === categoryKey) return true;
  const href = asString(item.href);
  if (categoryKey === "top-ups") return href.includes("/shop/top-ups/");
  if (categoryKey === "gift-cards") {
    return (
      href.startsWith("/gift-card/") ||
      href.includes("/shop/gift-cards/") ||
      href === "/playstation-plus" ||
      href === "/xbox-game-pass"
    );
  }
  if (categoryKey === "accounts") return href.includes("/shop/accounts/");
  if (categoryKey === "boosting") return href.includes("/shop/boosting/");
  if (categoryKey === "games") return href.includes("/shop/games/");
  if (categoryKey === "currency") return href.includes("/shop/currency/");
  return href.includes(`/shop/${categoryKey}/`);
}

function compactHubLabel(value) {
  return asString(value)
    .toLowerCase()
    .replace(/[\s\u200c\-_·]+/g, "");
}

function shopGameDedupeKey(card) {
  const base = compactHubLabel(card.gameTitle) || compactHubLabel(card.gameTitleFa) || compactHubLabel(card.name);
  if (!base) return "";
  const region = hubRegionCode(card.key);
  return region ? `${base}:${region}` : base;
}

function collapseRegionalTopupCards(cards) {
  const winners = new Map();
  for (const card of cards) {
    const raw = asString(card.key).toLowerCase();
    const parent = canonicalTopupHrefKey(raw) || raw;
    if (!parent) continue;
    const collapsed = {
      ...card,
      key: parent,
      href: topupShopHref(parent) || card.href,
    };
    const current = winners.get(parent);
    if (!current) {
      winners.set(parent, collapsed);
      continue;
    }
    if (raw === parent) {
      winners.set(parent, { ...collapsed, img: collapsed.img || current.img });
    } else if (!current.img && collapsed.img) {
      current.img = collapsed.img;
    }
  }
  return [...winners.values()];
}

function preferShopGameCard(current, next) {
  const currentTitle = asString(current.gameTitle) || asString(current.name);
  const nextTitle = asString(next.gameTitle) || asString(next.name);
  const currentSpaced = /\s/.test(currentTitle);
  const nextSpaced = /\s/.test(nextTitle);
  if (currentSpaced !== nextSpaced) return currentSpaced ? next : current;
  const currentKey = asString(current.gameKey) || asString(current.key);
  const nextKey = asString(next.gameKey) || asString(next.key);
  if (currentKey.length !== nextKey.length) return currentKey.length <= nextKey.length ? current : next;
  return current;
}

export function dedupeShopGameCards(cards) {
  const rows = Array.isArray(cards) ? cards : [];
  const winners = new Map();
  for (const card of rows) {
    const key = shopGameDedupeKey(card);
    if (!key) continue;
    const previous = winners.get(key);
    winners.set(key, previous ? preferShopGameCard(previous, card) : card);
  }
  const emitted = new Set();
  const out = [];
  for (const card of rows) {
    const key = shopGameDedupeKey(card);
    if (!key) {
      out.push(card);
      continue;
    }
    if (emitted.has(key)) continue;
    emitted.add(key);
    out.push(winners.get(key) || card);
  }
  return out;
}

function labelTopupHubCards(cards) {
  return cards.map((card) => {
    const gameFa = asString(card.gameTitleFa);
    const gameEn = asString(card.gameTitle);
    const tag = asString(card.tag);
    const name = pickTopupDisplayName({
      hubKey: card.key,
      hubTitle: card.hubTitle || card.name,
      nameEn: gameEn,
      faTitle: gameFa,
    });
    return {
      ...card,
      name,
      nameEn: joinTopupSearchText(name, gameEn, gameFa, card.hubTitle, tag, card.key, humanizeTopupHub(card.key)),
    };
  });
}

export function hubCardsFromCategory(category) {
  const rec = asRecord(category);
  const categoryKey = asString(rec.key);
  const seen = new Set();
  const cards = [];
  for (const hub of Array.isArray(rec.hubs) ? rec.hubs : []) {
    const row = asRecord(hub);
    const tabs = (Array.isArray(row.tabs) ? row.tabs : []).filter((tab) => tabMatchesStoreCategory(tab, categoryKey));
    const hubKey = asString(row.hubKey);
    const title = asString(row.title) || hubKey;
    const item = asRecord(tabs[0]);
    const topupHref = tabs
      .map((tab) => asString(asRecord(tab).href))
      .find((path) => path.startsWith("/shop/top-ups/"));
    let href = categoryKey === "top-ups" ? topupHref || asString(item.href) : asString(item.href);
    if (categoryKey === "top-ups" && hubKey) {
      href = topupShopHref(hubKey) || href;
    }
    if (!href.startsWith("/") || seen.has(href)) continue;
    seen.add(href);
    const gameTitle = asString(row.gameTitle);
    const gameTitleFa = asString(row.gameTitleFa);
    cards.push({
      key: hubKey || href,
      name: gameTitleFa || gameTitle || title,
      nameEn: gameTitle,
      gameKey: asString(row.gameKey),
      gameId: row.gameId != null ? String(row.gameId) : "",
      gameTitle,
      gameTitleFa,
      tag: asString(item.label),
      hubTitle: title,
      img: gameCoverUrl(row),
      href,
      lastmod: row.updatedAt || row.updated_at || item.updatedAt || item.updated_at || "",
    });
  }
  if (categoryKey === "top-ups") return labelTopupHubCards(collapseRegionalTopupCards(cards));
  return dedupeShopGameCards(
    cards.map((card) => {
      const region = hubRegionCode(card.key);
      const base = card.gameTitleFa || card.gameTitle || card.name;
      const name =
        categoryKey === "gift-cards"
          ? searchHubTitle({
              title: card.gameTitleFa || card.name,
              titleEn: card.gameTitle || card.hubTitle,
              hubKey: card.key,
              region,
            }) || base
          : base;
      return { ...card, name };
    }),
  );
}

function normShopName(value) {
  return asString(value).toLowerCase().replace(/\s+/g, " ").trim();
}

export async function loadCurrencyOfferGames() {
  try {
    const payload = await serverFetch(apiPaths.marketCurrencyOfferGames);
    return Array.isArray(payload?.items) ? payload.items : [];
  } catch (error) {
    if (error instanceof ApiError) return [];
    throw error;
  }
}

export async function loadItemOfferGames() {
  try {
    const payload = await serverFetch(apiPaths.marketItemOfferGames);
    return Array.isArray(payload?.items) ? payload.items : [];
  } catch (error) {
    if (error instanceof ApiError) return [];
    throw error;
  }
}

export function catalogNumberFacets(setup) {
  const seen = new Set();
  const fields = [];
  for (const type of Array.isArray(setup?.types) ? setup.types : []) {
    for (const filter of Array.isArray(type.filters) ? type.filters : []) {
      const key = asString(filter.key);
      if (asString(filter.input_type) !== "number" || !key || seen.has(key)) continue;
      seen.add(key);
      fields.push({ key, label_fa: asString(filter.name) || key.split("|").pop() || key, type: "number" });
    }
  }
  return fields;
}

export function mergeFacetFields(fields, extra) {
  const out = [...(Array.isArray(fields) ? fields : [])];
  const keys = new Set(out.map((field) => field.key));
  for (const field of Array.isArray(extra) ? extra : []) {
    if (!field?.key || keys.has(field.key)) continue;
    keys.add(field.key);
    out.push(field);
  }
  return out;
}

export async function currencyHubKeyForMarket(raw) {
  const game = await resolveMarketGame("currency", raw);
  if (!game) return "";
  const cards = hubCardsFromCategory(await loadStoreCategory("currency"));
  const names = new Set([game.game_name, game.game_name_fa].map(normShopName).filter(Boolean));
  const hit = cards.find((card) =>
    [card.name, card.gameTitle, card.gameTitleFa].some((label) => names.has(normShopName(label))),
  );
  return asString(hit?.key);
}

export async function loadCatalogGroupCards(slug, { gift = false } = {}) {
  if (!asString(slug)) return [];
  try {
    const first = await serverFetch(apiPaths.catalogProducts({ category: slug, page: 1, perPage: 100 }));
    const rows = [...catalogPageItems(first)];
    const seen = new Set();
    const items = [];
    for (const row of rows) {
      const rec = asRecord(row);
      const handle = asString(rec.handle);
      const title = preferFaTitle(rec) || asString(rec.title);
      if (!handle || !title) continue;
      const href = storefrontProductHref(rec) || productHref(handle);
      const region = asString(rec.region) || hubRegionCode(giftCardPathKey(rec));
      const pathKey = giftCardPathKey(rec);
      const groupKey =
        gift || isGiftShopProduct(rec) ? `${giftShopGroupKey(rec) || href}:${region || pathKey || href}` : href;
      if (!href || seen.has(groupKey) || seen.has(href)) continue;
      seen.add(groupKey);
      seen.add(href);
      const name =
        gift || isGiftShopProduct(rec)
          ? searchHubTitle({
              title,
              titleEn: asString(rec.titleEn) || asString(rec.nameEn),
              hubKey: pathKey || giftShopGroupKey(rec),
              region,
            }) || title
          : title;
      items.push({
        key: href,
        name,
        tag: asString(rec.categoryName),
        img: asString(rec.thumbnail) || asString(rec.imageUrl),
        href,
      });
    }
    return items;
  } catch (error) {
    if (error instanceof ApiError) return [];
    throw error;
  }
}

export async function loadMarketGameCards(offer, categoryKey) {
  if (!asString(offer) || !asString(categoryKey)) return [];
  try {
    const payload = await serverFetch(apiPaths.marketGames(offer));
    const items = Array.isArray(payload?.items) ? payload.items : [];
    return items
      .map((row) => {
        const rec = asRecord(row);
        const name = cleanPublicLabel(asString(rec.game_name_fa) || asString(rec.game_name));
        const id = rec.id != null ? String(rec.id) : "";
        const hub = isEfootballMarketName(rec.game_name)
          ? EFOOTBALL_ACCOUNTS_HUB
          : shopHubSlug(rec.game_name) || asString(rec.game_name);
        if (!name || !hub || /^\d+$/.test(hub)) return null;
        return {
          key: id || hub,
          name,
          nameEn: asString(rec.game_name),
          tag: asString(rec.publisher),
          img: gameCoverUrl(rec),
          href: `/shop/${categoryKey}/${encodeURIComponent(hub)}`,
          gameName: asString(rec.game_name),
          gameTitle: asString(rec.game_name),
          gameTitleFa: cleanPublicLabel(asString(rec.game_name_fa)),
        };
      })
      .filter(Boolean);
  } catch (error) {
    if (error instanceof ApiError) return [];
    throw error;
  }
}

export async function loadPlatformListings({ platform, offer, q, page = 1, perPage = 20 } = {}) {
  const id = asString(platform);
  if (!id) return { items: [], meta: null };
  try {
    const payload = await serverFetch(
      apiPaths.marketListings({
        platform: id,
        offer: asString(offer) || undefined,
        q: asString(q) || undefined,
        page: Math.max(1, Number(page) || 1),
        perPage: Math.min(60, Math.max(1, Number(perPage) || 20)),
      }),
    );
    return {
      items: Array.isArray(payload?.items) ? payload.items : [],
      meta: payload?.meta || null,
    };
  } catch (error) {
    if (error instanceof ApiError) return { items: [], meta: null };
    throw error;
  }
}

export async function loadMarketListings(game, offer, perPage = 24) {
  const name = asString(game);
  if (!name) return { items: [], meta: null, failed: false };
  try {
    const payload = await serverFetch(
      apiPaths.marketListings({
        game: name,
        offer: asString(offer) || undefined,
        page: 1,
        perPage: Math.min(60, Math.max(1, Number(perPage) || 24)),
      }),
    );
    return {
      items: Array.isArray(payload?.items) ? payload.items : [],
      meta: payload?.meta || null,
      failed: false,
    };
  } catch (error) {
    if (error instanceof ApiError) return { items: [], meta: null, failed: true };
    throw error;
  }
}

function compactShopKey(value) {
  const stripped = asString(value).replace(/-(accounts|items|currency|boosting)$/i, "");
  return shopHubSlug(stripped).replace(/-/g, "");
}

function spacedGameName(value) {
  return asString(value)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim();
}

function listingMatchesMarketGame(row, game, hubKey) {
  const listingKey = compactShopKey(asRecord(row).game_name);
  if (!listingKey) return false;
  const keys = new Set(
    [game?.game_name, game?.game_name_fa, hubKey, asString(hubKey).replace(/-(accounts|items|currency|boosting)$/i, "")]
      .map(compactShopKey)
      .filter(Boolean),
  );
  return keys.has(listingKey);
}

export async function loadMarketListingsForHub(game, hubKey, offer, perPage = 24) {
  const limit = Math.min(60, Math.max(1, Number(perPage) || 24));
  const names = [];
  for (const raw of [asString(game?.game_name), spacedGameName(game?.game_name), asString(game?.game_name_fa)]) {
    if (raw && !names.includes(raw)) names.push(raw);
  }
  let failed = false;
  for (const name of names) {
    const payload = await loadMarketListings(name, offer, limit);
    if (payload.failed) failed = true;
    const items = payload.items.filter((row) => listingMatchesMarketGame(row, game, hubKey));
    if (items.length) return { ...payload, items, failed: false };
  }
  try {
    const payload = await serverFetch(
      apiPaths.marketListings({
        offer: asString(offer) || undefined,
        page: 1,
        perPage: limit,
      }),
    );
    const items = (Array.isArray(payload?.items) ? payload.items : []).filter((row) =>
      listingMatchesMarketGame(row, game, hubKey),
    );
    return { items, meta: payload?.meta || null, failed: items.length ? false : failed };
  } catch (error) {
    if (error instanceof ApiError) return { items: [], meta: null, failed: true };
    throw error;
  }
}

export function shopCategoryForOffer(offer) {
  if (offer === "CustomItem") return "items";
  if (offer === "Currency") return "currency";
  if (offer === "ConsoleGame") return "games";
  return "accounts";
}

export async function loadPublicProfile(slug) {
  const key = asString(slug);
  if (!key) return null;
  try {
    return asRecord(await serverFetch(apiPaths.marketPublicProfile(key)));
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return null;
    throw error;
  }
}

export async function loadSellerPublicListings(sellerId, params = {}) {
  const id = asString(sellerId);
  if (!id) return { items: [], meta: null };
  try {
    const payload = await serverFetch(
      apiPaths.marketSellerPublicListings(id, {
        offer: asString(params.offer) || undefined,
        game: asString(params.game) || undefined,
        page: params.page || 1,
        perPage: Math.min(60, Math.max(1, Number(params.perPage) || 24)),
      }),
    );
    return {
      items: Array.isArray(payload?.items) ? payload.items : [],
      meta: payload?.meta || null,
    };
  } catch (error) {
    if (error instanceof ApiError) return { items: [], meta: null };
    throw error;
  }
}

export async function loadSellerPublicReviews(sellerId, params = {}) {
  const id = asString(sellerId);
  if (!id) return { items: [], meta: null, rating_avg: null, rating_count: 0 };
  try {
    const payload = await serverFetch(
      apiPaths.marketSellerPublicReviews(id, {
        sentiment: asString(params.sentiment) || undefined,
        page: params.page || 1,
        perPage: Math.min(20, Math.max(1, Number(params.perPage) || 20)),
      }),
    );
    return {
      items: Array.isArray(payload?.items) ? payload.items : [],
      meta: payload?.meta || null,
      rating_avg: payload?.rating_avg ?? null,
      rating_count: payload?.rating_count ?? 0,
    };
  } catch (error) {
    if (error instanceof ApiError) return { items: [], meta: null, rating_avg: null, rating_count: 0 };
    throw error;
  }
}

export async function loadSellerStats(sellerId) {
  const id = asString(sellerId);
  if (!id) return { completed_orders: 0, rating: null, rating_count: 0 };
  try {
    const payload = asRecord(await serverFetch(apiPaths.marketSellerStats(id)));
    return {
      completed_orders: Number(payload.completed_orders) || 0,
      rating: payload.rating ?? null,
      rating_count: Number(payload.rating_count) || 0,
    };
  } catch (error) {
    if (error instanceof ApiError) return { completed_orders: 0, rating: null, rating_count: 0 };
    throw error;
  }
}

export const loadMarketListing = cache(async function loadMarketListing(id) {
  const listingId = String(id || "").trim();
  if (!listingId) return null;
  return burstAsync(`market-listing:${listingId}`, async () => {
    try {
      const accessToken = await ensureAccessToken();
      const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
      return asRecord(await serverFetch(apiPaths.marketListing(listingId), { headers }));
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) return null;
      throw error;
    }
  });
});

export function mediaUrl(url) {
  const value = asString(url);
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      if (parsed.pathname.startsWith("/storage/")) {
        return `${parsed.pathname}${parsed.search}`;
      }
    } catch {
      return value;
    }
    return value;
  }
  if (value.startsWith("/storage/")) return value;
  const origin = getBackendUrl().replace(/\/api\/?$/, "");
  return `${origin}${value.startsWith("/") ? value : `/${value}`}`;
}

export function gameCoverUrl(row) {
  const rec = asRecord(row);
  return mediaUrl(asString(rec.imageUrl) || asString(rec.image_url) || asString(rec.img));
}

export function storeHubCover(store, hubKey, ...fallbacks) {
  const key = asString(hubKey);
  const row = (Array.isArray(store?.hubs) ? store.hubs : []).find((item) => asString(asRecord(item).hubKey) === key);
  for (const item of [row, ...fallbacks]) {
    const url = gameCoverUrl(item);
    if (url) return url;
  }
  return "";
}

function listingChips(rec) {
  return (Array.isArray(rec.card_attributes) ? rec.card_attributes : [])
    .map((row) => {
      const item = asRecord(row);
      const label = asString(item.label_fa) || asString(item.key);
      const value = asString(item.value);
      return label && value ? `${label}: ${value}` : value || label;
    })
    .filter(Boolean);
}

function sellerRating(seller) {
  const count = Number(seller.rating_count || 0);
  const avg = Number(seller.rating_avg);
  if (!count || !Number.isFinite(avg)) return "";
  return `${toFaDigits(avg.toFixed(1))} (${toFaDigits(count)})`;
}

export function listingToOffer(listing, categoryKey) {
  const rec = asRecord(listing);
  const id = rec.id != null ? String(rec.id) : "";
  const href = listingShopHref(rec);
  if (!href) return null;
  const price = Number(rec.price_amount ?? rec.price);
  const seller = asRecord(rec.seller);
  const cover = asRecord(rec.cover_image);
  const chips = listingChips(rec);
  const itemTypeName = asString(rec.item_type_name);
  const delivery = asString(rec.delivery_label);
  const filterLabels = { ...asRecord(rec.filter_labels) };
  if (categoryKey === "currency") {
    if (!filterLabels.region) filterLabels.region = "ریجن یا سرور";
    if (!filterLabels.delivery_method) filterLabels.delivery_method = "تحویل";
  }
  const attributes = { ...asRecord(rec.attributes) };
  if (itemTypeName) attributes.item_type = itemTypeName;
  if (delivery) attributes.delivery_method = delivery;
  for (const row of Array.isArray(rec.card_attributes) ? rec.card_attributes : []) {
    const item = asRecord(row);
    const key = asString(item.key);
    const value = asString(item.value);
    if (key && value) attributes[key] = value;
  }
  const unitLabel = asString(rec.price_unit_label);
  const firstImage = Array.isArray(rec.images) ? asRecord(rec.images[0]) : {};
  const currencyDesc = [delivery, asString(attributes.region), unitLabel ? `هر ${unitLabel}` : ""]
    .filter(Boolean)
    .join(" · ");
  return {
    href,
    title: asString(rec.title) || asString(rec.game_name),
    desc:
      categoryKey === "currency"
        ? currencyDesc || asString(rec.description) || asString(rec.game_name)
        : chips.join(" · ") || itemTypeName || asString(rec.description) || asString(rec.game_name),
    img: mediaUrl(cover.url || firstImage.url || rec.cover),
    seller: asString(seller.name) || "فروشنده",
    sellerHref: asString(seller.slug)
      ? `/users/${encodeURIComponent(asString(seller.slug))}`
      : asString(seller.id)
        ? `/users/${encodeURIComponent(asString(seller.id))}`
        : "",
    rating: sellerRating(seller),
    price: Number.isFinite(price) && price > 0 ? formatTomanInWords(price) : "",
    priceAmount: Number.isFinite(price) ? price : 0,
    priceWords: Number.isFinite(price) && price > 0 ? formatTomanInWords(price) : "",
    attributes,
    filterLabels,
    delivery:
      categoryKey === "currency" && rec.delivery_minutes != null
        ? `${toFaDigits(Number(rec.delivery_minutes))} دقیقه`
        : delivery || (categoryKey === "items" || categoryKey === "currency" || categoryKey === "games" ? "" : "پس از پرداخت"),
    itemTypeName,
    stock: rec.stock != null ? Number(rec.stock) : null,
    minQuantity: rec.min_quantity != null ? Number(rec.min_quantity) : 1,
    priceUnit: asString(rec.price_unit),
    priceUnitLabel: asString(rec.price_unit_label),
    deliveryMinutes: rec.delivery_minutes != null ? Number(rec.delivery_minutes) : null,
    listingId: id,
  };
}

export function listingToShopCard(listing) {
  const rec = asRecord(listing);
  const card = listingToOffer(rec, shopCategoryForOffer(rec.offer_type));
  if (!card) return null;
  return {
    id: String(rec.id),
    href: card.href,
    title: card.title,
    gameName: asString(rec.game_name),
    img: card.img,
    price: card.price,
    priceAmount: card.priceAmount,
    priceWords: card.priceWords,
    delivery: card.delivery,
  };
}

function countMapToOptions(counts) {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), "fa"))
    .map(([value, count]) => ({ value, count }));
}

export function itemFacetsFromOffers(offers) {
  const typeCounts = new Map();
  const deliveryCounts = new Map();
  const extra = new Map();
  const labels = { item_type: "نوع آیتم", delivery_method: "تحویل" };
  for (const offer of Array.isArray(offers) ? offers : []) {
    const type = asString(offer.itemTypeName || offer.attributes?.item_type);
    if (type) typeCounts.set(type, (typeCounts.get(type) || 0) + 1);
    const delivery = asString(offer.attributes?.delivery_method);
    if (delivery) deliveryCounts.set(delivery, (deliveryCounts.get(delivery) || 0) + 1);
    Object.assign(labels, asRecord(offer.filterLabels));
    const attributes = asRecord(offer.attributes);
    for (const [key, raw] of Object.entries(attributes)) {
      if (key === "item_type" || key === "delivery_method") continue;
      const value = Array.isArray(raw) ? raw.map(asString).filter(Boolean).join("، ") : asString(raw);
      if (!key || !value || value.length > 48) continue;
      if (!extra.has(key)) extra.set(key, new Map());
      const inner = extra.get(key);
      inner.set(value, (inner.get(value) || 0) + 1);
    }
  }
  const fields = [];
  if (typeCounts.size) {
    fields.push({ key: "item_type", label_fa: labels.item_type, type: "select", options: countMapToOptions(typeCounts) });
  }
  if (deliveryCounts.size) {
    fields.push({ key: "delivery_method", label_fa: labels.delivery_method, type: "select", options: countMapToOptions(deliveryCounts) });
  }
  for (const [key, counts] of extra) {
    if (counts.size < 1) continue;
    const values = [...counts.keys()];
    if (looksLikeNumericRange(values)) {
      const extent = numericExtent(values);
      if (extent && extent.max > extent.min) {
        fields.push({
          key,
          label_fa: asString(labels[key]) || key.split("|").pop() || key,
          type: "number",
          min: extent.min,
          max: extent.max,
          count: [...counts.values()].reduce((sum, count) => sum + count, 0),
        });
        continue;
      }
    }
    const unique = [...counts.values()].every((count) => count === 1);
    if (unique && counts.size > 8) continue;
    fields.push({
      key,
      label_fa: asString(labels[key]) || key.split("|").pop() || key,
      type: "select",
      options: countMapToOptions(counts),
    });
  }
  return fields;
}

export const ITEM_PRICE_PRESETS = [
  { id: "0-100000", min: 0, max: 100000, label: "تا ۱۰۰ هزار" },
  { id: "100000-500000", min: 100000, max: 500000, label: "۱۰۰ تا ۵۰۰ هزار" },
  { id: "500000-2000000", min: 500000, max: 2000000, label: "۵۰۰ هزار تا ۲ میلیون" },
  { id: "2000000+", min: 2000000, max: null, label: "۲ میلیون به بالا" },
];

export async function loadMarketFacets(game) {
  const name = asString(game);
  if (!name) return [];
  try {
    const payload = await serverFetch(apiPaths.marketListingFacets(name));
    return Array.isArray(payload?.fields) ? payload.fields : [];
  } catch (error) {
    if (error instanceof ApiError) return [];
    throw error;
  }
}

function gameFromSourceId(items, sourceId) {
  const id = asString(sourceId);
  if (!id) return null;
  return (
    items.find((row) => String(asRecord(row).id) === id) ||
    items.find((row) => asString(asRecord(row).game_name) === id) ||
    null
  );
}

export async function resolveMarketGame(categoryKey, hub) {
  const needle = decodeURIComponent(asString(hub));
  if (!needle) return null;
  try {
    const payload = await serverFetch(apiPaths.marketGames());
    const items = Array.isArray(payload?.items) ? payload.items : [];
    const fromList =
      items.find((row) => String(asRecord(row).id) === needle) ||
      items.find((row) => asString(asRecord(row).game_name) === needle);
    if (fromList) return fromList;
    const catalogHub = await loadProductHub(needle);
    const tab = tabForStoreCategory(catalogHub, categoryKey);
    const fromHub = gameFromSourceId(items, asRecord(tab).sourceId);
    if (fromHub) return fromHub;
    const byMarket = await loadHubByMarketGame(needle, needle);
    const marketTab = tabForStoreCategory(byMarket, categoryKey);
    const fromMarket =
      gameFromSourceId(items, asRecord(marketTab).sourceId) ||
      gameFromSourceId(items, asRecord(Array.isArray(byMarket?.tabs) ? byMarket.tabs[0] : null).sourceId);
    if (fromMarket) return fromMarket;
    const needleKey = compactShopKey(needle);
    return needleKey
      ? items.find((row) => compactShopKey(asRecord(row).game_name) === needleKey) || null
      : null;
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return null;
    throw error;
  }
}
