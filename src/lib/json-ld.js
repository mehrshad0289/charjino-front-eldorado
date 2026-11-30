import { irrFromToman, tomanPrice } from "./price";
import { APP_NAME, APP_NAME_EN, SITE_LOGO, SITE_URL, absoluteUrl } from "./site";
import { SOCIAL } from "./social";

const IN_STOCK = "https://schema.org/InStock";
const OUT_OF_STOCK = "https://schema.org/OutOfStock";
const NEW_CONDITION = "https://schema.org/NewCondition";
const USED_CONDITION = "https://schema.org/UsedCondition";
const GPC_SET = "https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt";
const GPC_VIDEO_GAME_SOFTWARE = "1279";
const GPC_VIRTUAL_CURRENCY = "5935";
const GPC_GIFT_CARDS = "53";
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
  const code =
    family === "giftcard"
      ? GPC_GIFT_CARDS
      : family === "topup" || family === "steam-topup" || String(family).startsWith("telegram")
        ? GPC_VIRTUAL_CURRENCY
        : GPC_VIDEO_GAME_SOFTWARE;
  return { "@type": "CategoryCode", inCodeSet: GPC_SET, codeValue: code };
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

function withMerchantOffer(offer, { condition } = {}) {
  const next = {
    ...offer,
    priceCurrency: "IRR",
    shippingDetails: digitalShippingDetailsJsonLd(),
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

function catalogSkuPrices(product, skus) {
  if (fulfillmentFamily(product) === "steam-topup") {
    const shown = tomanPrice(product?.minPrice);
    return shown > 0 ? [{ price: shown }] : [];
  }
  const list = Array.isArray(skus) && skus.length ? skus : Array.isArray(product?.skus) ? product.skus : [];
  const fromSkus = uniqueTomanRows(list.map((row) => ({ price: row?.price })));
  if (fromSkus.length) return fromSkus;
  const fallback = tomanPrice(product?.minPrice);
  return fallback > 0 ? [{ price: fallback }] : [];
}

function hubAmountRows(amounts) {
  return uniqueTomanRows(
    (Array.isArray(amounts) ? amounts : []).map((row) => ({
      price: row?.priceToman ?? row?.priceValue ?? row?.price,
      orderable: row?.orderable,
    })),
  );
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
      return withMerchantOffer(
        {
          "@type": "Offer",
          url,
          price: String(rial),
          availability: available ? IN_STOCK : OUT_OF_STOCK,
          seller: { "@type": "Organization", name: APP_NAME },
        },
        { condition },
      );
    })
    .filter(Boolean);
  if (!offers.length) return null;
  if (offers.length === 1) return offers[0];
  if (offers.length <= MAX_INDIVIDUAL_OFFERS) return offers;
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
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      url: absoluteUrl("/contact-us"),
      availableLanguage: ["Persian", "fa"],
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
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+989361240289",
      contactType: "customer support",
      areaServed: "IR",
      availableLanguage: ["Persian", "fa"],
      url: absoluteUrl("/contact-us"),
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

export function collectionPageJsonLd({ name, description, path }) {
  if (!name || !path) return null;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description: description || undefined,
    url: absoluteUrl(path),
    isPartOf: { "@id": `${SITE_URL}/#website` },
    inLanguage: "fa-IR",
  };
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
  if (!title || !path || isNumericCatalogPath(path)) return null;
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    description: asString(description) || `خرید ${title} از شارژینو.`,
    url: absoluteUrl(path),
    inLanguage: "fa-IR",
    brand: { "@type": "Brand", name: asString(brand) || APP_NAME_EN },
    category: googleProductCategory(family),
  };
  const img = jsonLdImage(image);
  if (img) data.image = img;
  const code = asString(sku);
  if (code) data.sku = code;
  const tags = Array.isArray(keywords) ? keywords.map((tag) => asString(tag)).filter(Boolean) : [];
  if (tags.length) data.keywords = tags.join(", ");
  return data;
}

export function catalogProductJsonLd({ product, path, skus }) {
  const title = asString(product?.seoTitle) || asString(product?.title);
  const data = productJsonLdBase({
    name: title,
    description: productDescriptionText(product),
    path,
    image: product?.thumbnail || product?.image,
    brand: jsonLdBrandName(product),
    family: fulfillmentFamily(product),
    sku: product?.code,
    keywords: product?.searchTags,
  });
  if (!data) return null;
  const offers = offerList(data.url, catalogSkuPrices(product, skus), {
    orderable: isCatalogOrderable(product),
    condition: NEW_CONDITION,
  });
  if (offers) data.offers = offers;
  return data;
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
} = {}) {
  const title = asString(name) || asString(product?.seoTitle) || asString(product?.title);
  const fam = asString(family) || fulfillmentFamily(product);
  const data = productJsonLdBase({
    name: title,
    description: productDescriptionText(product, description),
    path,
    image: image || product?.thumbnail || product?.image,
    brand: brandNameFromHub({ brand, platform, product, name: title }),
    family: fam,
    sku: product?.code || product?.handle,
    keywords: product?.searchTags,
  });
  if (!data) return null;
  const offers = offerList(data.url, hubAmountRows(amounts), {
    orderable: isCatalogOrderable(product),
    condition: NEW_CONDITION,
  });
  if (offers) data.offers = offers;
  return data;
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
  };
  if (imageList.length) data.image = imageList.length === 1 ? imageList[0] : imageList;
  if (offer) data.offers = offer;
  return data;
}
