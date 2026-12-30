function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function decodePhysicalSlug(value) {
  let text = asString(value);
  for (let i = 0; i < 2; i += 1) {
    if (!text.includes("%")) break;
    try {
      const next = decodeURIComponent(text);
      if (next === text) break;
      text = next;
    } catch {
      break;
    }
  }
  return text;
}

export function encodePhysicalSlug(value) {
  const key = decodePhysicalSlug(value);
  return key ? encodeURIComponent(key) : "";
}

export function physicalCategoryPath(slug) {
  const encoded = encodePhysicalSlug(slug);
  return encoded ? `/physical/c/${encoded}` : "/physical";
}

export function physicalProductPath(slug, variationId) {
  const encoded = encodePhysicalSlug(slug);
  if (!encoded) return "/physical";
  const base = `/physical/p/${encoded}`;
  const id = variationId != null && variationId !== "" ? String(variationId).trim() : "";
  return id ? `${base}?v=${encodeURIComponent(id)}` : base;
}

export function physicalRequestedVariationId(query) {
  const raw = query?.v ?? query?.variation;
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value == null || String(value).trim() === "") return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

export function physicalCardVariation(product) {
  const variations = Array.isArray(product?.variations) ? product.variations : [];
  let best = null;
  for (const row of variations) {
    const offer = variationPay(row);
    if (offer.pay <= 0) continue;
    if (!best || offer.pay < best.pay) best = { row, pay: offer.pay };
  }
  return best?.row || variations[0] || null;
}

export function physicalFirstPricedVariation(product) {
  const variations = Array.isArray(product?.variations) ? product.variations : [];
  return variations.find((row) => row?.id && variationPay(row).pay > 0) || variations[0] || null;
}

export function physicalVariationCards(products, { variationValue } = {}) {
  const wanted = String(variationValue || "").trim();
  const cards = [];
  for (const product of Array.isArray(products) ? products : []) {
    const slug = product?.slug;
    if (!slug) continue;
    for (const variation of Array.isArray(product?.variations) ? product.variations : []) {
      if (!variation?.id || variationPay(variation).pay <= 0) continue;
      if (wanted && String(variation.value || "").trim() !== wanted) continue;
      cards.push({
        key: `${slug}:${variation.id}`,
        product,
        variation,
      });
    }
  }
  return cards;
}

export function physicalMediaSrc(url) {
  const value = asString(url);
  if (!value) return "";
  if (/^https?:\/\//i.test(value) || value.startsWith("/")) return value;
  return `/storage/${value.replace(/^\/+/, "")}`;
}

export function physicalPlainText(value) {
  return String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function stripPhysicalSeoPlaceholder(text) {
  const value = String(text || "");
  const marker = "داده‌های سئو";
  const at = value.indexOf(marker);
  if (at < 0) return value.trim();
  let start = at;
  while (start > 0 && value[start - 1] !== "\n" && value[start - 1] !== "\r") start -= 1;
  return value.slice(0, start).replace(/\s+$/u, "").trim();
}

export function physicalProductKeywords(product) {
  return [product?.seo_keywords_fa, product?.seo_keywords_en]
    .flatMap((text) => String(text || "").split(/[,،]/u))
    .map((item) => item.trim())
    .filter(Boolean);
}

export function physicalProductMetaDescription(product, variation) {
  const dedicated = physicalPlainText(product?.seo_description);
  if (dedicated.length >= 24 && /[\u0600-\u06FF]/.test(dedicated)) return dedicated.slice(0, 300);
  const name = physicalProductHeading(product, variation);
  return physicalSeoDescription(
    stripPhysicalSeoPlaceholder(product?.description || product?.guide_description),
    name ? `خرید ${name} از شارژینو` : "خرید کنسول بازی از شارژینو",
  );
}

export function physicalProductDocumentTitle(product, variation) {
  const dedicated = asString(product?.seo_title);
  if (dedicated) return /شارژینو/.test(dedicated) ? dedicated : `${dedicated} | شارژینو`;
  const name = physicalProductHeading(product, variation);
  return name ? `${name} | شارژینو` : "کنسول بازی | شارژینو";
}

export function physicalSeoDescription(text, fallback) {
  const plain = physicalPlainText(stripPhysicalSeoPlaceholder(text));
  if (plain.length >= 24 && /[\u0600-\u06FF]/.test(plain)) return plain.slice(0, 160);
  return fallback;
}

export function physicalCategoryIntro(text) {
  const plain = physicalPlainText(text);
  return plain && /[\u0600-\u06FF]/.test(plain) ? plain : "";
}

export function variationPay(row) {
  const base = Number(row?.price);
  const sale = row?.is_sale && Number(row.sale_price) > 0 ? Number(row.sale_price) : 0;
  const onSale = Number.isFinite(base) && sale > 0 && sale < base;
  const pay = onSale ? sale : Number.isFinite(base) ? base : 0;
  return { pay, base: Number.isFinite(base) ? base : 0, onSale };
}

export function physicalProductHeading(product, variation) {
  return [String(product?.name || "").trim(), String(variation?.value || "").trim()].filter(Boolean).join(" - ");
}

export function physicalVariationOffers(products) {
  const offers = [];
  for (const product of Array.isArray(products) ? products : []) {
    const name = String(product?.name || "").trim();
    const slug = product?.slug;
    if (!name || !slug) continue;
    for (const variation of Array.isArray(product?.variations) ? product.variations : []) {
      if (!variation?.id || variationPay(variation).pay <= 0) continue;
      const heading = physicalProductHeading(product, variation);
      offers.push({
        href: physicalProductPath(slug, variation.id),
        title: heading || name,
      });
    }
  }
  return offers;
}

export function physicalBestOffer(product) {
  let best = null;
  for (const row of Array.isArray(product?.variations) ? product.variations : []) {
    const offer = variationPay(row);
    if (offer.pay <= 0) continue;
    if (!best || offer.pay < best.pay) best = offer;
  }
  return best || { pay: 0, base: 0, onSale: false };
}
