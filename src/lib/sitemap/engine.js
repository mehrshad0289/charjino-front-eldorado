import { apiPaths } from "../api-paths";
import { blogCategoryPath, blogPostPath } from "../blog";
import { CONSOLE_PLATFORMS } from "../console-games";
import { productHref } from "../format-toman";
import {
  isGameKeyProduct,
  isGiftShopProduct,
  isSteamGiftsProduct,
  isTopupProduct,
  storefrontProductHref,
} from "../gift-card-shop";
import { listingShopHref } from "../listing";
import { NAV_VERTICALS, buildNavMegaCached } from "../nav-mega";
import { serverFetch, ApiError } from "../server-fetcher";
import { STORE_CATEGORY_KEYS, hubCardsFromCategory, loadStoreCategory } from "../store-engine";
import { absoluteUrl } from "../site";
import {
  CATALOG_PER_PAGE,
  LISTING_MAX_PAGES,
  LISTING_PER_PAGE,
  SITEMAP_CHUNK_SIZE,
  SITEMAP_FRESH_MS,
  SITEMAP_REVALIDATE_DEBOUNCE_MS,
} from "./config";
import { markStale, readChunk, writeChunk } from "./file-cache";
import { catalogFileIds, listingFileIds, parseSitemapFileId, sitemapFileId } from "./ids";
import { chunkPublicUrl, sitemapIndexXml, sitemapLastmod, urlsetXml } from "./xml";

const inflight = new Map();
let revalidateTimer = null;

const STATIC_PATHS = [
  "/",
  ...STORE_CATEGORY_KEYS.map((key) => `/shop/${key}`),
  ...CONSOLE_PLATFORMS.map((row) => `/shop/games/${row.key}`),
  "/become-seller",
  "/about-us",
  "/privacy-policy",
  "/terms-of-service",
  "/contact-us",
  "/dmca",
  "/support",
  "/playstation-plus",
  "/xbox-game-pass",
];

function chunkKey(id) {
  return `chunk-${id}`;
}

function indexKey() {
  return "index";
}

function isFresh(chunk) {
  return Boolean(chunk && chunk.generatedAt > 0 && Date.now() - chunk.generatedAt < SITEMAP_FRESH_MS);
}

function uniqueLocs(paths) {
  const seen = new Set();
  const locs = [];
  for (const path of paths) {
    const raw = String(path || "").split("?")[0].trim();
    if (!raw || !raw.startsWith("/") || seen.has(raw)) continue;
    seen.add(raw);
    locs.push(absoluteUrl(raw));
  }
  return locs;
}

async function buildPagesChunk() {
  const locs = uniqueLocs(STATIC_PATHS);
  return { generatedAt: Date.now(), locs, lastmods: locs.map(() => null), excluded: 0, lastError: null };
}

async function buildHubsChunk() {
  const paths = [];
  for (const key of Object.keys(NAV_VERTICALS)) {
    try {
      const mega = await buildNavMegaCached(key);
      for (const row of [...(mega.popular || []), ...(mega.all || [])]) {
        const href = String(row?.href || "").split("?")[0];
        if (href.startsWith("/")) paths.push(href);
      }
    } catch {
      /* keep other verticals */
    }
  }
  for (const key of STORE_CATEGORY_KEYS) {
    try {
      const row = await loadStoreCategory(key);
      for (const card of hubCardsFromCategory(row)) {
        const href = String(card?.href || "").split("?")[0];
        if (href.startsWith("/")) paths.push(href);
      }
    } catch {
      /* keep other categories */
    }
  }
  const locs = uniqueLocs(paths);
  return { generatedAt: Date.now(), locs, lastmods: locs.map(() => null), excluded: 0, lastError: null };
}

function blogRows(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}

function isPublicSlug(value) {
  const slug = String(value || "").trim();
  if (!slug || /[/?#]/.test(slug) || /^\d+$/.test(slug)) return false;
  return true;
}

function categorySlugFromPost(post) {
  if (!post || typeof post !== "object") return "";
  const nested = post.category && typeof post.category === "object" ? post.category.slug : "";
  return String(nested || post.categorySlug || post.category_slug || "").trim();
}

async function categorySlugByPostSlug(needed) {
  const map = new Map();
  if (!needed.size) return map;
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages && page <= LISTING_MAX_PAGES && map.size < needed.size) {
    let payload;
    try {
      payload = await serverFetch(apiPaths.blogPosts({ page, perPage: 100 }));
    } catch (error) {
      if (error instanceof ApiError) break;
      throw error;
    }
    const items = blogRows(payload?.items ?? payload);
    for (const item of items) {
      const slug = String(item?.slug || "").trim();
      const categorySlug = categorySlugFromPost(item);
      if (!needed.has(slug) || !isPublicSlug(categorySlug)) continue;
      map.set(slug, categorySlug);
    }
    const reported = Number(payload?.meta?.totalPages);
    totalPages = Number.isFinite(reported) && reported > 0 ? reported : page;
    if (!items.length) break;
    page += 1;
  }
  return map;
}

async function buildBlogChunk() {
  const entries = [{ path: "/blog", lastmod: null }];
  let excluded = 0;
  let lastError = null;
  try {
    const data = await serverFetch(apiPaths.blogSitemap);
    for (const category of blogRows(data?.categories)) {
      const slug = String(category?.slug || "").trim();
      if (!isPublicSlug(slug)) {
        excluded += 1;
        continue;
      }
      entries.push({
        path: blogCategoryPath(slug),
        lastmod: sitemapLastmod(category?.lastmod || category?.updatedAt || category?.updated_at) || null,
      });
    }
    const posts = blogRows(data?.posts);
    const missing = new Set();
    for (const post of posts) {
      const slug = String(post?.slug || "").trim();
      if (!isPublicSlug(slug)) {
        excluded += 1;
        continue;
      }
      if (!isPublicSlug(categorySlugFromPost(post))) missing.add(slug);
    }
    const lookedUp = await categorySlugByPostSlug(missing);
    for (const post of posts) {
      const slug = String(post?.slug || "").trim();
      if (!isPublicSlug(slug)) continue;
      const categorySlug = categorySlugFromPost(post) || lookedUp.get(slug) || "";
      const path = isPublicSlug(categorySlug) ? blogPostPath(categorySlug, slug) : "";
      if (!path) {
        excluded += 1;
        continue;
      }
      entries.push({
        path,
        lastmod: sitemapLastmod(post?.lastmod || post?.updatedAt || post?.updated_at) || null,
      });
    }
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    lastError = String(error?.message || error);
  }
  const seen = new Set();
  const locs = [];
  const lastmods = [];
  for (const entry of entries) {
    const raw = String(entry.path || "").split("?")[0].trim();
    if (!raw.startsWith("/") || seen.has(raw)) continue;
    seen.add(raw);
    locs.push(absoluteUrl(raw));
    lastmods.push(entry.lastmod || null);
  }
  return { generatedAt: Date.now(), locs, lastmods, excluded, lastError };
}

function listingRows(payload) {
  return Array.isArray(payload?.items) ? payload.items : Array.isArray(payload) ? payload : [];
}

function isPublicCatalogHandle(value) {
  const handle = String(value || "").trim();
  if (!handle || /[/?#]/.test(handle) || /^\d+$/.test(handle)) return false;
  return true;
}

function catalogPathFromHref(href) {
  return String(href || "").split("?")[0].trim();
}

function isCatalogHubPath(path) {
  const raw = catalogPathFromHref(path);
  if (!raw.startsWith("/")) return false;
  if (raw === "/playstation-plus" || raw === "/xbox-game-pass") return true;
  if (raw === "/shop/top-ups" || raw.startsWith("/shop/top-ups/")) return true;
  if (raw === "/shop/gift-cards" || raw.startsWith("/shop/gift-cards/")) return true;
  if (raw.startsWith("/gift-card/")) return true;
  return false;
}

function catalogLocHasNumericId(path) {
  const raw = catalogPathFromHref(path);
  const segments = raw.split("/").filter(Boolean);
  if (segments[0] !== "catalog" || segments.length !== 2) return false;
  let handle = segments[1];
  try {
    handle = decodeURIComponent(handle);
  } catch {
    /* keep encoded */
  }
  return /^\d+$/.test(handle);
}

function catalogProductPath(row) {
  const rec = row && typeof row === "object" ? row : {};
  const handle = String(rec.handle || rec.slug || "").trim();
  if (isSteamGiftsProduct(rec) || isGameKeyProduct(rec)) {
    if (!isPublicCatalogHandle(handle)) return "";
    const href = catalogPathFromHref(productHref(handle));
    return catalogLocHasNumericId(href) ? "" : href;
  }
  if (isGiftShopProduct(rec)) {
    if (rec.indexable === false) return "";
    const href = catalogPathFromHref(storefrontProductHref(rec));
    if (!href.startsWith("/gift-card/") && href !== "/playstation-plus" && href !== "/xbox-game-pass") return "";
    return href;
  }
  if (isTopupProduct(rec)) return "";
  const href = catalogPathFromHref(storefrontProductHref(rec) || (isPublicCatalogHandle(handle) ? productHref(handle) : ""));
  if (!href.startsWith("/") || isCatalogHubPath(href) || catalogLocHasNumericId(href)) return "";
  if (!isPublicCatalogHandle(handle) && href.startsWith("/catalog/")) return "";
  return href;
}

async function fetchIndexableCatalogPage(page) {
  try {
    return await serverFetch(
      apiPaths.catalogProducts({
        page,
        perPage: CATALOG_PER_PAGE,
        indexable: 1,
      }),
    );
  } catch (error) {
    if (error instanceof ApiError) return { items: [], meta: null };
    throw error;
  }
}

async function collectCatalog() {
  const first = await fetchIndexableCatalogPage(1);
  const rows = [...listingRows(first)];
  const total = Number(first?.meta?.total);
  const reportedPages = Number(first?.meta?.totalPages);
  const totalPages =
    Number.isFinite(reportedPages) && reportedPages > 0
      ? reportedPages
      : Math.max(1, Math.ceil((Number.isFinite(total) ? total : rows.length) / CATALOG_PER_PAGE));
  for (let page = 2; page <= totalPages; page += 1) {
    const payload = await fetchIndexableCatalogPage(page);
    const items = listingRows(payload);
    rows.push(...items);
    if (!items.length) break;
  }
  const locs = [];
  const lastmods = [];
  let excluded = 0;
  const seen = new Set();
  for (const row of rows) {
    const href = catalogProductPath(row);
    if (!href || seen.has(href)) {
      excluded += 1;
      continue;
    }
    seen.add(href);
    locs.push(absoluteUrl(href));
    lastmods.push(sitemapLastmod(row.updatedAt || row.updated_at) || null);
  }
  return { locs, lastmods, excluded, total: locs.length };
}

async function buildCatalogChunk(chunk) {
  const all = await collectCatalog();
  const start = (chunk - 1) * SITEMAP_CHUNK_SIZE;
  const locs = all.locs.slice(start, start + SITEMAP_CHUNK_SIZE);
  const lastmods = all.lastmods.slice(start, start + SITEMAP_CHUNK_SIZE);
  return {
    generatedAt: Date.now(),
    locs,
    lastmods,
    excluded: all.excluded,
    lastError: null,
    meta: { catalogTotal: all.total },
  };
}

const PUBLIC_OFFERS = ["Account", "CustomItem", "Currency", "ConsoleGame"];

async function fetchListingPage(page, offer) {
  return serverFetch(
    apiPaths.marketListings({
      page,
      perPage: LISTING_PER_PAGE,
      sort: "newest",
      offer,
    }),
  );
}

async function collectOfferListings(offer) {
  const first = await fetchListingPage(1, offer);
  const rows = [...listingRows(first)];
  const total = Number(first?.meta?.total);
  const reportedPages = Number(first?.meta?.totalPages);
  const totalPages =
    Number.isFinite(reportedPages) && reportedPages > 0
      ? reportedPages
      : Math.max(1, Math.ceil((Number.isFinite(total) ? total : rows.length) / LISTING_PER_PAGE));
  for (let page = 2; page <= totalPages; page += 1) {
    const payload = await fetchListingPage(page, offer);
    const items = listingRows(payload);
    rows.push(...items);
    if (!items.length) break;
  }
  return rows;
}

async function collectListings() {
  const rows = [];
  const errors = [];
  for (const offer of PUBLIC_OFFERS) {
    try {
      rows.push(...(await collectOfferListings(offer)));
    } catch (error) {
      errors.push(`${offer}: ${error?.message || error}`);
      if (!(error instanceof ApiError)) throw error;
    }
  }
  if (errors.length === PUBLIC_OFFERS.length) {
    throw new Error(errors.join("; "));
  }
  const locs = [];
  const lastmods = [];
  let excluded = 0;
  const seen = new Set();
  for (const row of rows) {
    const href = listingShopHref(row);
    if (!href || /\/l\/\d+(\/|$)/.test(href) || seen.has(href)) {
      excluded += 1;
      continue;
    }
    seen.add(href);
    locs.push(absoluteUrl(href));
    lastmods.push(sitemapLastmod(row.published_at || row.updated_at || row.updatedAt || row.created_at) || null);
  }
  return { locs, lastmods, excluded, total: locs.length, lastError: errors[0] || null };
}

async function buildListingsChunk(chunk) {
  const all = await collectListings();
  const start = (chunk - 1) * SITEMAP_CHUNK_SIZE;
  const locs = all.locs.slice(start, start + SITEMAP_CHUNK_SIZE);
  const lastmods = all.lastmods.slice(start, start + SITEMAP_CHUNK_SIZE);
  return {
    generatedAt: Date.now(),
    locs,
    lastmods,
    excluded: all.excluded,
    lastError: all.lastError || null,
    meta: { listingsTotal: all.total },
  };
}

async function buildChunk(id) {
  const parsed = parseSitemapFileId(id);
  if (!parsed) {
    return { generatedAt: Date.now(), locs: [], lastmods: [], excluded: 0, lastError: "unknown-id" };
  }
  if (parsed.kind === "pages") return buildPagesChunk();
  if (parsed.kind === "hubs") return buildHubsChunk();
  if (parsed.kind === "blog") return buildBlogChunk();
  if (parsed.kind === "catalog") return buildCatalogChunk(parsed.chunk);
  return buildListingsChunk(parsed.chunk);
}

async function loadChunk(id) {
  const key = chunkKey(id);
  const cached = readChunk(key);
  if (isFresh(cached)) return cached;
  if (inflight.has(key)) return inflight.get(key);
  const pending = buildChunk(id)
    .then((chunk) => {
      writeChunk(key, chunk);
      return chunk;
    })
    .catch((error) => {
      if (cached) {
        return { ...cached, lastError: String(error?.message || error) };
      }
      return { generatedAt: Date.now(), locs: [], lastmods: [], excluded: 0, lastError: String(error?.message || error) };
    })
    .finally(() => {
      inflight.delete(key);
    });
  inflight.set(key, pending);
  return pending;
}

async function listingTotalForIndex() {
  let total = 0;
  for (const offer of PUBLIC_OFFERS) {
    const first = await fetchListingPage(1, offer);
    const count = Number(first?.meta?.total);
    total += Number.isFinite(count) ? count : listingRows(first).length;
  }
  return total;
}

async function catalogTotalForIndex() {
  const first = await fetchIndexableCatalogPage(1);
  const count = Number(first?.meta?.total);
  return Number.isFinite(count) ? count : listingRows(first).length;
}

export async function listSitemapIds() {
  let listingTotal = 0;
  let catalogTotal = 0;
  try {
    listingTotal = await listingTotalForIndex();
  } catch {
    listingTotal = 0;
  }
  try {
    catalogTotal = await catalogTotalForIndex();
  } catch {
    catalogTotal = 0;
  }
  const ids = [sitemapFileId("pages"), sitemapFileId("hubs"), sitemapFileId("blog")];
  if (catalogTotal > 0) ids.push(...catalogFileIds(catalogTotal, SITEMAP_CHUNK_SIZE));
  if (listingTotal > 0) ids.push(...listingFileIds(listingTotal, SITEMAP_CHUNK_SIZE));
  return ids;
}

export async function sitemapIndexDocument() {
  const ids = await listSitemapIds();
  const xml = sitemapIndexXml(ids.map((id) => ({ loc: chunkPublicUrl(id) })));
  writeChunk(indexKey(), { generatedAt: Date.now(), locs: ids.map((id) => chunkPublicUrl(id)), lastmods: [], excluded: 0 });
  return xml;
}

export function fallbackSitemapIndexXml() {
  const cached = readChunk(indexKey());
  if (cached?.locs?.length) {
    return sitemapIndexXml(cached.locs);
  }
  return sitemapIndexXml([
    { loc: chunkPublicUrl("pages") },
    { loc: chunkPublicUrl("hubs") },
    { loc: chunkPublicUrl("blog") },
    { loc: chunkPublicUrl("catalog") },
    { loc: chunkPublicUrl("listings") },
  ]);
}

export async function sitemapXmlForId(id) {
  const chunk = await loadChunk(id);
  const urls = (chunk.locs || []).map((loc, index) => ({
    loc,
    lastmod: chunk.lastmods?.[index] || undefined,
  }));
  return urlsetXml(urls);
}

export function requestSitemapRevalidate() {
  if (revalidateTimer) clearTimeout(revalidateTimer);
  revalidateTimer = setTimeout(() => {
    markStale(indexKey());
    markStale(chunkKey("pages"));
    markStale(chunkKey("hubs"));
    markStale(chunkKey("blog"));
    markStale(chunkKey("catalog"));
    markStale(chunkKey("listings"));
    for (let i = 2; i <= 20; i += 1) {
      markStale(chunkKey(`catalog-${i}`));
      markStale(chunkKey(`listings-${i}`));
    }
  }, SITEMAP_REVALIDATE_DEBOUNCE_MS);
}

export async function sitemapStatus() {
  const ids = await listSitemapIds();
  return {
    ids,
    chunks: ids.map((id) => {
      const chunk = readChunk(chunkKey(id));
      return {
        id,
        fresh: isFresh(chunk),
        urls: chunk?.locs?.length || 0,
        generatedAt: chunk?.generatedAt || 0,
        lastError: chunk?.lastError || null,
      };
    }),
  };
}
