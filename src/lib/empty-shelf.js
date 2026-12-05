import { cache } from "react";
import { apiPaths } from "./api-paths";
import { consolePlatform, consoleShopKey } from "./console-games";
import { isGameKeyLauncher, loadGameKeyProducts, showGameKeyCatalog } from "./game-key-shop";
import { loadProductHub, tabForStoreCategory } from "./gift-card-shop";
import { ApiError, serverFetch } from "./server-fetcher";
import {
  hubCardsFromCategory,
  loadCatalogGroupCards,
  loadMarketGameCards,
  loadPlatformListings,
  loadStoreCategory,
} from "./store-engine";

async function consoleSellEnabled(platform) {
  const row = consolePlatform(platform);
  if (!row) return false;
  try {
    const data = await serverFetch(apiPaths.marketConsoles);
    const items = Array.isArray(data?.items) ? data.items : [];
    const apiRow = items.find((item) => item?.platform === platform);
    if (apiRow) return Boolean(apiRow.sell_enabled);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
  }
  return Boolean(row.sell);
}

/** True when the console hub has nothing to sell. Fail-open on unexpected errors. */
export const gamesPlatformShelfEmpty = cache(async function gamesPlatformShelfEmpty(platform) {
  const key = consoleShopKey(platform);
  if (!key || !consolePlatform(key)) return false;
  try {
    const sell = await consoleSellEnabled(key);
    const listings = await loadPlatformListings({ platform: key, offer: "ConsoleGame", perPage: 1 });
    if (listings.items.length) return false;
    const hub = await loadProductHub(key);
    const gamesTab = tabForStoreCategory(hub, "games");
    const showKeys = showGameKeyCatalog({ shopSlug: key, sell, gamesTab }) || isGameKeyLauncher(key);
    if (showKeys) {
      const keys = await loadGameKeyProducts({ platform: key === "pc" ? "pc" : key, page: 1, perPage: 1 });
      if (keys.items.length) return false;
    }
    return true;
  } catch (error) {
    if (error instanceof ApiError) return false;
    return false;
  }
});

/** True when boosting has no hub, catalog, or market cards. */
export const boostingShelfEmpty = cache(async function boostingShelfEmpty() {
  try {
    const row = await loadStoreCategory("boosting");
    if (hubCardsFromCategory(row).length) return false;
    if (row?.catalogGroupSlug) {
      const catalog = await loadCatalogGroupCards(row.catalogGroupSlug);
      if (catalog.length) return false;
    }
    const market = await loadMarketGameCards(row?.marketOffer || "RequestedBoosting", "boosting");
    return market.length === 0;
  } catch (error) {
    if (error instanceof ApiError) return false;
    return false;
  }
});
