import { cache } from "react";
import { buildNavMega } from "./nav-mega";
import {
  ALL_MEGA_VERTICALS,
  filterMegaGames,
  flattenMegaCatalog,
  rankMegaHits,
} from "./mega-gift-search";

export const loadSearchNavMega = cache(async (verticalKey) => {
  try {
    return await buildNavMega(verticalKey);
  } catch {
    return null;
  }
});

export async function loadGlobalSearchHubHits(query, labels) {
  const megaEntries = await Promise.all(
    ALL_MEGA_VERTICALS.map(async (key) => [key, await loadSearchNavMega(key)]),
  );
  const megas = Object.fromEntries(megaEntries);
  return rankMegaHits(filterMegaGames(flattenMegaCatalog(megas, labels), query), query);
}
