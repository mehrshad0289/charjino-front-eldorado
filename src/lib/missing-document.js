import { ApiError, serverFetch } from "./server-fetcher";
import { apiPaths } from "./api-paths";
import { loadCatalogProduct } from "./catalog-product";
import { decodeBlogSlug, isBlogFileParam } from "./blog";
import { loadGiftCardShop, loadTopupShop, normalizeGiftPlatform } from "./gift-card-shop";
import { catalogKeyShopFromProduct } from "./game-key-shop";
import { isStoreCategoryKey } from "./store-engine";
import { resolveShopHubSeo } from "./shop-seo";
import { normalizePath } from "./legacy-redirects.mjs";
import { findAmountByVariantSlug, normalizeVariantSlug } from "./sku-variant";

const PRODUCT = "محصول پیدا نشد";
const CATEGORY = "دسته پیدا نشد";
const PAGE = "صفحه پیدا نشد";

function partsOf(pathname) {
  return normalizePath(pathname).split("/").filter(Boolean);
}

async function statusOf(path) {
  try {
    await serverFetch(path);
    return 200;
  } catch (error) {
    if (error instanceof ApiError) return error.statusCode || 0;
    return 0;
  }
}

async function catalogVariantMissing(handle, variant) {
  const slug = normalizeVariantSlug(variant);
  if (!handle || !slug) return PAGE;
  try {
    const product = await loadCatalogProduct(handle);
    if (!product?.title) return PRODUCT;
    const shop = catalogKeyShopFromProduct(product);
    const found = findAmountByVariantSlug(shop.amounts, slug);
    return found ? null : PAGE;
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return PRODUCT;
    return null;
  }
}

async function catalogProductMissing(handle) {
  try {
    const product = await loadCatalogProduct(handle);
    return product?.title ? null : PRODUCT;
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return PRODUCT;
    return null;
  }
}

async function catalogCategoryMissing(slug) {
  try {
    const payload = await serverFetch(apiPaths.catalogCategory(slug));
    return payload?.category ? null : PAGE;
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return PAGE;
    return null;
  }
}

async function blogMissing(segments) {
  if (segments.some((part) => isBlogFileParam(part))) return null;
  if (segments.length === 1) {
    const slug = decodeBlogSlug(segments[0]);
    if (!slug) return PAGE;
    const [categoryStatus, postStatus] = await Promise.all([
      statusOf(apiPaths.blogCategory(slug, { perPage: 1 })),
      statusOf(apiPaths.blogPost(slug)),
    ]);
    if (categoryStatus === 0 || postStatus === 0) return null;
    if (categoryStatus === 404 && postStatus === 404) return PAGE;
    return null;
  }
  if (segments.length === 2) {
    const slug = decodeBlogSlug(segments[1]);
    if (!slug || isBlogFileParam(segments[0])) return null;
    const postStatus = await statusOf(apiPaths.blogPost(slug));
    if (postStatus === 0) return null;
    return postStatus === 404 ? PAGE : null;
  }
  return null;
}

async function giftCardMissing(platform) {
  const id = normalizeGiftPlatform(platform);
  if (!id) return PAGE;
  const shop = await loadGiftCardShop(id);
  const plus = id === "playstation" ? await loadGiftCardShop("playstation-plus") : null;
  if (shop?.isBrandHub && ((shop.childLinks?.length || 0) > 0 || shop.brandPage || shop.temporarilyUnavailable)) return null;
  if (shop?.temporarilyUnavailable) return null;
  if (!shop?.gameName && !plus?.gameName) return PAGE;
  if (!(shop?.amounts?.length) && !(plus?.amounts?.length)) return PAGE;
  return null;
}

function amountShopMissing(shop, variant) {
  const slug = normalizeVariantSlug(variant);
  if (!slug) return PAGE;
  if (!shop?.gameName) return PAGE;
  const found = findAmountByVariantSlug(shop.amounts, slug)
    || findAmountByVariantSlug(shop.allAmounts, slug);
  return found ? null : PAGE;
}

async function giftCardVariantMissing(platform, variant) {
  const id = normalizeGiftPlatform(platform);
  if (!id) return PAGE;
  const shop = await loadGiftCardShop(id);
  const plus = id === "playstation" ? await loadGiftCardShop("playstation-plus") : null;
  return amountShopMissing(shop?.amounts?.length ? shop : plus, variant);
}

async function topupVariantMissing(hub, variant) {
  return amountShopMissing(await loadTopupShop(hub), variant);
}

async function shopMissing(segments) {
  const key = String(segments[0] || "").toLowerCase();
  if (!isStoreCategoryKey(key)) return CATEGORY;
  if (segments.length === 1) return null;
  if (segments.length !== 2) return null;
  if (segments[1] === "l") return null;
  const seo = await resolveShopHubSeo(key, decodeBlogSlug(segments[1]));
  if (!seo || seo.missing) return CATEGORY;
  return null;
}

async function missingTitle(pathname) {
  const segments = partsOf(pathname);
  if (!segments.length) return null;
  if (segments[0] === "blog" && segments.length >= 2) return blogMissing(segments.slice(1));
  if (segments[0] === "catalog" && segments.length === 2) return catalogProductMissing(decodeBlogSlug(segments[1]));
  if (segments[0] === "catalog" && segments[1] === "category" && segments.length === 3) {
    return catalogCategoryMissing(decodeBlogSlug(segments[2]));
  }
  if (segments[0] === "catalog" && segments.length === 3) {
    return catalogVariantMissing(decodeBlogSlug(segments[1]), decodeBlogSlug(segments[2]));
  }
  if (segments[0] === "gift-card" && segments.length === 2) return giftCardMissing(decodeBlogSlug(segments[1]));
  if (segments[0] === "gift-card" && segments.length === 3) {
    return giftCardVariantMissing(decodeBlogSlug(segments[1]), decodeBlogSlug(segments[2]));
  }
  if (segments[0] === "shop" && segments[1] === "top-ups" && segments.length === 4) {
    return topupVariantMissing(decodeBlogSlug(segments[2]), decodeBlogSlug(segments[3]));
  }
  if (segments[0] === "playstation-plus" && segments.length === 2) {
    return amountShopMissing(await loadGiftCardShop("playstation-plus"), decodeBlogSlug(segments[1]));
  }
  if (segments[0] === "xbox-game-pass" && segments.length === 2) {
    return amountShopMissing(await loadGiftCardShop("xbox-game-pass"), decodeBlogSlug(segments[1]));
  }
  if (segments[0] === "shop" && segments.length >= 2 && segments.length <= 3) return shopMissing(segments.slice(1));
  return null;
}

function missingHtml(title) {
  const safe = String(title || PAGE)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="robots" content="noindex, follow"><title>${safe} | شارژینو</title></head><body><h1>${safe}</h1><p>این مسیر در شارژینو پیدا نشد.</p><p><a href="/">خانه</a></p></body></html>`;
}

export async function missingDocumentResponse(pathname, method) {
  if (method && method !== "GET" && method !== "HEAD") return null;
  let title = null;
  try {
    title = await Promise.race([
      missingTitle(pathname),
      new Promise((resolve) => {
        setTimeout(() => resolve(null), 4000);
      }),
    ]);
  } catch {
    return null;
  }
  if (!title) return null;
  return new Response(method === "HEAD" ? null : missingHtml(title), {
    status: 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Robots-Tag": "noindex, follow",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
