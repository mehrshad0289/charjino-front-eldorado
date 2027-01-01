import { cache } from "react";
import { serverFetch, ApiError } from "./server-fetcher";
import { apiPaths } from "./api-paths";
import { loadCatalogProduct } from "./catalog-product";
import { burstAsync } from "./request-burst";
import { catalogNeedsIdAck } from "./catalog-checkout";
import { discountLabel, formatTomanPrice, productHref, shopTopupHref } from "./format-toman";
import { preferFaTitle } from "./catalog-region";
import { consoleShopKey } from "./console-games";
import { canonicalTopupHrefKey, hubRegionCode, joinTopupSearchText, pickTopupDisplayName, topupHubKey, topupHubKeyFromProduct, topupShopHref } from "./topup-hub";
import { SHOP_GAMES_HREF, SHOP_GIFT_CARDS_HREF, SHOP_TOPUPS_HREF } from "../components/eldorado/data/faCopy";
import { hrefWithSku } from "./sku-query";
import { withVariantPaths } from "./sku-variant";
import { dedicatedSubscriptionHub } from "./dedicated-subscription-shop";
import { giftFamilyRegionPicker, matchesGiftDelivery } from "./gift-family-region-picker";

function asRecord(value) {
  return value && typeof value === "object" ? value : {};
}

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeGiftPlatform(value) {
  const id = asString(value).toLowerCase();
  if (!id || id.length > 80 || !/^[a-z0-9][a-z0-9._-]*$/.test(id)) return "";
  return id;
}

export function isPlayStationPlusPlatform(value) {
  const id = normalizeGiftPlatform(value);
  return id === "playstation-plus" || id === "ps-plus";
}

export function isXboxGamePassPlatform(value) {
  return normalizeGiftPlatform(value) === "xbox-game-pass";
}

export function giftHubPlatform(value) {
  const id = normalizeGiftPlatform(value);
  if (isPlayStationPlusPlatform(id)) return "playstation";
  if (isXboxGamePassPlatform(id)) return "xbox";
  const family = giftShopFamilyKey(id);
  if (isPlayStationPlusPlatform(family)) return "playstation";
  if (isXboxGamePassPlatform(family)) return "xbox";
  return family || id;
}

export function giftCardHubHref(platform) {
  const telegramHref = telegramShopHref(platform);
  if (telegramHref) return telegramHref;
  const hub = giftHubPlatform(platform);
  return hub ? `/gift-card/${encodeURIComponent(hub)}` : "";
}

export function giftShopHref(platform) {
  const id = normalizeGiftPlatform(platform);
  if (!id) return "";
  const telegramHref = telegramShopHref(id);
  if (telegramHref) return telegramHref;
  const dedicated = dedicatedSubscriptionHub(id);
  if (dedicated) return dedicated;
  return `/gift-card/${encodeURIComponent(id)}`;
}

function platformQueryIds(id) {
  return isPlayStationPlusPlatform(id) ? ["playstation-plus", "ps-plus"] : [id];
}

export function catalogGroupSlug(product) {
  const rec = asRecord(product);
  return asString(
    rec.categorySlug || rec.product_type || asRecord(rec.category).slug || asRecord(rec.badge).category
  ).toLowerCase();
}

export function isGiftCardProduct(product) {
  const rec = asRecord(product);
  if (catalogGroupSlug(rec) === "gift-card") return true;
  const name = `${asString(rec.categoryName)} ${asString(rec.group)}`;
  return /گیفت|gift\s*-?\s*card/i.test(name);
}

export function isTelegramDirectProduct(product) {
  const rec = asRecord(product);
  const fulfillment = asString(rec.fulfillmentType).toLowerCase();
  if (fulfillment === "telegram-stars" || fulfillment === "telegram-premium") return true;
  if (catalogGroupSlug(rec) === "telegram") return true;
  return /^telegram-(stars|premium)/.test(asString(rec.handle).toLowerCase());
}

export function isSteamWalletProduct(product) {
  const rec = asRecord(product);
  const fulfillment = asString(rec.fulfillmentType).toLowerCase();
  return catalogGroupSlug(rec) === "steam-wallet" || fulfillment === "steam-topup";
}

export function isSteamGiftsProduct(product) {
  const rec = asRecord(product);
  const fulfillment = asString(rec.fulfillmentType).toLowerCase();
  return catalogGroupSlug(rec) === "steam-gifts" || fulfillment === "steam-gift";
}

export function isGameKeyProduct(product) {
  const rec = asRecord(product);
  const fulfillment = asString(rec.fulfillmentType).toLowerCase();
  return catalogGroupSlug(rec) === "game-keys" || fulfillment === "gamekey";
}

export function isGiftShopProduct(product) {
  return isGiftCardProduct(product) || isTelegramDirectProduct(product) || isSteamWalletProduct(product);
}

export function isTelegramShopId(value) {
  const id = normalizeGiftPlatform(value);
  return id === "telegram" || id === "telegram-stars" || id === "telegram-premium";
}

export function telegramShopHref(value) {
  const id = normalizeGiftPlatform(value);
  if (id === "telegram") return "/gift-card/telegram-stars";
  return "";
}

function telegramFamilyShopId(product) {
  const rec = asRecord(product);
  const handle = normalizeGiftPlatform(rec.handle);
  const fulfillment = asString(rec.fulfillmentType).toLowerCase();
  const giftCode = fulfillment === "giftcard" || handle.startsWith("giftcard-");
  if (fulfillment === "telegram-stars" || handle.includes("telegram-stars")) {
    return giftCode ? handle || "giftcard-telegram-stars" : "telegram-stars";
  }
  if (fulfillment === "telegram-premium" || handle.includes("telegram-premium")) {
    return giftCode ? handle || "giftcard-telegram-premium" : "telegram-premium";
  }
  return "";
}

export function isTopupProduct(product) {
  const rec = asRecord(product);
  const slug = catalogGroupSlug(rec);
  if (slug === "game-topup" || slug === "topup") return true;
  if (asString(rec.fulfillmentType).toLowerCase() === "topup") return true;
  return /شارژ بازی/.test(`${asString(rec.categoryName)} ${asString(rec.group)}`);
}

export function shopTopupHrefFromProduct(product) {
  const hub = canonicalTopupHrefKey(topupHubKeyFromProduct(product));
  return hub ? shopTopupHref(hub) : "";
}

const GIFT_BRAND_PREFIXES = [
  ["playstation-plus", "playstation-plus"],
  ["ps-plus", "playstation-plus"],
  ["xbox-game-pass", "xbox-game-pass"],
  ["microsoft-windows", "microsoft-windows"],
  ["app-store-itunes", "itunes"],
  ["google-play", "google-play"],
  ["steam-wallet", "steam"],
  ["nintendo-switch", "nintendo"],
  ["razer-gold", "razer-gold"],
  ["riot-access-code", "riot"],
  ["league-of-legends", "league-of-legends"],
  ["garena-free-fire", "free-fire"],
  ["garena-shells", "garena"],
  ["apex-legends-mobile", "apex-legends"],
  ["ea-gift-cards", "ea"],
  ["chatgpt-plus", "chatgpt"],
  ["chat-gpt", "chatgpt"],
  ["openai", "chatgpt"],
  ["chatgpt", "chatgpt"],
  ["crunchyroll", "crunchyroll"],
  ["spotify", "spotify"],
  ["disney-plus", "disney"],
  ["disney", "disney"],
  ["battle-net", "battlenet"],
  ["playstation", "playstation"],
  ["pubg-battlegrounds", "pubg"],
  ["pubg-mobile", "pubg-mobile"],
  ["wild-rift", "wild-rift"],
  ["free-fire", "free-fire"],
  ["netease-pay", "netease"],
  ["nintendo", "nintendo"],
  ["microsoft", "xbox"],
  ["amazon", "amazon"],
  ["netflix", "netflix"],
  ["roblox", "roblox"],
  ["fortnite", "fortnite"],
  ["valorant", "valorant"],
  ["tiktok", "tiktok"],
  ["tinder", "tinder"],
  ["twitch", "twitch"],
  ["airbnb", "airbnb"],
  ["discord", "discord"],
  ["telegram", "telegram"],
  ["eneba", "eneba"],
  ["kinguin", "kinguin"],
  ["astropay", "astropay"],
  ["itunes", "itunes"],
  ["xbox", "xbox"],
  ["steam", "steam"],
  ["ea", "ea"],
];

function giftBrandFromHandle(handle) {
  let id = normalizeGiftPlatform(handle);
  if (id.startsWith("giftcard-")) id = id.slice("giftcard-".length);
  const prefixes = [...GIFT_BRAND_PREFIXES].sort((a, b) => b[0].length - a[0].length);
  for (const [prefix, brand] of prefixes) {
    if (id === prefix || id.startsWith(`${prefix}-`)) return brand;
  }
  return "";
}

export function giftCardPathKey(productOrHandle) {
  const raw =
    typeof productOrHandle === "string" || typeof productOrHandle === "number"
      ? productOrHandle
      : asRecord(productOrHandle).handle;
  let id = normalizeGiftPlatform(raw);
  if (!id) return "";
  if (id.startsWith("giftcard-")) id = id.slice("giftcard-".length);
  return id;
}

export function giftHandleCandidates(value) {
  const id = normalizeGiftPlatform(value);
  const path = giftCardPathKey(value);
  return [...new Set([id, path, path ? `giftcard-${path}` : ""])].filter(Boolean);
}

export function giftShopFamilyKey(value) {
  const id = giftCardPathKey(value) || normalizeGiftPlatform(value);
  if (!id) return "";
  if (isPlayStationPlusPlatform(id)) return "playstation-plus";
  if (isXboxGamePassPlatform(id)) return "xbox-game-pass";
  if (id === "telegram" || id === "telegram-stars" || id.startsWith("telegram-stars-")) return "telegram-stars";
  if (id === "telegram-premium" || id.startsWith("telegram-premium-")) return "telegram-premium";
  return giftBrandFromHandle(id) || id;
}

function isDedicatedGiftShop(value) {
  const id = normalizeGiftPlatform(value);
  if (!id || id === "telegram") return false;
  const href = giftShopHref(id);
  return (
    href === "/playstation-plus" ||
    href === "/xbox-game-pass" ||
    href === "/gift-card/telegram-stars" ||
    href === "/gift-card/telegram-premium"
  );
}

export function derivedGiftPlatform(product) {
  const rec = asRecord(product);
  return (
    telegramFamilyShopId(rec) ||
    normalizeGiftPlatform(rec.platform) ||
    giftBrandFromHandle(rec.handle) ||
    normalizeGiftPlatform(rec.handle)
  );
}

export function giftShopGroupKey(product) {
  const derived = derivedGiftPlatform(product);
  if (derived.includes("telegram-stars")) return "telegram-stars";
  if (derived.includes("telegram-premium")) return "telegram-premium";
  return derived;
}

export function giftShopHrefFromProduct(product) {
  const rec = asRecord(product);
  const telegram = telegramFamilyShopId(rec);
  if (telegram) {
    return telegram.includes("telegram-premium") ? giftShopHref("telegram-premium") : giftShopHref("telegram-stars");
  }
  const derived = derivedGiftPlatform(rec);
  if (isPlayStationPlusPlatform(derived)) return "/playstation-plus";
  if (isXboxGamePassPlatform(derived)) return "/xbox-game-pass";
  const key = giftCardPathKey(rec);
  return key ? giftShopHref(key) : giftShopHref(derived);
}

export function storefrontGroupHref(slug, platform) {
  const id = asString(slug).toLowerCase();
  const plat = asString(platform).toLowerCase();
  if (id === "gift-card" || id === "steam-gifts") return SHOP_GIFT_CARDS_HREF;
  if (id === "telegram") return "/gift-card/telegram-stars";
  if (id === "game-topup") {
    if (!plat) return SHOP_TOPUPS_HREF;
    const hub = topupHubKey(plat) || plat;
    return topupShopHref(hub) || SHOP_TOPUPS_HREF;
  }
  if (id === "game-keys") {
    if (!plat) return SHOP_GAMES_HREF;
    return `${SHOP_GAMES_HREF}/${encodeURIComponent(consoleShopKey(plat) || "pc")}`;
  }
  if (id === "steam-wallet") return giftShopHref("steam") || "/gift-card/steam";
  return "";
}

export function storefrontProductHref(product) {
  const rec = asRecord(product);
  const handle = asString(rec.handle) || asString(rec.slug);
  if (isSteamGiftsProduct(rec) || isGameKeyProduct(rec)) return handle ? productHref(handle) : "";
  if (isGiftShopProduct(rec)) return giftShopHrefFromProduct(rec) || "";
  if (isTopupProduct(rec)) return shopTopupHrefFromProduct(rec) || SHOP_TOPUPS_HREF;
  return handle ? productHref(handle) : "";
}

export function storefrontEntityHref(row) {
  const rec = asRecord(row);
  const type = asString(rec.result_type);
  const slug = asString(rec.slug);
  const group = asString(rec.group);
  if (type === "category" || type === "group") return storefrontGroupHref(slug) || asString(rec.href);
  if (type === "platform") {
    return `${SHOP_GAMES_HREF}/${encodeURIComponent(consoleShopKey(slug) || "pc")}`;
  }
  if (type === "brand") {
    if (group === "game-keys") return `${SHOP_GAMES_HREF}/${encodeURIComponent(consoleShopKey(slug) || "pc")}`;
    if (group === "game-topup") return topupShopHref(topupHubKey(slug) || slug) || SHOP_TOPUPS_HREF;
    return giftShopHref(slug) || asString(rec.href);
  }
  return asString(rec.href);
}

function hrefQuery(href, key) {
  const query = asString(href).split("?")[1] || "";
  return new URLSearchParams(query).get(key) || "";
}

function landingHref(current) {
  const path = asString(current);
  const platform = hrefQuery(path, "platform");
  if (path.includes("/catalog/category/gift-card") || path.includes("/catalog/category/telegram") || path.includes("/catalog/category/steam-gifts")) {
    return giftShopHref(platform) || SHOP_GIFT_CARDS_HREF;
  }
  if (path.includes("/catalog/category/steam-wallet")) {
    return giftShopHref(platform || "steam") || "/gift-card/steam";
  }
  if (path.includes("/catalog/category/game-topup")) {
    const hub = topupHubKey(platform);
    return (hub ? topupShopHref(hub) : "") || SHOP_TOPUPS_HREF;
  }
  if (path.includes("/catalog/category/game-keys")) {
    return platform ? `${SHOP_GAMES_HREF}/${encodeURIComponent(consoleShopKey(platform) || "pc")}` : SHOP_GAMES_HREF;
  }
  if (path.includes("/catalog/category/")) {
    const slug = path.split("/catalog/category/")[1]?.split("?")[0] || "";
    return storefrontGroupHref(decodeURIComponent(slug)) || path;
  }
  return path;
}

function storefrontSearchHref(row) {
  const rec = asRecord(row);
  const type = asString(rec.result_type) || "product";
  const current = asString(rec.href);
  if (type === "product") {
    if (
      current.startsWith("/gift-card/") ||
      current.startsWith("/shop/") ||
      current.startsWith("/catalog/") ||
      current.startsWith("/physical/")
    ) {
      return current;
    }
    if (asString(rec.product_type) === "physical") {
      return current;
    }
    return storefrontProductHref(rec) || current;
  }
  if (type === "tag") return landingHref(current);
  return storefrontEntityHref(rec) || landingHref(current);
}

export function rewriteGiftSearchItems(items) {
  return (Array.isArray(items) ? items : []).map((row) => {
    const rec = asRecord(row);
    const href = storefrontSearchHref(rec);
    return href && href !== asString(rec.href) ? { ...rec, href } : rec;
  });
}

export function giftShopBannerName(gameName, platform) {
  const cleaned = asString(gameName)
    .replace(/\s*gift\s*cards?\s*/gi, " ")
    .replace(/\s*گیفت[\s\u200c]*کارت\s*/gi, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  return cleaned || asString(platform) || gameName;
}

const FC_FAMILY = {
  "fc-points": { label: "پوینت", href: "/shop/top-ups/fc-points" },
  "fc-coins": { label: "کوین", href: "/shop/top-ups/fc-coins" },
};

export function isFcFamilyHub(hubKey) {
  return Boolean(FC_FAMILY[asString(hubKey).toLowerCase()]);
}

export function fcFamilyBannerName(hubKey, fallback) {
  return isFcFamilyHub(hubKey) ? "EA Sports FC 27" : fallback;
}

export function topupTabsFromShop(shop, fallbackTabs, hubKey) {
  const siblings = Array.isArray(shop?.siblings) ? shop.siblings : [];
  const family = siblings
    .map((item) => ({
      key: asString(item?.key),
      label: asString(item?.label),
      href: asString(item?.href),
    }))
    .filter((item) => item.key && item.label && item.href.startsWith("/"));
  const merged = sortBannerTabs(mergeBannerTabs(family, fallbackTabs));
  if (merged.length >= 2) return merged;
  if (family.length >= 2) return family;
  return mergeFcFamilyTabs(fallbackTabs, hubKey);
}

function mergeBannerTabs(primary, extra) {
  const seen = new Set();
  const out = [];
  for (const raw of [...(Array.isArray(primary) ? primary : []), ...(Array.isArray(extra) ? extra : [])]) {
    const href = asString(raw?.href);
    const key = asString(raw?.key);
    const label = asString(raw?.label);
    if (!href.startsWith("/") || !key || !label || seen.has(href)) continue;
    seen.add(href);
    out.push({ key, label, href, sortOrder: Number(raw?.sortOrder) || 0 });
  }
  return out;
}

export function topupBannerName(shop, hubKey, fallback) {
  const siblings = Array.isArray(shop?.siblings) ? shop.siblings : [];
  const gameTitle = asString(shop?.gameTitleFa) || asString(shop?.gameTitle);
  if (siblings.length >= 2 && gameTitle) return gameTitle;
  return fcFamilyBannerName(hubKey, fallback);
}

export function mergeFcFamilyTabs(tabs, hubKey) {
  if (!isFcFamilyHub(hubKey)) return Array.isArray(tabs) ? tabs : [];
  const family = [
    { key: "fc-points", label: FC_FAMILY["fc-points"].label, href: FC_FAMILY["fc-points"].href },
    { key: "fc-coins", label: FC_FAMILY["fc-coins"].label, href: FC_FAMILY["fc-coins"].href },
  ];
  const rest = (Array.isArray(tabs) ? tabs : []).filter(
    (tab) => tab?.key !== "top-up" && !FC_FAMILY[asString(tab?.key).toLowerCase()],
  );
  return [...family, ...rest];
}

function catalogPageItems(payload) {
  return Array.isArray(payload?.items) ? payload.items : Array.isArray(payload) ? payload : [];
}

function stripRegion(title) {
  return asString(title).replace(/\s*\([^)]*\)\s*$/, "").trim();
}

function toLatinDigits(value) {
  return String(value)
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٬,]/g, "");
}

function denominationSort(name) {
  const match = toLatinDigits(name).match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

function hasPersianText(value) {
  return /[\u0600-\u06FF]/.test(asString(value));
}

function telegramAmountKey(row) {
  const n = denominationSort(row?.name || row?.label);
  return n === Number.MAX_SAFE_INTEGER ? asString(row?.name || row?.label).toLowerCase() : String(n);
}

function telegramAmountScore(row) {
  const handle = asString(row?.handle).toLowerCase();
  let score = 0;
  if (handle && !handle.startsWith("giftcard-")) score += 4;
  if (hasPersianText(row?.label) || hasPersianText(row?.name)) score += 2;
  return score;
}

function dedupeTelegramShopAmounts(rows) {
  const best = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const key = telegramAmountKey(row);
    if (!key) continue;
    const prev = best.get(key);
    if (!prev || telegramAmountScore(row) > telegramAmountScore(prev)) {
      best.set(key, row);
    }
  }
  return [...best.values()];
}

function skuLabel(brandLabel, skuName) {
  const name = asString(skuName);
  if (!name) return brandLabel;
  if (!brandLabel) return name;
  const lower = name.toLowerCase();
  if (lower.startsWith(brandLabel.toLowerCase())) return name;
  return `${brandLabel} ${name}`;
}

function belongsToShop(product, id) {
  const rec = asRecord(product);
  if (!isGiftShopProduct(rec)) return false;
  const derived = derivedGiftPlatform(rec);
  const handle = normalizeGiftPlatform(rec.handle);
  const pathKey = giftCardPathKey(rec);
  if (id === "telegram") {
    const family = giftShopFamilyKey(derived) || giftShopFamilyKey(handle) || giftShopFamilyKey(pathKey);
    return family === "telegram" || family === "telegram-stars" || family === "telegram-premium";
  }
  const aliases = new Set([...platformQueryIds(id), ...giftHandleCandidates(id)]);
  if (aliases.has(derived) || aliases.has(handle) || aliases.has(pathKey)) return true;
  const family = giftShopFamilyKey(id);
  if (!family) return false;
  return derived === family || giftShopFamilyKey(handle) === family || giftShopFamilyKey(pathKey) === family;
}

export function publishedGiftBrandPage(page) {
  const rec = asRecord(page);
  if (!rec || !Object.keys(rec).length) return null;
  if (rec.published === false) return null;
  const status = asString(rec.status).toLowerCase();
  if (status === "draft" || status === "unpublished") return null;
  const hasCopy =
    Boolean(asString(rec.h1)) ||
    Boolean(asString(rec.intro)) ||
    (Array.isArray(rec.blocks) && rec.blocks.length > 0) ||
    Boolean(rec.howTo);
  return hasCopy ? rec : null;
}

export function brandHubChildLinks(products, hubId) {
  const hubKey = normalizeGiftPlatform(hubId);
  const hubHref = hubKey ? `/gift-card/${encodeURIComponent(hubKey)}` : "";
  const seen = new Set();
  const links = [];
  for (const item of Array.isArray(products) ? products : []) {
    const rec = asRecord(item);
    if (rec.temporarilyUnavailable === true) continue;
    const href = giftShopHrefFromProduct(rec);
    if (!href || href === hubHref || seen.has(href)) continue;
    seen.add(href);
    links.push({
      key: href,
      href,
      name: preferFaTitle(rec) || asString(rec.title) || href,
      img: asString(rec.thumbnail) || asString(rec.imageUrl) || asString(rec.image),
      region: asString(rec.region),
    });
  }
  links.sort((a, b) => a.name.localeCompare(b.name, "fa"));
  return links;
}

function pickGiftRegionShopHref(products, hubId) {
  const hubHref = giftShopHref(hubId);
  const ranked = [...(Array.isArray(products) ? products : [])].sort(
    (left, right) => Number(Boolean(asRecord(right).isPopular)) - Number(Boolean(asRecord(left).isPopular)),
  );
  for (const item of ranked) {
    const rec = asRecord(item);
    if (rec.temporarilyUnavailable === true) continue;
    const href = giftShopHrefFromProduct(rec);
    if (href && href !== hubHref) return href;
  }
  return brandHubChildLinks(products, hubId)[0]?.href || "";
}

export function giftBrandHubPaths(_rows) {
  return [];
}

export function isGiftBrandHubRequest(id) {
  const key = normalizeGiftPlatform(id);
  if (!key) return false;
  return giftShopFamilyKey(key) === key || key === "app-store-itunes" || key === "telegram";
}

function mergeGiftProducts(rows) {
  const seen = new Map();
  for (const item of rows) {
    const rec = asRecord(item);
    const handle = asString(rec.handle);
    if (!handle) continue;
    const prev = seen.get(handle);
    if (!prev) {
      seen.set(handle, rec);
      continue;
    }
    const prevSkus = Array.isArray(prev.skus) ? prev.skus.length : 0;
    const nextSkus = Array.isArray(rec.skus) ? rec.skus.length : 0;
    if (nextSkus > prevSkus) seen.set(handle, rec);
  }
  return [...seen.values()];
}

function giftProductPagesCacheKey(params) {
  const rec = params && typeof params === "object" ? params : {};
  const query = {};
  for (const key of ["category", "platform", "q", "giftDelivery"]) {
    if (rec[key]) query[key] = rec[key];
  }
  return JSON.stringify(query);
}

const fetchGiftProductPagesCached = cache(async function fetchGiftProductPagesCached(key) {
  const params = JSON.parse(key);
  const first = await serverFetch(apiPaths.catalogProducts({ ...params, page: 1, perPage: 100, withSkus: true }));
  const rows = [...catalogPageItems(first)];
  const totalPages = Math.min(Number(first?.meta?.totalPages) || 1, 6);
  if (totalPages <= 1) return rows;
  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, index) =>
      serverFetch(apiPaths.catalogProducts({ ...params, page: index + 2, perPage: 100, withSkus: true })),
    ),
  );
  for (const payload of rest) rows.push(...catalogPageItems(payload));
  return rows;
});

async function fetchGiftProductPages(params) {
  return fetchGiftProductPagesCached(giftProductPagesCacheKey(params));
}

async function fetchGiftProductsByPlatform(platform, giftDelivery = "standard") {
  return fetchGiftProductPages({ category: "gift-card", platform, giftDelivery });
}

async function fetchGiftProductsByQuery(id) {
  return fetchGiftProductPages({ category: "gift-card", q: id });
}

const fetchGiftProductByHandle = cache(async function fetchGiftProductByHandle(id) {
  for (const candidate of giftHandleCandidates(id)) {
    try {
      const product = await loadCatalogProduct(candidate);
      if (product && isGiftShopProduct(product)) return product;
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
    }
  }
  return null;
});

function emptyShop(id) {
  return {
    platform: id,
    familyId: giftShopFamilyKey(id) || id,
    gameName: "",
    brandLabel: "",
    bannerName: "",
    regions: [],
    amounts: [],
    allAmounts: [],
    bannerIcon: "",
    buyerFieldsByHandle: {},
    shop: null,
    heroProduct: null,
    subtitle: "",
    seoTitle: "",
    seoDescription: "",
    description: "",
    indexable: false,
    regionHrefs: {},
    initialRegion: "",
    canonicalHref: "",
    redirectTo: "",
    childLinks: [],
    brandPage: null,
    isBrandHub: false,
    temporarilyUnavailable: false,
  };
}

const GENERIC_TOPUP_REGION = /^(ir|iran|global|worldwide|ww|all|any|default|none|n\/a)$/i;

function isGenericTopupRegion(value) {
  const raw = asString(value);
  return !raw || GENERIC_TOPUP_REGION.test(raw);
}

function pickerRegionsForTopup(regions) {
  const unique = [];
  const seen = new Set();
  for (const raw of Array.isArray(regions) ? regions : []) {
    const value = asString(raw);
    if (isGenericTopupRegion(value)) continue;
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(value);
  }
  return unique.length >= 2 ? unique : [];
}

function topupSkuTitle(gameName, skuName) {
  const name = asString(skuName);
  const brand = asString(gameName);
  if (!name) return brand;
  if (brand && name.toLowerCase().startsWith(brand.toLowerCase())) {
    return name.slice(brand.length).replace(/^[\s\-–:]+/, "").trim() || name;
  }
  return name;
}

function splitTopupDenomination(name, unit) {
  const raw = asString(name);
  const unitText = asString(unit);
  const match = raw.match(/^([0-9۰-۹][0-9۰-۹,٬]*)(?:[\s\u200c]+)+(.+)$/u);
  if (match) return { label: match[1], sub: match[2].trim() };
  if (/^[0-9۰-۹][0-9۰-۹,٬]*$/u.test(raw) && unitText) return { label: raw, sub: unitText };
  return { label: raw || unitText, sub: "" };
}

function chargeUnit(value) {
  const raw = asString(value);
  if (!raw || raw.length > 16) return "";
  if (/شناسه|بازیکن|player|login/i.test(raw)) return "";
  return raw;
}

function normalizeTopupUnit(value) {
  const raw = asString(value).toLowerCase();
  if (/یوسی|\buc\b/.test(raw)) return "uc";
  if (/کوین|\bcoins?\b/.test(raw)) return "coin";
  return raw.replace(/\s+/g, "");
}

function skuHasLoginFields(fields) {
  if (!Array.isArray(fields)) return false;
  return fields.some((field) => {
    const name = asString(field?.name).toLowerCase();
    return name === "email" || name === "password" || name === "account_password";
  });
}

function packDedupeKey(row) {
  if (row.loginPack) return `login:${row.skuId || row.key}`;
  const n = row.sort;
  const device = asString(row.region).toLowerCase() || asString(row.handle).toLowerCase();
  if (Number.isFinite(n) && n !== Number.MAX_SAFE_INTEGER) {
    return `${n}:${normalizeTopupUnit(row.sub || row.name)}:${device}`;
  }
  return `name:${asString(row.name || row.label).toLowerCase()}:${device}`;
}

function dedupeTopupAmounts(rows) {
  const best = new Map();
  for (const row of rows) {
    const key = packDedupeKey(row);
    const prev = best.get(key);
    if (!prev || (Number(row.priceValue) || Infinity) < (Number(prev.priceValue) || Infinity)) {
      best.set(key, row);
    }
  }
  return [...best.values()];
}

export async function loadGiftBrandPage(platform) {
  const id = normalizeGiftPlatform(platform);
  if (!id) return null;
  return burstAsync(`gift-brand:${id}`, () => loadGiftBrandPageCached(id));
}

const loadGiftBrandPageCached = cache(async function loadGiftBrandPageCached(id) {
  try {
    const page = await serverFetch(apiPaths.catalogGiftBrandPage(id));
    return asRecord(page);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return null;
    throw error;
  }
});

export async function loadProductHub(hubKey) {
  const id = normalizeGiftPlatform(hubKey);
  if (!id) return null;
  return burstAsync(`product-hub:${id}`, () => loadProductHubCached(id));
}

const loadProductHubCached = cache(async function loadProductHubCached(id) {
  try {
    const hub = await serverFetch(apiPaths.catalogProductHub(id));
    return asRecord(hub);
  } catch (error) {
    if (error instanceof ApiError && (error.statusCode === 404 || error.statusCode === 503)) return null;
    throw error;
  }
});

const HUB_TAB_ORDER = ["games", "top-up", "gift-cards", "accounts", "items", "boosting", "currency"];

export function bannerTabsFromHub(hub) {
  const rec = asRecord(hub);
  const tabs = [];
  for (const raw of Array.isArray(rec.tabs) ? rec.tabs : []) {
    const tab = asRecord(raw);
    const key = asString(tab.tabKey);
    const label = asString(tab.label);
    const href = asString(tab.href);
    if (!key || !label || !href || !href.startsWith("/")) continue;
    tabs.push({ key, label, href, sortOrder: Number(tab.sortOrder) || 0 });
  }
  return sortBannerTabs(tabs);
}

export async function withRegionGiftCardTabs(tabs) {
  const rows = Array.isArray(tabs) ? tabs : [];
  return Promise.all(
    rows.map(async (tab) => {
      const href = asString(tab.href);
      if (asString(tab.key) !== "gift-cards" || !href.startsWith("/gift-card/")) return tab;
      const id = normalizeGiftPlatform(href.replace(/^\/gift-card\//, "").split("/")[0]);
      if (!id || isDedicatedGiftShop(id) || !isGiftBrandHubRequest(id)) return tab;
      const shop = await loadGiftCardShop(id);
      const next = asString(shop?.redirectTo);
      if (!next || next === href) return tab;
      return { ...tab, href: next };
    }),
  );
}

export function withFallbackHubTab(tabs, fallback) {
  const rows = Array.isArray(tabs) ? [...tabs] : [];
  const key = asString(fallback?.key);
  const label = asString(fallback?.label);
  const href = asString(fallback?.href);
  if (!key || !label || !href.startsWith("/")) return sortBannerTabs(rows);
  const exists = rows.some((tab) => asString(tab.key) === key || asString(tab.href) === href);
  if (!exists) rows.push({ key, label, href });
  return sortBannerTabs(rows);
}

function sortBannerTabs(tabs) {
  return [...tabs].sort((a, b) => {
    const ai = HUB_TAB_ORDER.indexOf(a.key);
    const bi = HUB_TAB_ORDER.indexOf(b.key);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return (a.sortOrder || 0) - (b.sortOrder || 0);
  });
}

export async function loadHubByMarketGame(source, fallbackKey = "") {
  const id = typeof source === "number" ? String(source) : asString(source);
  return loadHubByMarketGameCached(id, asString(fallbackKey));
}

const loadHubByMarketGameCached = cache(async function loadHubByMarketGameCached(id, fallbackKey) {
  try {
    if (id) {
      const hub = asRecord(await serverFetch(apiPaths.catalogProductHubByMarketGame(id)));
      if (asString(hub.hubKey)) return hub;
    }
  } catch (error) {
    if (!(error instanceof ApiError && (error.statusCode === 404 || error.statusCode === 503))) throw error;
  }
  const slug =
    normalizeGiftPlatform(fallbackKey) ||
    giftHubPlatform(fallbackKey) ||
    (id && !/^\d+$/.test(id) ? normalizeGiftPlatform(id) : "");
  return slug ? loadProductHub(slug) : null;
});

export function activeHubTabKey(tabs, href, fallbackKey = "gift-cards") {
  const rows = Array.isArray(tabs) ? tabs : [];
  const path = asString(href).split("?")[0];
  const current = rows.find((tab) => asString(tab.href).split("?")[0] === path);
  if (current) return asString(current.key);
  const giftFamily = path.startsWith("/gift-card/") ? giftShopFamilyKey(path.slice("/gift-card/".length)) : "";
  const loose = giftFamily
    ? rows.find((tab) => {
        const tabPath = asString(tab.href).split("?")[0];
        if (!tabPath.startsWith("/gift-card/")) return false;
        return giftShopFamilyKey(tabPath.slice("/gift-card/".length)) === giftFamily;
      })
    : null;
  if (loose) return asString(loose.key);
  const fallback = rows.find((tab) => asString(tab.key) === fallbackKey);
  return fallback ? asString(fallback.key) : asString(rows[0]?.key);
}

export function tabForStoreCategory(hub, categoryKey) {
  const key = asString(categoryKey || "").toLowerCase();
  const tabs = Array.isArray(hub?.tabs) ? hub.tabs : [];
  return (
    tabs.find((raw) => {
      const tab = asRecord(raw);
      if (asString(tab.storeCategory).toLowerCase() === key) return true;
      if (key === "top-ups") {
        return (
          asString(tab.tabKey) === "top-up" ||
          asString(tab.fulfillmentType) === "topup" ||
          asString(tab.catalogGroupSlug) === "game-topup"
        );
      }
      if (key === "gift-cards") {
        return asString(tab.tabKey) === "gift-cards" || asString(tab.renderer) === "code-card";
      }
      if (key === "accounts") {
        const tabKey = asString(tab.tabKey);
        return tabKey === "accounts" || (asString(tab.renderer) === "account-listing" && tabKey !== "items" && tabKey !== "currency");
      }
      if (key === "boosting") {
        return asString(tab.tabKey) === "boosting" || asString(tab.renderer) === "service-request";
      }
      if (key === "items") {
        return asString(tab.tabKey) === "items";
      }
      if (key === "games") {
        return (
          asString(tab.tabKey) === "games" ||
          asString(tab.catalogGroupSlug) === "game-keys" ||
          asString(tab.href).includes("/shop/games/")
        );
      }
      if (key === "currency") {
        const hubCategory = asString(hub?.storeCategoryKey).toLowerCase();
        return (
          asString(tab.tabKey) === "currency" ||
          asString(tab.storeCategory).toLowerCase() === "currency" ||
          (hubCategory === "currency" &&
            (asString(tab.tabKey) === "top-up" || asString(tab.fulfillmentType) === "topup" || asString(tab.href).includes("/shop/currency/")))
        );
      }
      return false;
    }) || null
  );
}

function mapGiftBrandBlocks(page) {
  const blocks = [];
  const intro = asString(page.intro);
  if (intro) blocks.push({ p: intro });
  for (const raw of Array.isArray(page.blocks) ? page.blocks : []) {
    const block = asRecord(raw);
    const type = asString(block.type);
    const text = asString(block.text);
    const items = (Array.isArray(block.items) ? block.items : []).map(asString).filter(Boolean);
    if ((type === "h2" || type === "p") && text) {
      blocks.push(type === "h2" ? { h2: text } : { p: text });
      continue;
    }
    if (type === "ul" && items.length) blocks.push({ ul: items });
    if (type === "ol" && items.length) blocks.push({ list: items });
  }
  const howTo = page.howTo && typeof page.howTo === "object" ? asRecord(page.howTo) : null;
  if (howTo) {
    const title = asString(howTo.title);
    const howIntro = asString(howTo.intro);
    const steps = (Array.isArray(howTo.steps) ? howTo.steps : []).map(asString).filter(Boolean);
    const after = asString(howTo.after);
    if (title) blocks.push({ h2: title });
    if (howIntro) blocks.push({ p: howIntro });
    if (steps.length) blocks.push({ list: steps });
    if (after) blocks.push({ p: after });
  }
  return blocks;
}

export function giftBrandPageSeo(page, fallbackTitle) {
  if (!page) return null;
  const rec = asRecord(page);
  const blocks = mapGiftBrandBlocks(rec);
  const title = asString(rec.h1) || asString(fallbackTitle);
  if (!title && blocks.length === 0) return null;
  return { title, blocks };
}

export function giftBrandPageMeta(page, fallback) {
  const rec = asRecord(page);
  const seo = asRecord(rec.seo);
  return {
    title: asString(seo.title) || asString(rec.h1) || asString(fallback?.title),
    description: asString(seo.description) || asString(fallback?.description),
  };
}

export function catalogProductSeoBlocks(product, fallbackTitle) {
  const rec = asRecord(product);
  const title = asString(rec.seoTitle) || asString(fallbackTitle) || asString(rec.title);
  const description = asString(rec.description);
  if (!title && !description) return null;
  const blocks = description
    .split(/\n+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => ({ p: part }));
  return { title, blocks };
}

function pickActiveGiftProduct(products, requestedId) {
  const keys = new Set(giftHandleCandidates(requestedId));
  const list = Array.isArray(products) ? products : [];
  const telegramFirst =
    isTelegramShopId(requestedId) && list.some((item) => isTelegramDirectProduct(item))
      ? list.filter((item) => isTelegramDirectProduct(item))
      : list;
  const matchHandle = (rows) =>
    rows.find((item) => {
      const rec = asRecord(item);
      return keys.has(normalizeGiftPlatform(rec.handle)) || keys.has(giftCardPathKey(rec));
    });
  return (
    matchHandle(telegramFirst) ||
    telegramFirst.find((item) => asRecord(item).isPopular) ||
    telegramFirst[0] ||
    matchHandle(list) ||
    list[0] ||
    null
  );
}

function overlayProductSeo(products, detail) {
  const rec = asRecord(detail);
  const handle = asString(rec.handle);
  if (!handle) return products;
  return products.map((item) => {
    if (asString(asRecord(item).handle) !== handle) return item;
    return {
      ...item,
      title: rec.title || item.title,
      seoTitle: rec.seoTitle ?? item.seoTitle,
      seoDescription: rec.seoDescription ?? item.seoDescription,
      description: rec.description ?? item.description,
      descriptionHtml: rec.descriptionHtml ?? item.descriptionHtml,
      indexable: rec.indexable ?? item.indexable,
      isPopular: rec.isPopular ?? item.isPopular,
      subtitle: rec.subtitle || item.subtitle,
      shortDescription: rec.shortDescription || item.shortDescription,
    };
  });
}

export async function loadGiftCardShop(platform, options = {}) {
  const id = normalizeGiftPlatform(platform);
  if (!id) return emptyShop(id);
  const giftDelivery = asString(options.giftDelivery) || "standard";
  return burstAsync(`gift-shop:${id}:${giftDelivery}`, () => loadGiftCardShopCached(id, giftDelivery));
}

const loadGiftCardShopCached = cache(async function loadGiftCardShopCached(id, giftDelivery) {
  const family = giftShopFamilyKey(id) || id;
  const aliases = [...new Set([family, ...platformQueryIds(family)])];

  let products = [];
  for (const alias of aliases) {
    try {
      products = mergeGiftProducts([...products, ...(await fetchGiftProductsByPlatform(alias, giftDelivery))]);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
    }
  }
  let byHandle = null;
  try {
    byHandle = await fetchGiftProductByHandle(id);
    if (byHandle) products = overlayProductSeo(mergeGiftProducts([...products, byHandle]), byHandle);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
  }

  if (id.startsWith("telegram") || family.startsWith("telegram")) {
    try {
      products = mergeGiftProducts([...products, ...(await fetchGiftProductPages({ category: "telegram", withSkus: true }))]);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
    }
  }

  if (products.length === 0) {
    try {
      products = (await fetchGiftProductsByQuery(family)).filter((item) => belongsToShop(item, family));
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      products = [];
    }
  }
  if (products.length === 0) {
    try {
      products = (await fetchGiftProductPages({ q: family, withSkus: true })).filter((item) => belongsToShop(item, family));
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
    }
  }
  const activeHandle = asString(byHandle?.handle);
  products = products.filter((item) => {
    if (activeHandle && asString(asRecord(item).handle) === activeHandle) return true;
    if (!belongsToShop(item, family)) return false;
    if (isGiftBrandHubRequest(id)) return true;
    return matchesGiftDelivery(item, giftDelivery);
  });
  products.sort((left, right) => Number(isTelegramDirectProduct(right)) - Number(isTelegramDirectProduct(left)));
  if (products.length === 0) return emptyShop(id);
  const familyProducts = products.filter((item) => {
    if (!belongsToShop(item, family)) return false;
    if (isGiftBrandHubRequest(id)) return true;
    return matchesGiftDelivery(item, giftDelivery);
  });
  const requestedHref = giftShopHref(id);
  if (family !== id && !isGiftBrandHubRequest(id)) {
    const scoped = products.filter((item) => giftShopHrefFromProduct(item) === requestedHref);
    if (!scoped.length) return emptyShop(id);
    products = scoped;
  }

  let buyerFieldsByHandle = {};
  if (products.some(isTelegramDirectProduct)) {
    const loaded = await loadCatalogProductDetails(products);
    buyerFieldsByHandle = loaded.buyerFieldsByHandle;
    const detailed = loaded.details.filter((row) => asString(row.handle) && belongsToShop(row, family));
    if (detailed.length) products = detailed;
  }

  const active = pickActiveGiftProduct(products, id) || asRecord(products[0]);
  if (asString(active.handle) && !asString(active.seoTitle) && !asString(active.description)) {
    try {
      const full = await fetchGiftProductByHandle(asString(active.handle));
      if (full) {
        products = overlayProductSeo(mergeGiftProducts([full, ...products]), full);
      }
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
    }
  }
  const heroProduct = pickActiveGiftProduct(products, id) || asRecord(products[0]);
  const { regions, regionHrefs } = giftFamilyRegionPicker(familyProducts, giftShopHrefFromProduct);

  let amounts = [];
  let bannerIcon = asString(heroProduct.thumbnail) || asString(heroProduct.imageUrl) || asString(heroProduct.image);
  let gameName =
    stripRegion(preferFaTitle(heroProduct)) ||
    stripRegion(heroProduct.title) ||
    stripRegion(heroProduct.titleEn) ||
    asString(heroProduct.brand) ||
    (asString(heroProduct.handle) ? id : "");

  for (const item of products) {
    const rec = asRecord(item);
    const handle = asString(rec.handle);
    const region = asString(rec.region);
    const thumbnail = asString(rec.thumbnail) || asString(rec.imageUrl) || asString(rec.image);
    if (!bannerIcon && thumbnail) bannerIcon = thumbnail;
    const skus = Array.isArray(rec.skus) ? rec.skus : [];
    if (!handle || skus.length === 0) continue;
    for (const raw of skus) {
      const sku = asRecord(raw);
      const price = Number(sku.price);
      const name = asString(sku.name) || asString(sku.nameEn);
      if (!Number.isFinite(price) || price <= 0) continue;
      const amountRegion = asString(sku.region) || region;
      const face = sku.face && typeof sku.face === "object" ? sku.face : null;
      const faceLabel = asString(face?.label);
      const usdLabel = asString(face?.usdLabel);
      const shopHref = giftShopHref(id);
      amounts.push({
        key: `${handle}:${sku.id || name}`,
        skuId: sku.id || null,
        priceToman: price,
        orderable: rec.isOrderable !== false && rec.available !== false && !rec.temporarilyUnavailable,
        label: faceLabel || skuLabel(gameName, name),
        faceLabel,
        usdLabel,
        faceAmount: face?.amount,
        faceCurrency: asString(face?.currency),
        faceApproximate: face?.approximate === true,
        face,
        from: formatTomanPrice(price),
        img: thumbnail,
        region: amountRegion,
        path: asString(sku.path),
        variantSlug: asString(sku.variantSlug),
        href: asString(sku.path) || (sku.id ? hrefWithSku(shopHref, sku.id) : shopHref),
        handle,
        sort: denominationSort(name),
        name,
        nameEn: asString(sku.nameEn || sku.name_en),
        code: asString(sku.code),
        instantUse: rec.instantUse === true || asString(rec.giftDelivery) === "instant_use",
      });
    }
  }

  amounts = withVariantPaths(amounts, giftShopHref(id));
  amounts.sort((a, b) => a.sort - b.sort || a.label.localeCompare(b.label, "fa"));
  const allAmounts = amounts;
  if (isTelegramShopId(id)) amounts = dedupeTelegramShopAmounts(amounts);

  const canonicalHref = giftShopHrefFromProduct(heroProduct);
  const childLinks = brandHubChildLinks(products, id);
  let brandPage = null;
  if (isGiftBrandHubRequest(id)) {
    brandPage = publishedGiftBrandPage(await loadGiftBrandPage(family));
    if (!brandPage && family !== id) brandPage = publishedGiftBrandPage(await loadGiftBrandPage(id));
  }
  const temporarilyUnavailable =
    products.length > 0 && products.every((item) => asRecord(item).temporarilyUnavailable === true);
  const regionShopHref = pickGiftRegionShopHref(products, id);
  const isBrandHub = false;
  const liveHref = giftShopHref(id);
  const familyRoot = family === id || isGiftBrandHubRequest(id) || (liveHref !== requestedHref);
  const redirectTo = isDedicatedGiftShop(id) || !familyRoot
    ? ""
    : regionShopHref && regionShopHref !== requestedHref
      ? regionShopHref
      : canonicalHref && canonicalHref !== requestedHref
        ? canonicalHref
        : liveHref && liveHref !== requestedHref
          ? liveHref
          : "";

  return {
    platform: id,
    familyId: family,
    gameName,
    brandLabel: gameName,
    bannerName: giftShopBannerName(gameName, id),
    regions,
    amounts,
    allAmounts,
    bannerIcon,
    buyerFieldsByHandle,
    heroProduct,
    subtitle: asString(heroProduct.subtitle) || asString(heroProduct.shortDescription),
    seoTitle: asString(heroProduct.seoTitle),
    seoDescription: asString(heroProduct.seoDescription),
    description: asString(heroProduct.description),
    indexable: heroProduct.indexable !== false,
    regionHrefs,
    initialRegion: asString(heroProduct.region),
    canonicalHref,
    redirectTo,
    childLinks,
    brandPage,
    isBrandHub,
    temporarilyUnavailable,
  };
});


function belongsToTopupShop(product, id) {
  const rec = asRecord(product);
  const want = canonicalTopupHrefKey(id) || normalizeGiftPlatform(id);
  if (!want) return false;
  const fulfillment = asString(rec.fulfillmentType).toLowerCase();
  const handle = canonicalTopupHrefKey(rec.handle) || normalizeGiftPlatform(rec.handle);
  if (fulfillment === "giftcard" || handle.startsWith("giftcard-")) return false;
  if (want === "telegram-stars" || want === "telegram") {
    return fulfillment === "telegram-stars" || handle.includes("telegram-stars");
  }
  if (want === "telegram-premium") {
    return fulfillment === "telegram-premium" || handle.includes("telegram-premium");
  }
  const platform = canonicalTopupHrefKey(rec.platform) || normalizeGiftPlatform(rec.platform);
  const hub = canonicalTopupHrefKey(topupHubKeyFromProduct(rec));
  if (hub === want || platform === want || handle === want) return true;
  const regionalChild = (value) => {
    const raw = asString(value).toLowerCase();
    if (!raw.startsWith(`${want}-`)) return false;
    return Boolean(hubRegionCode(raw));
  };
  return regionalChild(hub) || regionalChild(platform) || regionalChild(handle);
}

async function fetchTopupProductsByPlatform(platform) {
  const id = canonicalTopupHrefKey(platform) || normalizeGiftPlatform(platform);
  if (id === "telegram-stars" || id === "telegram-premium" || id === "telegram") {
    const family = id === "telegram-premium" ? "telegram-premium" : "telegram-stars";
    return fetchGiftProductPages({ q: family });
  }
  const exact = await fetchGiftProductPages({ category: "game-topup", platform: id });
  if (exact.length > 0) return exact;
  return fetchGiftProductPages({ category: "game-topup", q: id.replace(/-/g, " ") });
}

function pickTopupShop(details) {
  let fallback = null;
  for (const rec of details) {
    const shop = asRecord(rec.shop);
    const hasShop =
      Boolean(asString(shop.identity)) ||
      (Array.isArray(shop.devices) && shop.devices.length > 0) ||
      Boolean(asString(shop.noticeTitle)) ||
      Boolean(asString(shop.noticeBody)) ||
      Boolean(asString(shop.description)) ||
      (Array.isArray(shop.faq) && shop.faq.length > 0) ||
      (Array.isArray(shop.siblings) && shop.siblings.length > 1);
    if (!hasShop) continue;
    if (asString(rec.code).startsWith("local-topup-")) return shop;
    if (!fallback) fallback = shop;
  }
  return fallback;
}

function listSkuHasInputFields(sku) {
  return Array.isArray(asRecord(sku).inputFields) && asRecord(sku).inputFields.length > 0;
}

function productHasPricedSkuWithoutListFields(product) {
  const skus = Array.isArray(asRecord(product).skus) ? product.skus : [];
  for (const raw of skus) {
    const sku = asRecord(raw);
    const price = Number(sku.price);
    if (!Number.isFinite(price) || price <= 0) continue;
    if (!listSkuHasInputFields(sku)) return true;
  }
  return false;
}

function topupShopDetailProducts(products) {
  const chosen = [];
  const seen = new Set();
  const add = (item) => {
    const rec = asRecord(item);
    const handle = asString(rec.handle);
    if (!handle || seen.has(handle) || chosen.length >= 24) return;
    seen.add(handle);
    chosen.push(rec);
  };
  add(products[0]);
  for (const item of products) {
    if (asString(asRecord(item).code).startsWith("local-topup-")) add(item);
  }
  return chosen;
}

function applyTopupDetailFallbacks(products, loaded) {
  const buyerFieldsByHandle = { ...asRecord(loaded.buyerFieldsByHandle) };
  const ackModeByHandle = { ...asRecord(loaded.ackModeByHandle) };
  const firstHandle = asString(asRecord(products[0]).handle);
  const fallbackFields = Array.isArray(buyerFieldsByHandle[firstHandle]) ? buyerFieldsByHandle[firstHandle] : [];
  const fallbackAck = Boolean(ackModeByHandle[firstHandle]);
  for (const item of products) {
    const handle = asString(asRecord(item).handle);
    if (!handle) continue;
    if (!Array.isArray(buyerFieldsByHandle[handle]) && productHasPricedSkuWithoutListFields(item)) {
      buyerFieldsByHandle[handle] = fallbackFields;
    }
    if (ackModeByHandle[handle] == null) ackModeByHandle[handle] = fallbackAck;
  }
  return { ...loaded, buyerFieldsByHandle, ackModeByHandle };
}

async function loadCatalogProductDetails(products) {
  const handles = [];
  const seen = new Set();
  for (const item of products) {
    const handle = asString(asRecord(item).handle);
    if (!handle || seen.has(handle)) continue;
    seen.add(handle);
    handles.push(handle);
    if (handles.length >= 24) break;
  }
  const details = await Promise.all(
    handles.map(async (handle) => {
      try {
        return asRecord(await loadCatalogProduct(handle));
      } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        return { handle, inputFields: [] };
      }
    }),
  );
  const buyerFieldsByHandle = {};
  const ackModeByHandle = {};
  for (const detail of details) {
    const handle = asString(detail.handle);
    if (!handle) continue;
    buyerFieldsByHandle[handle] = Array.isArray(detail.inputFields) ? detail.inputFields : [];
    ackModeByHandle[handle] = catalogNeedsIdAck(detail);
  }
  return { details, buyerFieldsByHandle, ackModeByHandle };
}

async function loadTopupDetails(products) {
  const { details, buyerFieldsByHandle, ackModeByHandle } = await loadCatalogProductDetails(products);
  return { details, buyerFieldsByHandle, ackModeByHandle, shop: pickTopupShop(details) };
}

const loadTopupShopCached = cache(async function loadTopupShopCached(id) {
  if (!id) return emptyShop(id);
  let products = [];
  try {
    products = mergeGiftProducts(await fetchTopupProductsByPlatform(id));
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    products = [];
  }
  products = products.filter((item) => belongsToTopupShop(item, id));

  const regions = [];
  const seenRegion = new Set();
  const amounts = [];
  const shopHref = topupShopHref(id);
  let bannerIcon = "";
  let gameName = "";

  for (const item of products) {
    const rec = asRecord(item);
    const handle = asString(rec.handle);
    const region = asString(rec.region);
    const thumbnail = asString(rec.thumbnail) || asString(rec.imageUrl) || asString(rec.image);
    if (!bannerIcon && thumbnail) bannerIcon = thumbnail;
    const productFa = stripRegion(preferFaTitle(rec) || rec.title);
    const productEn = stripRegion(asString(rec.titleEn) || asString(rec.nameEn) || asString(rec.brand));
    if (!gameName) {
      gameName =
        pickTopupDisplayName({
          hubKey: id,
          nameEn: rec.titleEn || rec.nameEn || rec.brand,
          faTitle: preferFaTitle(rec) || rec.title,
        }) ||
        productFa ||
        productEn ||
        rec.brand ||
        id;
    }
    if (region && !seenRegion.has(region)) {
      seenRegion.add(region);
      regions.push(region);
    }
    const unit = chargeUnit(rec.subtitle);
    const skus = Array.isArray(rec.skus) ? rec.skus : [];
    if (!handle || skus.length === 0) continue;
    for (const raw of skus) {
      const sku = asRecord(raw);
      const price = Number(sku.price);
      const name = asString(sku.name) || asString(sku.nameEn);
      if (!Number.isFinite(price) || price <= 0) continue;
      const amountRegion = asString(sku.region) || region;
      if (amountRegion && !seenRegion.has(amountRegion)) {
        seenRegion.add(amountRegion);
        regions.push(amountRegion);
      }
      const nameEn = asString(sku.nameEn) || asString(sku.name_en);
      const title = topupSkuTitle(gameName, name);
      const split = splitTopupDenomination(title, unit);
      const original = Number(sku.originalPrice);
      const sale = discountLabel(price, original);
      const skuFields = Array.isArray(sku.inputFields) && sku.inputFields.length ? sku.inputFields : null;
      const loginPack = skuHasLoginFields(skuFields);
      amounts.push({
        key: `${handle}:${sku.id || name}`,
        skuId: sku.id || null,
        buyerFields: skuFields,
        loginPack,
        label: split.label,
        sub: split.sub,
        nameEn,
        searchText: joinTopupSearchText(
          name,
          nameEn,
          title,
          split.label,
          split.sub,
          gameName,
          productFa,
          productEn,
          rec.handle,
        ),
        from: formatTomanPrice(price),
        priceValue: price,
        priceToman: price,
        orderable: rec.isOrderable !== false && rec.available !== false && !rec.temporarilyUnavailable,
        discount: sale ? `${sale}*` : "",
        was: sale ? formatTomanPrice(original) : "",
        img: thumbnail,
        region: isGenericTopupRegion(amountRegion) ? "" : amountRegion,
        path: asString(sku.path),
        variantSlug: asString(sku.variantSlug),
        href: asString(sku.path) || (sku.id && shopHref ? hrefWithSku(shopHref, sku.id) : shopHref || null),
        handle,
        sort: denominationSort(name),
        name: title,
        code: asString(sku.code),
        face: sku.face && typeof sku.face === "object" ? sku.face : null,
        instantUse: false,
        popular: false,
      });
    }
  }

  const routedAmounts = withVariantPaths(amounts, shopHref);
  const uniqueAmounts = dedupeTopupAmounts(routedAmounts).sort((a, b) => {
    const aPack = a.sub ? 0 : 1;
    const bPack = b.sub ? 0 : 1;
    return aPack - bPack || a.sort - b.sort || a.label.localeCompare(b.label, "fa");
  });
  const popularIndex = uniqueAmounts.length >= 3 ? Math.min(2, uniqueAmounts.length - 1) : 0;
  if (uniqueAmounts[popularIndex]) uniqueAmounts[popularIndex].popular = true;
  const detailProducts = topupShopDetailProducts(products);
  const loaded = detailProducts.length
    ? await loadTopupDetails(detailProducts)
    : { details: [], buyerFieldsByHandle: {}, ackModeByHandle: {}, shop: null };
  const { details, buyerFieldsByHandle, ackModeByHandle, shop } = applyTopupDetailFallbacks(products, loaded);
  const configuredDevices = Array.isArray(shop?.devices) ? shop.devices.filter((item) => asString(item?.key)) : [];
  const pickerRegions = configuredDevices.length > 0 ? [] : pickerRegionsForTopup(regions);
  for (const row of uniqueAmounts) {
    row.needsIdAck = Boolean(ackModeByHandle[row.handle]);
  }
  const firstHandle = asString(asRecord(products[0]).handle);
  const heroProduct =
    (Array.isArray(details) ? details.find((row) => asString(row.handle) === firstHandle) : null) || asRecord(products[0]);

  return {
    platform: id,
    gameName,
    brandLabel: gameName,
    bannerName: fcFamilyBannerName(id, giftShopBannerName(gameName, id)),
    regions: pickerRegions,
    amounts: uniqueAmounts,
    allAmounts: routedAmounts,
    bannerIcon,
    buyerFieldsByHandle,
    shop,
    heroProduct,
    seoTitle: asString(heroProduct.seoTitle) || asString(shop?.seoTitle),
    seoDescription: asString(heroProduct.seoDescription) || asString(shop?.seoDescription),
    indexable: heroProduct.indexable !== false,
  };
});

export function loadTopupShop(platform) {
  const id = canonicalTopupHrefKey(platform) || normalizeGiftPlatform(platform);
  return loadTopupShopCached(id);
}
