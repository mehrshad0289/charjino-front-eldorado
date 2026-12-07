import {
  giftHubPlatform,
  loadHubByMarketGame,
  loadProductHub,
  normalizeGiftPlatform,
  tabForStoreCategory,
} from "./gift-card-shop";
import { resolveMarketGame } from "./store-engine";
import { ApiError } from "./server-fetcher";

export const MARKET_SHOP_CATEGORIES = ["accounts", "items", "currency", "boosting"];

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function shopHubPath(category, hub) {
  const key = asString(category).toLowerCase();
  const raw = asString(hub);
  if (!key || !raw) return "";
  return `/shop/${key}/${encodeURIComponent(raw)}`;
}

export function sameShopPath(left, right) {
  const a = decodeURIComponent(asString(left).split("?")[0]);
  const b = decodeURIComponent(asString(right).split("?")[0]);
  return Boolean(a) && a === b;
}

function tabHref(hub, categoryKey) {
  const key = asString(categoryKey).toLowerCase();
  const href = asString(tabForStoreCategory(hub, key)?.href).split("?")[0];
  return href.startsWith(`/shop/${key}/`) ? href : "";
}

export async function canonicalShopHubPath(category, hub) {
  const key = asString(category).toLowerCase();
  const raw = asString(hub);
  if (!MARKET_SHOP_CATEGORIES.includes(key) || !raw) return "";
  try {
    const fromHub = tabHref(
      await loadProductHub(giftHubPlatform(raw) || normalizeGiftPlatform(raw) || raw),
      key,
    );
    if (fromHub) return fromHub;

    const game = await resolveMarketGame(key, raw);
    const source = game?.id != null ? String(game.id) : raw;
    return tabHref(await loadHubByMarketGame(source, game?.game_name || raw), key);
  } catch (error) {
    if (error instanceof ApiError && (error.statusCode === 503 || error.statusCode === 404)) return "";
    throw error;
  }
}

export async function canonicalMarketGamePath(id) {
  const source = asString(id);
  if (!source) return "";
  const hub = await loadHubByMarketGame(source);
  return (
    tabHref(hub, "accounts") ||
    tabHref(hub, "items") ||
    tabHref(hub, "currency") ||
    tabHref(hub, "boosting") ||
    ""
  );
}

export async function withCanonicalShopTabs(tabs) {
  const rows = Array.isArray(tabs) ? tabs : [];
  return Promise.all(
    rows.map(async (tab) => {
      const href = asString(tab?.href).split("?")[0];
      const match = href.match(/^\/shop\/(accounts|items|currency|boosting)\/([^/]+)$/);
      if (!match) return tab;
      const canonical = await canonicalShopHubPath(match[1], decodeURIComponent(match[2]));
      if (!canonical || canonical === href || canonical === `/shop/${match[1]}`) return tab;
      return { ...tab, href: canonical };
    }),
  );
}
