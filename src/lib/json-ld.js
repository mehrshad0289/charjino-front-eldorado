import { irrFromToman, tomanPrice } from "./price";
import { APP_NAME, APP_NAME_EN, SITE_LOGO, SITE_URL, absoluteUrl } from "./site";
import { SOCIAL } from "./social";
import { LEGAL_CONTACT } from "./legal-contact";
import { cleanPublicLabel } from "./public-label";
import { hrefWithSku, pathWithoutSku } from "./sku-query";
import {
  physicalMediaSrc,
  physicalPlainText,
  physicalProductKeywords,
  physicalProductMetaDescription,
  stripPhysicalSeoPlaceholder,
  variationPay,
} from "./physical-path";

const IN_STOCK = "https://schema.org/InStock";
const OUT_OF_STOCK = "https://schema.org/OutOfStock";
const NEW_CONDITION = "https://schema.org/NewCondition";
const USED_CONDITION = "https://schema.org/UsedCondition";
const GPC_VIDEO_GAME_SOFTWARE = "Software > Video Game Software";
const GPC_VIRTUAL_CURRENCY = "Software > Digital Goods & Currency > Virtual Currency";
const GPC_GIFT_CARDS =
  "Arts & Entertainment > Party & Celebration > Gift Giving > Gift Cards & Certificates";
const GPC_VIDEO_GAME_CONSOLES = "Electronics > Video Game Consoles";
const TERMS_PATH = "/terms-of-service";

const BRAND_BY_KEY = {
  steam: "Steam",
  playstation: "PlayStation",
  xbox: "Xbox",
  nintendo: "Nintendo",
  telegram: "Telegram",
  "pubg-mobile": "PUBG Mobile",
  pubg: "PUBG",
  "free-fire": "Garena Free Fire",
  "google-play": "Google Play",
  itunes: "App Store",
  epic: "Epic Games",
  ea: "EA",
  battlenet: "Battle.net",
  discord: "Discord",
  netflix: "Netflix",
  amazon: "Amazon",
  roblox: "Roblox",
  fortnite: "Fortnite",
  valorant: "Valorant",
  "razer-gold": "Razer Gold",
  "league-of-legends": "League of Legends",
  "wild-rift": "Wild Rift",
  "apex-legends": "Apex Legends",
  "cod-mobile": "Call of Duty Mobile",
  "mobile-legends": "Mobile Legends",
  "genshin-impact": "Genshin Impact",
  "playstation-plus": "PlayStation",
  "xbox-game-pass": "Xbox",
  "game-pass": "Xbox",
};

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function jsonLdImage(src) {
  const raw = asString(src);
  if (!raw) return undefined;
  return absoluteUrl(raw);
}

function isNumericCatalogPath(path) {
  return /\/catalog\/\d+(\/|$)/.test(String(path || ""));
}

function fulfillmentFamily(product) {
  const type = asString(product?.fulfillmentType).toLowerCase();
  if (type) return type;
  const slug = asString(product?.category?.slug || product?.category).toLowerCase();
  if (slug === "gift-card") return "giftcard";
  if (slug === "game-keys") return "gamekey";
  if (slug === "steam-wallet") return "steam-topup";
  if (slug === "steam-gifts") return "steam-gift";
  if (slug === "game-topup") return "topup";
  if (slug === "telegram") return "telegram-premium";
  return "";
}

function googleProductCategory(family) {
  if (family === "physical") return GPC_VIDEO_GAME_CONSOLES;
  if (family === "giftcard") return GPC_GIFT_CARDS;
  if (family === "topup" || family === "steam-topup" || String(family).startsWith("telegram")) {
    return GPC_VIRTUAL_CURRENCY;
  }
  return GPC_VIDEO_GAME_SOFTWARE;
}

function withRequiredProductSnippet(data) {
  if (!data?.offers) return null;
  return data;
}

const SKU_MAX = 70;

function jsonLdSku(...candidates) {
  for (const raw of candidates) {
    const code =
      typeof raw === "number" && Number.isFinite(raw) ? String(Math.trunc(raw)) : asString(raw);
    if (!code || code.length > SKU_MAX) continue;
    if (/[\s\u0600-\u06FF]/.test(code)) continue;
    return code;
  }
  return undefined;
}

function charjinoSku(id) {
  if (id == null || id === "") return undefined;
  const raw = String(id).trim();
  if (!raw) return undefined;
  const sku = `CHJ-${raw}`;
  return sku.length <= SKU_MAX ? sku : undefined;
}

function sellerAggregateRating(seller) {
  const rec = seller && typeof seller === "object" ? seller : {};
  const count = Number(rec.rating_count);
  const value = Number(rec.rating_avg);
  if (!count || count < 1 || !Number.isFinite(value) || value < 1 || value > 5) return undefined;
  return {
    "@type": "AggregateRating",
    ratingValue: value.toFixed(1).replace(/\.0$/, ""),
    reviewCount: String(Math.trunc(count)),
    bestRating: "5",
    worstRating: "1",
  };
}

function listingFamily(listing) {
  const offer = asString(listing?.offer_type);
  if (offer === "Currency") return "topup";
  if (offer === "CustomItem") return "gamekey";
  return "gamekey";
}

export function jsonLdBrandName(product) {
  const family = fulfillmentFamily(product);
  if (family === "steam-gift" || family === "steam-topup") return "Steam";
  if (family.startsWith("telegram")) return "Telegram";
  const publisher = asString(product?.publisher || product?.brand);
  if (publisher && !/[\u0600-\u06FF]/.test(publisher)) return publisher;
  const platform = asString(product?.platform).toLowerCase();
  if (platform && BRAND_BY_KEY[platform]) return BRAND_BY_KEY[platform];
  const handle = asString(product?.handle).toLowerCase();
  for (const [key, name] of Object.entries(BRAND_BY_KEY)) {
    if (handle.includes(key)) return name;
  }
  const titleEn = asString(product?.titleEn);
  if (titleEn) return titleEn;
  return APP_NAME_EN;
}

function brandNameFromHub({ brand, platform, product, name }) {
  const key = asString(platform).toLowerCase();
  if (key && BRAND_BY_KEY[key]) return BRAND_BY_KEY[key];
  if (product) return jsonLdBrandName(product);
  const explicit = asString(brand);
  if (explicit && !/[\u0600-\u06FF]/.test(explicit)) return explicit;
  return asString(name) || APP_NAME_EN;
}

function isCatalogOrderable(product) {
  if (!product || typeof product !== "object") return true;
  if (typeof product.isOrderable === "boolean") return product.isOrderable;
  if (product.available === false || product.temporarilyUnavailable) return false;
  return true;
}

function digitalShippingDetailsJsonLd() {
  const zero = { "@type": "QuantitativeValue", minValue: 0, maxValue: 0, unitCode: "DAY" };
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "IRR" },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: zero,
      transitTime: zero,
    },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "IR" },
  };
}

function merchantReturnPolicyJsonLd() {
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "IR",
    returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
    url: absoluteUrl(TERMS_PATH),
    merchantReturnLink: absoluteUrl(TERMS_PATH),
  };
}

function physicalShippingDetailsJsonLd(toman) {
  return {
    "@type": "OfferShippingDetails",
    shippingRate: {
      "@type": "MonetaryAmount",
      value: irrFromToman(toman) || 0,
      currency: "IRR",
    },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "IR" },
  };
}

function withMerchantOffer(offer, { condition, shippingDetails } = {}) {
  const next = {
    ...offer,
    priceCurrency: "IRR",
    shippingDetails: shippingDetails || digitalShippingDetailsJsonLd(),
    hasMerchantReturnPolicy: merchantReturnPolicyJsonLd(),
  };
  if (condition) next.itemCondition = condition;
  return next;
}

function uniqueTomanRows(rows) {
  const byPrice = new Map();
  for (const row of rows) {
    const price = tomanPrice(row?.price);
    if (price <= 0) continue;
    const orderable = row?.orderable !== false;
    const existing = byPrice.get(price);
    if (!existing) byPrice.set(price, { price, orderable });
    else if (orderable) existing.orderable = true;
  }
  return [...byPrice.values()].sort((left, right) => left.price - right.price);
}

function putSelectedFirst(rows, selectedSkuId) {
  const id = Number(selectedSkuId);
  if (!Number.isInteger(id) || id < 1) return rows;
  const selected = [];
  const rest = [];
  for (const row of rows) {
    if (Number(row.skuId) === id) selected.push(row);
    else rest.push(row);
  }
  return selected.length ? [...selected, ...rest] : rows;
}

function offerUrlForSku(basePath, skuId, href) {
  const extra = asString(href);
  const hub = pathWithoutSku(basePath);
  if (extra && extra !== hub && !/[?&]sku=/.test(extra)) return extra;
  if (skuId > 0) return hrefWithSku(basePath, skuId);
  return extra || basePath;
}

function catalogSkuOfferRows({ product, skus, amounts, path, selectedSkuId }) {
  const basePath = pathWithoutSku(path);
  const fromAmounts = [];
  for (const row of Array.isArray(amounts) ? amounts : []) {
    const price = tomanPrice(row?.priceToman ?? row?.priceValue ?? row?.price);
    if (price <= 0) continue;
    const id = Number(row?.skuId);
    fromAmounts.push({
      price,
      orderable: row?.orderable,
      url: offerUrlForSku(basePath, id, row?.href),
      sku: jsonLdSku(row?.code, charjinoSku(id)),
      skuId: id > 0 ? id : null,
    });
  }
  if (fromAmounts.length) return putSelectedFirst(fromAmounts, selectedSkuId);

  const list = Array.isArray(skus) && skus.length ? skus : Array.isArray(product?.skus) ? product.skus : [];
  const fromSkus = [];
  for (const row of list) {
    const price = tomanPrice(row?.price);
    if (price <= 0) continue;
    const id = Number(row?.id);
    fromSkus.push({
      price,
      orderable: row?.orderable,
      url: offerUrlForSku(basePath, id, row?.path || row?.href),
      sku: jsonLdSku(row?.code, charjinoSku(id)),
      skuId: id > 0 ? id : null,
    });
  }
  if (fromSkus.length) return putSelectedFirst(fromSkus, selectedSkuId);
  const fallback = tomanPrice(product?.minPrice);
  return fallback > 0 ? [{ price: fallback, url: basePath }] : [];
}

function looksLikeDenomination(text) {
  return /[\d\u06F0-\u06F9]/.test(text) && /[\u0600-\u06FF]/.test(text);
}

function jsonLdCleanName(product, selectedAmount, fallback) {
  const base = cleanPublicLabel(asString(product?.title) || asString(fallback));
  const extra = cleanPublicLabel(asString(selectedAmount?.faceLabel || selectedAmount?.label));
  if (!base) return extra || cleanPublicLabel(asString(selectedAmount?.name));
  if (!extra || base.includes(extra) || !looksLikeDenomination(extra)) return base;
  return `${base} ${extra}`;
}

function productDescriptionText(product, fallback) {
  return asString(product?.seoDescription || product?.description || product?.subtitle || product?.shortDescription || fallback)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

const MAX_INDIVIDUAL_OFFERS = 40;

function offerList(url, rows, { orderable, condition }) {
  const offers = rows
    .map((row) => {
      const rial = irrFromToman(row.price);
      if (rial <= 0) return null;
      const available = row.orderable === false ? false : orderable;
      const offer = withMerchantOffer(
        {
          "@type": "Offer",
          url: absoluteUrl(asString(row.url) || url),
          price: String(rial),
          availability: available ? IN_STOCK : OUT_OF_STOCK,
          seller: { "@type": "Organization", name: APP_NAME },
        },
        { condition },
      );
      if (row.sku) offer.sku = row.sku;
      return offer;
    })
    .filter(Boolean);
  if (!offers.length) return null;
  if (offers.length === 1) return offers[0];
  const skuLevel = rows.some((row) => row.sku || row.skuId);
  if (skuLevel || offers.length <= MAX_INDIVIDUAL_OFFERS) return offers;
  const prices = offers.map((offer) => Number(offer.price)).filter((value) => Number.isFinite(value) && value > 0);
  if (!prices.length) return null;
  return withMerchantOffer(
    {
      "@type": "AggregateOffer",
      url,
      lowPrice: String(Math.min(...prices)),
      highPrice: String(Math.max(...prices)),
      offerCount: offers.length,
      availability: offers.some((offer) => offer.availability === IN_STOCK) ? IN_STOCK : OUT_OF_STOCK,
      seller: { "@type": "Organization", name: APP_NAME },
    },
    { condition },
  );
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: APP_NAME,
    alternateName: APP_NAME_EN,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl(SITE_LOGO),
    },
    sameAs: [SOCIAL.instagram.href, SOCIAL.telegram.href],
    email: LEGAL_CONTACT.email,
    telephone: LEGAL_CONTACT.phoneIntl,
    address: {
      "@type": "PostalAddress",
      addressCountry: "IR",
      addressRegion: LEGAL_CONTACT.province,
      addressLocality: LEGAL_CONTACT.city,
      streetAddress: LEGAL_CONTACT.street,
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      telephone: LEGAL_CONTACT.phoneIntl,
      email: LEGAL_CONTACT.email,
      url: absoluteUrl("/contact-us"),
      availableLanguage: ["Persian", "fa"],
      hoursAvailable: {
        "@type": "OpeningHoursSpecification",
        opens: "09:00",
        closes: "21:00",
      },
    },
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: APP_NAME,
    inLanguage: "fa-IR",
    publisher: { "@id": `${SITE_URL}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function contactOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: APP_NAME,
    url: SITE_URL,
    email: LEGAL_CONTACT.email,
    telephone: LEGAL_CONTACT.phoneIntl,
    address: {
      "@type": "PostalAddress",
      addressCountry: "IR",
      addressRegion: LEGAL_CONTACT.province,
      addressLocality: LEGAL_CONTACT.city,
      streetAddress: LEGAL_CONTACT.street,
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: LEGAL_CONTACT.phoneIntl,
      email: LEGAL_CONTACT.email,
      contactType: "customer support",
      areaServed: "IR",
      availableLanguage: ["Persian", "fa"],
      url: absoluteUrl("/contact-us"),
      hoursAvailable: {
        "@type": "OpeningHoursSpecification",
        opens: "09:00",
        closes: "21:00",
      },
    },
  };
}

export function breadcrumbJsonLd(items) {
  const list = (Array.isArray(items) ? items : []).filter((item) => item?.name && item?.path);
  if (!list.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: list.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function collectionPageJsonLd({ name, description, path, itemList } = {}) {
  const loc = pathWithoutSku(path);
  if (!name || !loc) return null;
  const data = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description: description || undefined,
    url: absoluteUrl(loc),
    isPartOf: { "@id": `${SITE_URL}/#website` },
    inLanguage: "fa-IR",
  };
  if (itemList && Number(itemList.numberOfItems) > 0) {
    const { "@context": _context, ...entity } = itemList;
    data.mainEntity = entity;
  }
  return data;
}

export function howToJsonLd({ name, steps }) {
  const list = (Array.isArray(steps) ? steps : []).filter((step) => step?.title);
  if (!name || !list.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name,
    inLanguage: "fa-IR",
    step: list.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.title,
      text: step.text || step.title,
    })),
  };
}

export function blogPostJsonLd({
  title,
  description,
  path,
  image,
  datePublished,
  dateModified,
  authorName,
} = {}) {
  if (!title || !path) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description: description || undefined,
    url: absoluteUrl(path),
    image: image ? absoluteUrl(image) : undefined,
    datePublished: datePublished || undefined,
    dateModified: dateModified || datePublished || undefined,
    inLanguage: "fa-IR",
    author: {
      "@type": "Organization",
      name: authorName || APP_NAME,
      url: absoluteUrl("/about-us"),
    },
    publisher: { "@id": `${SITE_URL}/#organization` },
    mainEntityOfPage: absoluteUrl(path),
  };
}

export function faqPageJsonLd(items) {
  const list = (Array.isArray(items) ? items : []).filter((item) => item?.q && item?.a);
  if (!list.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: list.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: Array.isArray(item.a) ? item.a.join(" ") : item.a,
      },
    })),
  };
}

export function faqFromShopItems(items) {
  return (Array.isArray(items) ? items : [])
    .map((item) => {
      const parts = [];
      if (item?.intro) parts.push(item.intro);
      if (Array.isArray(item?.steps)) parts.push(item.steps.join(" "));
      if (Array.isArray(item?.paragraphs)) parts.push(item.paragraphs.join(" "));
      if (item?.a) parts.push(item.a);
      if (item?.after) parts.push(item.after);
      return { q: item?.q || "", a: parts.join(" ").trim() };
    })
    .filter((item) => item.q && item.a && /[\u0600-\u06FF]/.test(item.q));
}

function productJsonLdBase({ name, description, path, image, brand, family, sku, keywords }) {
  const title = asString(name);
  const loc = pathWithoutSku(path);
  if (!title || !loc || isNumericCatalogPath(loc)) return null;
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    description: asString(description) || `خرید ${title} از شارژینو.`,
    url: absoluteUrl(loc),
    inLanguage: "fa-IR",
    brand: { "@type": "Brand", name: asString(brand) || APP_NAME_EN },
    category: googleProductCategory(family),
  };
  const img = jsonLdImage(image);
  if (img) data.image = img;
  const code = jsonLdSku(sku);
  if (code) data.sku = code;
  const tags = Array.isArray(keywords) ? keywords.map((tag) => asString(tag)).filter(Boolean) : [];
  if (tags.length) data.keywords = tags.join(", ");
  return data;
}

export function catalogProductJsonLd({ product, path, skus, amounts, selectedSkuId, selectedAmount }) {
  const title = jsonLdCleanName(product, selectedAmount, asString(product?.title));
  const offerPath = asString(path);
  const data = productJsonLdBase({
    name: title,
    description: productDescriptionText(product),
    path: offerPath,
    image: product?.thumbnail || product?.image,
    brand: jsonLdBrandName(product),
    family: fulfillmentFamily(product),
    sku: jsonLdSku(
      selectedAmount?.code,
      charjinoSku(selectedSkuId),
      product?.code,
      product?.handle,
      charjinoSku(product?.id),
    ),
    keywords: product?.searchTags,
  });
  if (!data) return null;
  const offers = offerList(
    data.url,
    catalogSkuOfferRows({ product, skus, amounts, path: offerPath, selectedSkuId }),
    {
      orderable: isCatalogOrderable(product),
      condition: NEW_CONDITION,
    },
  );
  if (!offers) return null;
  data.offers = offers;
  return withRequiredProductSnippet(data);
}

const HUB_KIND_FA = {
  accounts: "اکانت",
  items: "آیتم",
  currency: "ارز",
  games: "بازی",
};

export function shopHubMarketJsonLd({ name, path, description, image, offers, kind } = {}) {
  const title = asString(name);
  if (!title || !path) return null;
  const kindKey = asString(kind).toLowerCase();
  const kindFa = HUB_KIND_FA[kindKey] || "";
  const family = kindKey === "currency" ? "topup" : "gamekey";
  const data = productJsonLdBase({
    name: kindFa ? `خرید ${kindFa} ${title}` : `خرید ${title}`,
    description,
    path,
    image,
    brand: title,
    family,
  });
  if (!data) return null;
  const used = kindKey === "accounts" || kindKey === "games";
  const rows = uniqueTomanRows(
    (Array.isArray(offers) ? offers : []).map((row) => ({
      price: row?.priceAmount ?? row?.price,
      orderable: true,
    })),
  );
  const offerJson = offerList(data.url, rows, {
    orderable: rows.length > 0,
    condition: used ? USED_CONDITION : NEW_CONDITION,
  });
  if (!offerJson) return null;
  data.offers = offerJson;
  return withRequiredProductSnippet(data);
}

export function shopHubItemListJsonLd({ name, path, offers } = {}) {
  const title = asString(name);
  const rows = (Array.isArray(offers) ? offers : [])
    .filter((row) => asString(row?.href) && asString(row?.title))
    .slice(0, 80);
  if (!title || !path || !rows.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: title,
    url: absoluteUrl(path),
    numberOfItems: rows.length,
    itemListElement: rows.map((row, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(row.href),
      name: asString(row.title),
    })),
  };
}

export function shopHubProductJsonLd({
  name,
  path,
  description,
  image,
  brand,
  platform,
  family,
  amounts,
  product,
  selectedSkuId,
  selectedAmount,
} = {}) {
  const title = jsonLdCleanName(product, selectedAmount, asString(name) || asString(product?.title));
  const fam = asString(family) || fulfillmentFamily(product);
  const offerPath = asString(path);
  const data = productJsonLdBase({
    name: title,
    description: productDescriptionText(product, description),
    path: offerPath,
    image: image || product?.thumbnail || product?.image,
    brand: brandNameFromHub({ brand, platform, product, name: title }),
    family: fam,
    sku: jsonLdSku(
      selectedAmount?.code,
      charjinoSku(selectedSkuId),
      product?.code,
      product?.handle,
      charjinoSku(product?.id),
    ),
    keywords: product?.searchTags,
  });
  if (!data) return null;
  const offers = offerList(
    data.url,
    catalogSkuOfferRows({ product, amounts, path: offerPath, selectedSkuId }),
    {
      orderable: isCatalogOrderable(product),
      condition: NEW_CONDITION,
    },
  );
  if (!offers) return null;
  data.offers = offers;
  return withRequiredProductSnippet(data);
}

export function physicalProductJsonLd({ product, variation, path, comments } = {}) {
  const title = [asString(product?.name), asString(variation?.value)].filter(Boolean).join(" - ");
  const offerPath = asString(path);
  const data = productJsonLdBase({
    name: title,
    description:
      physicalProductMetaDescription(product, variation) ||
      physicalPlainText(stripPhysicalSeoPlaceholder(product?.description || product?.guide_description)).slice(0, 300) ||
      productDescriptionText(product, product?.guide_description),
    path: offerPath,
    image: physicalMediaSrc(variation?.primary_image) || physicalMediaSrc(product?.primary_image),
    brand: asString(product?.brand?.name) || APP_NAME_EN,
    family: "physical",
    sku: jsonLdSku(variation?.sku, charjinoSku(variation?.id), charjinoSku(product?.id)),
    keywords: physicalProductKeywords(product),
  });
  if (!data) return null;
  const toman = variationPay(variation).pay;
  const rial = irrFromToman(toman);
  if (rial <= 0) return null;
  data.offers = withMerchantOffer(
    {
      "@type": "Offer",
      url: absoluteUrl(offerPath),
      price: String(rial),
      availability: Number(variation?.quantity) > 0 ? IN_STOCK : OUT_OF_STOCK,
      seller: { "@type": "Organization", name: APP_NAME },
    },
    {
      condition: NEW_CONDITION,
      shippingDetails: physicalShippingDetailsJsonLd(product?.delivery_amount),
    },
  );
  const approved = (Array.isArray(comments) ? comments : []).filter(
    (row) => row?.approved !== false && row?.approved !== 0,
  );
  const rating = Number(product?.average_rating);
  if (approved.length > 0 && Number.isFinite(rating) && rating >= 1 && rating <= 5) {
    data.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: rating.toFixed(1).replace(/\.0$/, ""),
      reviewCount: String(approved.length),
      bestRating: "5",
      worstRating: "1",
    };
  }
  return withRequiredProductSnippet(data);
}

export function shopVariantProductJsonLd({
  name,
  path,
  description,
  image,
  brand,
  platform,
  family,
  amount,
  product,
} = {}) {
  const title = asString(name);
  const offerPath = asString(path);
  const data = productJsonLdBase({
    name: title,
    description: productDescriptionText(product, description),
    path: offerPath,
    image: image || product?.thumbnail || product?.image,
    brand: brandNameFromHub({ brand, platform, product, name: title }),
    family: asString(family) || fulfillmentFamily(product),
    sku: jsonLdSku(amount?.code, charjinoSku(amount?.skuId), product?.code, product?.handle),
    keywords: product?.searchTags,
  });
  if (!data) return null;
  const toman = tomanPrice(amount?.priceToman ?? amount?.priceValue ?? amount?.price);
  const rial = irrFromToman(toman);
  if (rial <= 0) return null;
  const inStock = amount?.orderable !== false && isCatalogOrderable(product);
  data.offers = withMerchantOffer({
    "@type": "Offer",
    url: absoluteUrl(offerPath),
    price: String(rial),
    availability: inStock ? IN_STOCK : OUT_OF_STOCK,
    seller: { "@type": "Organization", name: APP_NAME },
  }, { condition: NEW_CONDITION });
  return withRequiredProductSnippet(data);
}

export function listingProductJsonLd({ listing, path, images, kind }) {
  const title = asString(listing?.title);
  if (!title || !path) return null;
  const used = listing?.offer_type === "ConsoleGame" || listing?.offer_type === "Account" || !listing?.offer_type;
  const condition = used ? USED_CONDITION : undefined;
  const url = absoluteUrl(path);
  const toman = tomanPrice(listing?.price_amount);
  const rial = irrFromToman(toman);
  const offer =
    rial > 0
      ? withMerchantOffer(
          {
            "@type": "Offer",
            url,
            price: String(rial),
            availability: IN_STOCK,
            seller: { "@type": "Organization", name: APP_NAME },
          },
          { condition },
        )
      : undefined;
  const imageList = (Array.isArray(images) ? images : [])
    .map((image) => (typeof image === "string" ? image : image?.url))
    .map((src) => jsonLdImage(src))
    .filter(Boolean);
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    description: productDescriptionText(listing) || `خرید ${kind || "آگهی"} ${title} از شارژینو.`,
    url,
    inLanguage: "fa-IR",
    brand: { "@type": "Brand", name: asString(listing?.game_name) || APP_NAME_EN },
    category: googleProductCategory(listingFamily(listing)),
  };
  const sku = jsonLdSku(charjinoSku(listing?.id), listing?.sku);
  if (sku) data.sku = sku;
  if (imageList.length) data.image = imageList.length === 1 ? imageList[0] : imageList;
  if (!offer) return null;
  data.offers = offer;
  const rating = sellerAggregateRating(listing?.seller);
  if (rating) data.aggregateRating = rating;
  return withRequiredProductSnippet(data);
}
