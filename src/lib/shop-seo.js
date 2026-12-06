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
import { consolePlatform, consoleShopKey } from "./console-games";
import { preferFaTitle } from "./catalog-region";
import { cleanPublicLabel } from "./public-label";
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

function hasPersian(text) {
  return /[\u0600-\u06FF]/.test(text);
}

function clipMeta(text, max = 160) {
  const cleaned = cleanPublicLabel(
    asString(text)
      .replace(/مشخصات و قیمت همان صفحه است[.،.]?/gu, " ")
      .replace(/^کلید بازی بعد از پرداخت(?:[.،])?$/u, "")
      .replace(/\s+/g, " "),
  );
  if (cleaned.length < 24 || !hasPersian(cleaned)) return "";
  return cleaned.slice(0, max);
}

function withBrand(title) {
  const cleaned = cleanPublicLabel(title);
  if (!cleaned) return "";
  if (/[|—–]\s*شارژینو\s*$/u.test(cleaned) || cleaned === "شارژینو") return cleaned;
  return `${cleaned} | شارژینو`;
}

const LANDING_SEO = {
  "currency/rob-run-currency": {
    title: "خرید ارز ROB RUN | کش ROB RUN با تومان | شارژینو",
    h1: "خرید ارز ROB RUN",
    description:
      "خرید ارز و کش ROB RUN از آگهی‌های شارژینو با پرداخت تومانی. قیمت همان آگهی است؛ پول تا تأیید تحویل نزد شارژینو می‌ماند.",
  },
  "items/rob-run-items": {
    title: "خرید آیتم ROB RUN با تومان | شارژینو",
    h1: "خرید آیتم ROB RUN",
    description:
      "خرید آیتم ROB RUN از آگهی‌های شارژینو با پرداخت تومانی. مشخصات و قیمت همان صفحه است؛ پول تا تأیید تحویل نزد شارژینو می‌ماند.",
  },
  "top-ups/love-and-deepspace": {
    title: "خرید شارژ لاو اند دیپسپس | الماس Love and Deepspace با تومان | شارژینو",
    h1: "خرید شارژ لاو اند دیپسپس",
    description:
      "خرید الماس و کریستال لاو اند دیپسپس (Love and Deepspace) از شارژینو با پرداخت تومانی. بسته را از همین صفحه انتخاب کنید؛ بعد از پرداخت شارژ به حساب بازی می‌رود.",
  },
};

function landingSeoOverride(categoryKey, hub) {
  const cat = asString(categoryKey).toLowerCase();
  const id = asString(hub).toLowerCase();
  return LANDING_SEO[`${cat}/${id}`] || null;
}

export { cleanPublicLabel };

export function headingFromSeoTitle(title) {
  return cleanPublicLabel(
    asString(title)
      .replace(/\s*[|\-–]\s*قیمت مناسب\s*[|\-–]\s*شارژینو\s*$/u, "")
      .replace(/\s*[|\-–]\s*شارژینو\s*$/u, "")
      .replace(/\s*[|\-–]\s*با تومان\s*$/u, "")
      .replace(/\s*[|\-–]\s*قیمت مناسب\s*$/u, "")
      .trim(),
  );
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

function fallbackCategoryTitle(categoryKey, label) {
  const key = asString(categoryKey).toLowerCase();
  const name = cleanPublicLabel(label) || shopKindLabel(key);
  if (key === "currency") return "خرید ارز بازی با تومان | شارژینو";
  if (key === "items") return "خرید آیتم بازی با تومان | شارژینو";
  if (key === "top-ups") return "خرید شارژ بازی با تومان | شارژینو";
  if (key === "gift-cards") return "خرید گیفت کارت با تومان | شارژینو";
  if (key === "accounts") return "خرید اکانت بازی با تومان | شارژینو";
  if (key === "games") return "خرید بازی کنسول با تومان | شارژینو";
  return name ? `خرید ${name} با تومان | شارژینو` : "خرید از شارژینو";
}

function fallbackCategoryDescription(categoryKey, label) {
  const name = cleanPublicLabel(label) || shopKindLabel(categoryKey) || "فروشگاه";
  if (asString(categoryKey).toLowerCase() === "currency") {
    return "خرید ارز بازی از آگهی‌های شارژینو با پرداخت تومانی. قیمت همان آگهی است؛ پول تا تأیید تحویل نزد ما می‌ماند.";
  }
  if (asString(categoryKey).toLowerCase() === "items") {
    return "خرید آیتم بازی از آگهی‌های شارژینو با پرداخت تومانی. مشخصات و قیمت همان صفحه است؛ پول تا تأیید تحویل نزد ما می‌ماند.";
  }
  if (asString(categoryKey).toLowerCase() === "top-ups") {
    return "خرید شارژ بازی از کاتالوگ شارژینو با پرداخت تومانی. بسته را انتخاب کنید؛ بعد از پرداخت شارژ به حساب بازی می‌رود.";
  }
  return `خرید ${name} از شارژینو با پرداخت تومانی. قیمت همان صفحه است؛ پول تا تأیید تحویل نزد ما می‌ماند.`;
}

function fallbackHubTitle(categoryKey, name, { nameFa, nameEn } = {}) {
  const key = asString(categoryKey).toLowerCase();
  const label = cleanPublicLabel(nameFa || name);
  const en = cleanPublicLabel(nameEn);
  if (key === "top-ups") {
    if (en && label && en !== label) return `خرید شارژ ${label} | ${en} با تومان`;
    return `خرید شارژ ${label || en} با تومان`;
  }
  if (key === "currency") return `خرید ارز ${label} با تومان`;
  if (key === "items") return `خرید آیتم ${label} با تومان`;
  if (key === "accounts") return `خرید اکانت ${label} با تومان`;
  if (key === "gift-cards") return `خرید گیفت کارت ${label} با تومان`;
  if (key === "games") return `خرید بازی ${label} با تومان`;
  const kind = shopKindLabel(key);
  return kind ? `خرید ${kind} ${label} با تومان` : `خرید ${label} با تومان`;
}

function fallbackHubHeading(categoryKey, name, { nameFa, nameEn } = {}) {
  const key = asString(categoryKey).toLowerCase();
  const label = cleanPublicLabel(nameFa || name || nameEn);
  if (key === "top-ups") return `خرید شارژ ${label}`;
  if (key === "currency") return `خرید ارز ${label}`;
  if (key === "items") return `خرید آیتم ${label}`;
  if (key === "accounts") return `خرید اکانت ${label}`;
  if (key === "gift-cards") return `خرید گیفت کارت ${label}`;
  if (key === "games") return `خرید بازی ${label}`;
  const kind = shopKindLabel(key);
  return kind ? `خرید ${kind} ${label}` : `خرید ${label}`;
}

function fallbackHubDescription(categoryKey, name, { nameFa, nameEn } = {}) {
  const key = asString(categoryKey).toLowerCase();
  const label = cleanPublicLabel(nameFa || name);
  const en = cleanPublicLabel(nameEn);
  const extra = en && label && en !== label ? ` (${en})` : "";
  if (key === "top-ups") {
    return `خرید شارژ ${label}${extra} از شارژینو با پرداخت تومانی. بسته را از همین صفحه انتخاب کنید؛ بعد از پرداخت شارژ به حساب بازی می‌رود.`;
  }
  if (key === "currency") {
    return `خرید ارز ${label}${extra} از آگهی‌های شارژینو با پرداخت تومانی. قیمت همان آگهی است؛ پول تا تأیید تحویل نزد ما می‌ماند.`;
  }
  if (key === "items") {
    return `خرید آیتم ${label}${extra} از آگهی‌های شارژینو با پرداخت تومانی. مشخصات و قیمت همان صفحه است؛ پول تا تأیید تحویل نزد ما می‌ماند.`;
  }
  if (key === "gift-cards") {
    return `خرید گیفت کارت ${label}${extra} از شارژینو با پرداخت تومانی. ریجن و مبلغ را از کاتالوگ همین صفحه انتخاب کنید.`;
  }
  const kind = shopKindLabel(key);
  if (!kind) return `خرید ${label} از شارژینو با پرداخت تومانی.`;
  return `خرید ${kind} ${label}${extra} از شارژینو با پرداخت تومانی. قیمت همان صفحه است؛ پول تا تأیید تحویل نزد ما می‌ماند.`;
}

export function pickDocumentSeo({
  seoTitle,
  seoDescription,
  description,
  fallbackTitle,
  fallbackDescription,
  h1,
  path,
  image,
  noIndex = false,
} = {}) {
  const title = withBrand(asString(seoTitle) || asString(fallbackTitle));
  const metaDescription =
    clipMeta(seoDescription) || clipMeta(description) || asString(fallbackDescription);
  return {
    title,
    description: metaDescription,
    h1:
      headingFromSeoTitle(seoTitle) ||
      asString(h1) ||
      headingFromSeoTitle(fallbackTitle) ||
      title,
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
    path: rec.path,
    image: rec.image,
    noIndex: rec.noIndex === true,
    follow: rec.follow,
    product: rec.productPage === true ? true : rec.product,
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
  const kind = shopKindLabel(key);
  return pickDocumentSeo({
    seoTitle: group?.seoTitle,
    seoDescription: group?.seoDescription,
    description: group?.description,
    fallbackTitle: fallbackCategoryTitle(key, label),
    fallbackDescription: fallbackCategoryDescription(key, label),
    h1: kind ? `خرید ${kind}` : label,
    path,
  });
}

export const resolveShopHubSeo = cache(async function resolveShopHubSeo(categoryKey, hub) {
  const key = asString(categoryKey).toLowerCase();
  const raw = decodeURIComponent(asString(hub));
  if (!isStoreCategoryKey(key) || !raw) return null;
  const kind = shopKindLabel(key);
  const currentPath = shopHubPath(key, raw) || `/shop/${key}/${encodeURIComponent(raw)}`;

  if (key === "top-ups") {
    const hubKey = canonicalTopupHrefKey(raw) || normalizeGiftPlatform(raw) || raw;
    const shop = await loadTopupShop(hubKey);
    if (!asString(shop?.gameName) || !Array.isArray(shop?.amounts) || shop.amounts.length === 0) {
      const currencyGame = await resolveMarketGame("currency", hubKey);
      if (currencyGame) {
        const dest = (await canonicalShopHubPath("currency", hubKey)) || `/shop/currency/${encodeURIComponent(hubKey)}`;
        return { redirectTo: dest };
      }
      return { missing: true };
    }
    const group = await loadCatalogGroupSeo(hubKey);
    const nameEn = cleanPublicLabel(asString(shop?.heroProduct?.titleEn) || asString(shop?.gameName));
    const nameFa = cleanPublicLabel(preferFaTitle(shop?.heroProduct) || asString(shop?.bannerName));
    const name = nameFa || nameEn;
    const override = landingSeoOverride(key, hubKey);
    const slugRedirect = hubKey !== raw ? `/shop/top-ups/${encodeURIComponent(hubKey)}` : "";
    return {
      ...pickDocumentSeo({
        seoTitle: shop?.seoTitle || group?.seoTitle,
        seoDescription: shop?.seoDescription || group?.seoDescription,
        description: shop?.heroProduct?.description || shop?.shop?.description || group?.description,
        fallbackTitle: override?.title || fallbackHubTitle(key, name, { nameFa, nameEn }),
        fallbackDescription: override?.description || fallbackHubDescription(key, name, { nameFa, nameEn }),
        h1: override?.h1 || fallbackHubHeading(key, name, { nameFa, nameEn }),
        path: `/shop/top-ups/${encodeURIComponent(hubKey)}`,
        image: shop?.bannerIcon,
        noIndex: shop?.indexable === false,
      }),
      name,
      kind,
      productPage: true,
      redirectTo: slugRedirect,
    };
  }

  if (key === "gift-cards") {
    const id = normalizeGiftPlatform(raw) || raw;
    const shop = await loadGiftCardShop(id);
    const plus = id === "playstation" ? await loadGiftCardShop("playstation-plus") : null;
    if (!asString(shop?.gameName) && !asString(plus?.gameName)) return { missing: true };
    if (!(Array.isArray(shop?.amounts) && shop.amounts.length) && !(Array.isArray(plus?.amounts) && plus.amounts.length)) {
      return { missing: true };
    }
    const family = asString(shop?.familyId) || id;
    const group = (await loadCatalogGroupSeo(id)) || (await loadCatalogGroupSeo(family));
    const href = asString(shop?.redirectTo) || asString(shop?.canonicalHref) || giftShopHref(id);
    const name = cleanPublicLabel(
      asString(shop?.bannerName) || asString(shop?.gameName) || asString(plus?.bannerName) || asString(plus?.gameName),
    );
    return {
      ...pickDocumentSeo({
        seoTitle: shop?.seoTitle || group?.seoTitle,
        seoDescription: shop?.seoDescription || group?.seoDescription,
        description: shop?.description || group?.description,
        fallbackTitle: fallbackHubTitle(key, name),
        fallbackDescription: fallbackHubDescription(key, name),
        h1: fallbackHubHeading(key, name),
        path: href || currentPath,
        image: shop?.bannerIcon,
        noIndex: shop?.indexable === false,
      }),
      name,
      kind,
      productPage: true,
      redirectTo: href && href !== currentPath ? href : "",
    };
  }

  if (MARKET_SHOP_CATEGORIES.includes(key)) {
    const game = await resolveMarketGame(key, raw);
    if (!game) return { missing: true };
    const name = cleanPublicLabel(asString(game?.game_name_fa) || asString(game?.game_name));
    const canonical = (await canonicalShopHubPath(key, raw)) || currentPath;
    const override = landingSeoOverride(key, raw);
    return {
      ...pickDocumentSeo({
        fallbackTitle: override?.title || fallbackHubTitle(key, name),
        fallbackDescription: override?.description || fallbackHubDescription(key, name),
        h1: override?.h1 || fallbackHubHeading(key, name),
        path: canonical,
      }),
      name,
      kind,
      redirectTo: canonical && canonical !== currentPath ? canonical : "",
    };
  }

  if (key === "games") {
    const platformKey = consoleShopKey(raw) || asString(raw).toLowerCase();
    const row = consolePlatform(platformKey);
    if (!row) return { missing: true };
    const group = await loadCatalogGroupSeo("game-keys");
    const name = cleanPublicLabel(asString(row?.title) || platformKey);
    return {
      ...pickDocumentSeo({
        seoDescription: group?.seoDescription,
        description: group?.description || asString(row?.text),
        fallbackTitle: fallbackHubTitle(key, name),
        fallbackDescription: asString(row?.text) || fallbackHubDescription(key, name),
        h1: fallbackHubHeading(key, name),
        path: `/shop/games/${encodeURIComponent(platformKey)}`,
      }),
      name,
      kind: "بازی",
      redirectTo: platformKey !== raw ? `/shop/games/${encodeURIComponent(platformKey)}` : "",
    };
  }

  return { missing: true };
});
