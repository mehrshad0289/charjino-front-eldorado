import { apiPaths } from "../api-paths";
import { blogCategoryPath, blogPostPath } from "../blog";
import { productHref } from "../format-toman";
import {
  giftBrandHubPaths,
  isGameKeyProduct,
  isGiftShopProduct,
  isSteamGiftsProduct,
  isTopupProduct,
  storefrontProductHref,
} from "../gift-card-shop";
import { catalogKeyHubKey } from "../game-key-shop";
import { listingShopHref } from "../listing";
import { canonicalShopHubPath } from "../shop-hub-canonical";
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
import { catalogFileIds, listingFileIds, parseSitemapFileId, physicalFileIds, sitemapFileId, variantFileIds } from "./ids";
import { shopSupportsVariantPages, withVariantPaths } from "../sku-variant";
import {
  chunkPublicUrl,
  isPhysicalVariationSitemapPath,
  isSitemapIndexablePath,
  sitemapIndexXml,
  sitemapLastmod,
  sitemapPathKey,
  urlsetXml,
} from "./xml";
import { physicalCategoryPath, physicalProductPath, variationPay } from "../physical-path";
import { isRetiredSitemapPath } from "../legacy-redirects.mjs";
import { boostingShelfEmpty, gamesPlatformShelfEmpty } from "../empty-shelf";

const inflight = new Map();
let revalidateTimer = null;

const STATIC_PATHS = [
  "/",
  ...STORE_CATEGORY_KEYS.map((key) => `/shop/${key}`),
  "/become-seller",
  "/about-us",
  "/privacy-policy",
  "/terms-of-service",
  "/contact-us",
  "/dmca",
  "/support",
];

function chunkKey(id) {
  return `chunk-v4-${id}`;
}

function indexKey() {
  return "index";
}

function isFresh(chunk) {
  return Boolean(chunk && chunk.generatedAt > 0 && Date.now() - chunk.generatedAt < SITEMAP_FRESH_MS);
}

function allowInSitemap(path) {
  const raw = sitemapPathKey(path);
  if (!raw) return false;
  const pathname = raw.split("?")[0];
  if (isPhysicalVariationSitemapPath(raw)) {
    return isSitemapIndexablePath(pathname) && !isRetiredSitemapPath(pathname);
  }
  if (!isSitemapIndexablePath(pathname) || isRetiredSitemapPath(pathname)) return false;
  return true;
}

function uniqueLocs(paths) {
  const seen = new Set();
  const locs = [];
  for (const path of paths) {
    const raw = sitemapPathKey(path);
    if (!allowInSitemap(raw) || seen.has(raw)) continue;
    seen.add(raw);
    locs.push(absoluteUrl(raw));
  }
  return locs;
}

function uniqueLocsFromEntries(entries) {
  const seen = new Map();
  for (const entry of entries) {
    const raw = sitemapPathKey(entry?.path);
    if (!allowInSitemap(raw)) continue;
    const loc = absoluteUrl(raw);
    const lastmod = sitemapLastmod(entry?.lastmod) || null;
    const prev = seen.get(loc);
    if (!seen.has(loc)) {
      seen.set(loc, lastmod);
      continue;
    }
    if (lastmod && (!prev || lastmod > prev)) seen.set(loc, lastmod);
  }
  const locs = [...seen.keys()];
  return { locs, lastmods: locs.map((loc) => seen.get(loc) || null) };
}

function hubPathFromListingLoc(loc) {
  try {
    const url = new URL(loc);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const parts = path.split("/").filter(Boolean);
    if (parts[0] === "shop" && parts.length >= 3) {
      return `/shop/${parts[1]}/${parts[2]}`;
    }
    const idx = path.indexOf("/l/");
    return idx > 0 ? path.slice(0, idx) : "";
  } catch {
    return "";
  }
}

function catalogSellable(row) {
  const rec = row && typeof row === "object" ? row : {};
  if (rec.temporarilyUnavailable === true || rec.available === false) return false;
  const min = Number(rec.minPrice);
  if (Number.isFinite(min) && min > 0) return true;
  const skus = Array.isArray(rec.skus) ? rec.skus : [];
  return skus.some((sku) => Number(sku?.price) > 0);
}

function hubPathFromCatalogProduct(row) {
  if (!catalogSellable(row)) return "";
  const rec = row && typeof row === "object" ? row : {};
  if (isGiftShopProduct(rec)) {
    const href = catalogPathFromHref(storefrontProductHref(rec));
    if (href.startsWith("/gift-card/") || href === "/playstation-plus" || href === "/xbox-game-pass") return href;
    return "";
  }
  if (isTopupProduct(rec)) {
    const href = catalogPathFromHref(storefrontProductHref(rec));
    if (href.startsWith("/shop/top-ups/") || href.startsWith("/shop/currency/")) return href;
    return "";
  }
  if (isSteamGiftsProduct(rec) || isGameKeyProduct(rec)) {
    const platform = catalogKeyHubKey(rec);
    return platform ? `/shop/games/${encodeURIComponent(platform)}` : "";
  }
  return "";
}

function hubNeedsSellableInventory(path) {
  const raw = String(path || "").split("?")[0];
  if (raw.startsWith("/shop/boosting/")) return false;
  if (/^\/shop\/(accounts|items|currency)\//.test(raw)) return true;
  if (raw.startsWith("/gift-card/") || raw === "/playstation-plus" || raw === "/xbox-game-pass") return true;
  if (raw.startsWith("/shop/top-ups/")) return true;
  if (raw.startsWith("/shop/games/")) return true;
  return false;
}

async function listingHubIndex() {
  const lastmod = new Map();
  const paths = new Set();
  try {
    const all = await collectListings();
    for (let i = 0; i < all.locs.length; i += 1) {
      const hub = hubPathFromListingLoc(all.locs[i]);
      if (!hub) continue;
      paths.add(hub);
      const stamp = all.lastmods[i] || null;
      if (!stamp) continue;
      const prev = lastmod.get(hub);
      if (!prev || stamp > prev) lastmod.set(hub, stamp);
    }
  } catch {
    return { lastmod, paths, ok: false };
  }
  for (const hub of [...paths]) {
    const parts = hub.split("/").filter(Boolean);
    if (parts[0] !== "shop" || parts.length < 3) continue;
    let key = parts[2];
    try {
      key = decodeURIComponent(key);
    } catch {
      /* keep encoded */
    }
    try {
      const canonical = String((await canonicalShopHubPath(parts[1], key)) || "")
        .split("?")[0]
        .replace(/\/+$/, "");
      if (!canonical || canonical === hub) continue;
      paths.delete(hub);
      paths.add(canonical);
      const stamp = lastmod.get(hub) || null;
      lastmod.delete(hub);
      if (stamp && (!lastmod.get(canonical) || stamp > lastmod.get(canonical))) {
        lastmod.set(canonical, stamp);
      }
    } catch {
      /* keep listing hub path */
    }
  }
  return { lastmod, paths, ok: true };
}

async function buildPagesChunk() {
  let paths = STATIC_PATHS;
  if (await boostingShelfEmpty()) paths = paths.filter((path) => path !== "/shop/boosting");
  const locs = uniqueLocs(paths);
  return { generatedAt: Date.now(), locs, lastmods: locs.map(() => null), excluded: 0, lastError: null };
}

function inventorySourceReady(path, listingOk, catalogOk) {
  const raw = String(path || "").split("?")[0];
  if (/^\/shop\/(accounts|items)\//.test(raw)) return listingOk;
  if (raw.startsWith("/gift-card/") || raw === "/playstation-plus" || raw === "/xbox-game-pass") return catalogOk;
  if (raw.startsWith("/shop/top-ups/")) return catalogOk;
  if (raw.startsWith("/shop/games/") || raw.startsWith("/shop/currency/")) return listingOk || catalogOk;
  return listingOk || catalogOk;
}

async function buildHubsChunk() {
  const listing = await listingHubIndex();
  const live = new Set(listing.paths);
  const listingOk = listing.ok === true;
  let catalogOk = false;
  try {
    const collected = await collectIndexableCatalogRows();
    catalogOk = collected.ok !== false;
    for (const row of collected.rows) {
      const hub = hubPathFromCatalogProduct(row);
      if (hub) live.add(hub);
    }
    for (const path of giftBrandHubPaths(collected.rows)) live.add(path);
  } catch {
    catalogOk = false;
  }
  const entries = [];
  let excluded = 0;
  const pushHub = (href, lastmod) => {
    const path = String(href || "").split("?")[0];
    if (!path.startsWith("/")) return;
    if (hubNeedsSellableInventory(path) && inventorySourceReady(path, listingOk, catalogOk) && !live.has(path)) {
      excluded += 1;
      return;
    }
    entries.push({ path, lastmod: lastmod || listing.lastmod.get(path) || null });
  };
  for (const key of Object.keys(NAV_VERTICALS)) {
    try {
      const mega = await buildNavMegaCached(key);
      for (const row of [...(mega.popular || []), ...(mega.all || [])]) {
        pushHub(row?.href, row?.lastmod || row?.updatedAt || row?.updated_at);
      }
    } catch {
      /* keep other verticals */
    }
  }
  for (const key of STORE_CATEGORY_KEYS) {
    try {
      const row = await loadStoreCategory(key);
      for (const card of hubCardsFromCategory(row)) {
        pushHub(card?.href, card?.lastmod || card?.updatedAt || card?.updated_at);
      }
    } catch {
      /* keep other categories */
    }
  }
  for (const path of live) {
    entries.push({ path, lastmod: listing.lastmod.get(path) || null });
  }
  if (await gamesPlatformShelfEmpty("xbox")) {
    for (let i = entries.length - 1; i >= 0; i -= 1) {
      if (String(entries[i]?.path || "").split("?")[0] === "/shop/games/xbox") entries.splice(i, 1);
    }
  }
  const { locs, lastmods } = uniqueLocsFromEntries(entries);
  return { generatedAt: Date.now(), locs, lastmods, excluded, lastError: null };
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

async function publishedAtBySlug() {
  const map = new Map();
  try {
    const payload = await serverFetch(apiPaths.blogPosts({ perPage: 100 }));
    for (const item of blogRows(payload?.items ?? payload)) {
      const slug = String(item?.slug || "").trim();
      const stamp = sitemapLastmod(item?.publishedAt || item?.published_at);
      if (slug && stamp) map.set(slug, stamp);
    }
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
  }
  return map;
}

async function buildBlogChunk() {
  const entries = [];
  let blogIndexLastmod = null;
  let excluded = 0;
  let lastError = null;
  const publishedAt = await publishedAtBySlug();
  try {
    const data = await serverFetch(apiPaths.blogSitemap);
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
    const postsPerCategory = new Map();
    for (const post of posts) {
      const slug = String(post?.slug || "").trim();
      if (!isPublicSlug(slug)) continue;
      const categorySlug = categorySlugFromPost(post) || lookedUp.get(slug) || "";
      if (!isPublicSlug(categorySlug)) continue;
      postsPerCategory.set(categorySlug, (postsPerCategory.get(categorySlug) || 0) + 1);
    }
    for (const category of blogRows(data?.categories)) {
      const slug = String(category?.slug || "").trim();
      if (!isPublicSlug(slug)) {
        excluded += 1;
        continue;
      }
      const postCount = postsPerCategory.get(slug) || 0;
      if (postCount < 2) {
        excluded += 1;
        continue;
      }
      entries.push({
        path: blogCategoryPath(slug),
        lastmod: sitemapLastmod(category?.lastmod || category?.updatedAt || category?.updated_at) || null,
      });
    }
    for (const post of posts) {
      const slug = String(post?.slug || "").trim();
      if (!isPublicSlug(slug)) continue;
      const categorySlug = categorySlugFromPost(post) || lookedUp.get(slug) || "";
      const path = isPublicSlug(categorySlug) ? blogPostPath(categorySlug, slug) : "";
      if (!path || !allowInSitemap(path)) {
        excluded += 1;
        continue;
      }
      const stamp =
        publishedAt.get(slug) || sitemapLastmod(post?.lastmod || post?.updatedAt || post?.updated_at) || null;
      entries.push({
        path,
        lastmod: stamp,
      });
      if (stamp && (!blogIndexLastmod || stamp > blogIndexLastmod)) blogIndexLastmod = stamp;
    }
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    lastError = String(error?.message || error);
  }
  entries.unshift({ path: "/blog", lastmod: blogIndexLastmod });
  const seen = new Set();
  const locs = [];
  const lastmods = [];
  for (const entry of entries) {
    const raw = String(entry.path || "").split("?")[0].trim();
    if (!allowInSitemap(raw) || seen.has(raw)) continue;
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
  if (!catalogSellable(row)) return "";
  const rec = row && typeof row === "object" ? row : {};
  const handle = String(rec.handle || rec.slug || "").trim();
  if (isSteamGiftsProduct(rec) || isGameKeyProduct(rec)) {
    if (!isPublicCatalogHandle(handle)) return "";
    const href = catalogPathFromHref(productHref(handle));
    return catalogLocHasNumericId(href) ? "" : href;
  }
  if (isGiftShopProduct(rec)) {
    // Gift-card URLs live in the hubs sitemap only.
    return "";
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
    if (error instanceof ApiError) return { items: [], meta: null, failed: true };
    throw error;
  }
}

let catalogRowsMemo = null;

async function collectIndexableCatalogRows() {
  if (catalogRowsMemo && catalogRowsMemo.ok && Date.now() - catalogRowsMemo.generatedAt < SITEMAP_FRESH_MS) {
    return catalogRowsMemo;
  }
  const first = await fetchIndexableCatalogPage(1);
  if (first?.failed) return { rows: [], ok: false, generatedAt: 0 };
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
    if (payload?.failed || !items.length) break;
  }
  catalogRowsMemo = { rows, generatedAt: Date.now(), ok: true };
  return catalogRowsMemo;
}

async function collectCatalog() {
  const { rows } = await collectIndexableCatalogRows();
  const locs = [];
  const lastmods = [];
  let excluded = 0;
  const seen = new Set();
  for (const row of rows) {
    const href = catalogProductPath(row);
    if (!href || !allowInSitemap(href) || seen.has(href)) {
      excluded += 1;
      continue;
    }
    seen.add(href);
    locs.push(absoluteUrl(href));
    lastmods.push(
      sitemapLastmod(row.updatedAt || row.updated_at || row.createdAt || row.created_at) || null,
    );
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
      ...(offer ? { offer } : {}),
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
  try {
    rows.push(...(await collectOfferListings("")));
  } catch (error) {
    errors.push(`all: ${error?.message || error}`);
    if (!(error instanceof ApiError)) throw error;
    for (const offer of PUBLIC_OFFERS) {
      try {
        rows.push(...(await collectOfferListings(offer)));
      } catch (inner) {
        errors.push(`${offer}: ${inner?.message || inner}`);
        if (!(inner instanceof ApiError)) throw inner;
      }
    }
  }
  if (!rows.length && errors.length) {
    throw new Error(errors.join("; "));
  }
  const locs = [];
  const lastmods = [];
  let excluded = 0;
  const seen = new Set();
  for (const row of rows) {
    const href = listingShopHref(row);
    const status = String(row?.status || "active");
    if (!href || status !== "active" || !allowInSitemap(href) || seen.has(href)) {
      excluded += 1;
      continue;
    }
    seen.add(href);
    locs.push(absoluteUrl(href));
    lastmods.push(sitemapLastmod(row.published_at || row.updated_at || row.updatedAt || row.created_at) || null);
  }
  return { locs, lastmods, excluded, total: locs.length, lastError: errors[0] || null };
}

async function fetchIndexableCatalogPageWithSkus(page) {
  try {
    return await serverFetch(
      apiPaths.catalogProducts({
        page,
        perPage: CATALOG_PER_PAGE,
        indexable: 1,
        withSkus: 1,
      }),
    );
  } catch (error) {
    if (error instanceof ApiError) return { items: [], meta: null, failed: true };
    throw error;
  }
}

let variantRowsMemo = null;

async function collectVariants() {
  if (variantRowsMemo && variantRowsMemo.ok && Date.now() - variantRowsMemo.generatedAt < SITEMAP_FRESH_MS) {
    return variantRowsMemo;
  }
  const first = await fetchIndexableCatalogPageWithSkus(1);
  if (first?.failed) return { locs: [], lastmods: [], excluded: 0, total: 0, ok: false };
  const rows = [...listingRows(first)];
  const total = Number(first?.meta?.total);
  const reportedPages = Number(first?.meta?.totalPages);
  const totalPages =
    Number.isFinite(reportedPages) && reportedPages > 0
      ? reportedPages
      : Math.max(1, Math.ceil((Number.isFinite(total) ? total : rows.length) / CATALOG_PER_PAGE));
  for (let page = 2; page <= totalPages; page += 1) {
    const payload = await fetchIndexableCatalogPageWithSkus(page);
    const items = listingRows(payload);
    rows.push(...items);
    if (payload?.failed || !items.length) break;
  }
  const seen = new Set();
  const locs = [];
  const lastmods = [];
  let excluded = 0;
  for (const row of rows) {
    const rec = row && typeof row === "object" ? row : {};
    if (!catalogSellable(rec)) {
      excluded += 1;
      continue;
    }
    const href = catalogPathFromHref(storefrontProductHref(rec));
    if (!shopSupportsVariantPages(href)) {
      excluded += 1;
      continue;
    }
    const skus = Array.isArray(rec.skus) ? rec.skus : [];
    const packages = skus
      .filter((sku) => Number(sku?.price) > 0)
      .map((sku) => ({
        skuId: sku.id,
        name: sku.name,
        nameEn: sku.nameEn || sku.name_en,
        code: sku.code,
        face: sku.face,
        label: sku.face?.label || sku.name,
        path: sku.path,
        variantSlug: sku.variantSlug,
      }));
    const assigned = withVariantPaths(packages, href);
    const stamp = sitemapLastmod(rec.updatedAt || rec.updated_at || rec.createdAt || rec.created_at) || null;
    for (const amount of assigned) {
      const path = String(amount.href || "").split("?")[0];
      if (!path || !allowInSitemap(path) || seen.has(path)) {
        excluded += 1;
        continue;
      }
      seen.add(path);
      locs.push(absoluteUrl(path));
      lastmods.push(stamp);
    }
  }
  variantRowsMemo = { locs, lastmods, excluded, total: locs.length, generatedAt: Date.now(), ok: true };
  return variantRowsMemo;
}

async function buildVariantsChunk(chunk) {
  const all = await collectVariants();
  const start = (chunk - 1) * SITEMAP_CHUNK_SIZE;
  return {
    generatedAt: Date.now(),
    locs: all.locs.slice(start, start + SITEMAP_CHUNK_SIZE),
    lastmods: all.lastmods.slice(start, start + SITEMAP_CHUNK_SIZE),
    excluded: all.excluded,
    lastError: null,
    meta: { variantsTotal: all.total },
  };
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

let physicalMemo = null;

async function collectPhysical() {
  if (physicalMemo && physicalMemo.ok && Date.now() - physicalMemo.generatedAt < SITEMAP_FRESH_MS) {
    return physicalMemo;
  }
  const entries = [];
  let excluded = 0;
  try {
    const payload = await serverFetch(apiPaths.physicalCategories);
    const roots = Array.isArray(payload?.categories) ? payload.categories : [];
    entries.push({ path: "/physical" });
    const seen = new Set();
    const addCategory = async (slug) => {
      const key = String(slug || "").trim();
      if (!key || seen.has(key)) return;
      seen.add(key);
      entries.push({ path: physicalCategoryPath(key) });
      let page;
      try {
        page = await serverFetch(apiPaths.physicalCategory(key, "per_page=1"));
      } catch (error) {
        if (error instanceof ApiError && (error.statusCode === 404 || error.statusCode === 400)) return;
        throw error;
      }
      const children = Array.isArray(page?.category?.children) ? page.category.children : [];
      for (const child of children) {
        await addCategory(child?.slug);
        for (const grandchild of Array.isArray(child?.children) ? child.children : []) {
          await addCategory(grandchild?.slug);
        }
      }
    };
    for (const root of roots) await addCategory(root?.slug);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) {
      physicalMemo = { locs: [], lastmods: [], excluded: 0, total: 0, generatedAt: Date.now(), ok: true };
      return physicalMemo;
    }
    throw error;
  }

  const products = [];
  let page = 1;
  let last = 1;
  do {
    let data;
    try {
      data = await serverFetch(apiPaths.physicalProducts(`per_page=100&page=${page}`));
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) break;
      throw error;
    }
    if (Array.isArray(data?.products)) products.push(...data.products);
    last = Number(data?.meta?.last_page) || 1;
    page += 1;
  } while (page <= last && page <= 50);

  for (const product of products) {
    const slug = String(product?.slug || "").trim();
    const stamp = product?.updated_at || product?.created_at;
    const variations = Array.isArray(product?.variations) ? product.variations : [];
    if (!slug) {
      excluded += 1;
      continue;
    }
    let added = 0;
    for (const variation of variations) {
      if (!variation?.id || variationPay(variation).pay <= 0) {
        excluded += 1;
        continue;
      }
      entries.push({ path: physicalProductPath(slug, variation.id), lastmod: stamp });
      added += 1;
    }
    if (!added) excluded += 1;
  }

  const { locs, lastmods } = uniqueLocsFromEntries(entries);
  physicalMemo = {
    locs,
    lastmods,
    excluded,
    total: locs.length,
    generatedAt: Date.now(),
    ok: true,
  };
  return physicalMemo;
}

async function buildPhysicalChunk(chunk) {
  const all = await collectPhysical();
  const start = (chunk - 1) * SITEMAP_CHUNK_SIZE;
  return {
    generatedAt: Date.now(),
    locs: all.locs.slice(start, start + SITEMAP_CHUNK_SIZE),
    lastmods: all.lastmods.slice(start, start + SITEMAP_CHUNK_SIZE),
    excluded: all.excluded,
    lastError: null,
    meta: { physicalTotal: all.total },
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
  if (parsed.kind === "variants") return buildVariantsChunk(parsed.chunk);
  if (parsed.kind === "physical") return buildPhysicalChunk(parsed.chunk);
  if (parsed.kind === "listings") return buildListingsChunk(parsed.chunk);
  return { generatedAt: Date.now(), locs: [], lastmods: [], excluded: 0, lastError: "unknown-id" };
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
  let variantTotal = 0;
  try {
    variantTotal = (await collectVariants()).total || 0;
  } catch {
    variantTotal = 0;
  }
  const ids = [sitemapFileId("pages"), sitemapFileId("hubs"), sitemapFileId("blog")];
  if (catalogTotal > 0) ids.push(...catalogFileIds(catalogTotal, SITEMAP_CHUNK_SIZE));
  if (listingTotal > 0) ids.push(...listingFileIds(listingTotal, SITEMAP_CHUNK_SIZE));
  if (variantTotal > 0) ids.push(...variantFileIds(variantTotal, SITEMAP_CHUNK_SIZE));
  let physicalTotal = 0;
  try {
    physicalTotal = (await collectPhysical()).total || 0;
  } catch {
    physicalTotal = 0;
  }
  if (physicalTotal > 0) ids.push(...physicalFileIds(physicalTotal, SITEMAP_CHUNK_SIZE));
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
    { loc: chunkPublicUrl("variants") },
    { loc: chunkPublicUrl("physical") },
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
    markStale(chunkKey("variants"));
    markStale(chunkKey("physical"));
    for (let i = 2; i <= 20; i += 1) {
      markStale(chunkKey(`catalog-${i}`));
      markStale(chunkKey(`listings-${i}`));
      markStale(chunkKey(`variants-${i}`));
      markStale(chunkKey(`physical-${i}`));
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
