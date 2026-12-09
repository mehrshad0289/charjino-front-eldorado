/**
 * Fallback slug for a shop package when the API has not yet sent `path`.
 * Live URLs come from PublicSku.path (`StorefrontHref::sku` / OfferIdentity).
 *
 * Same algorithm as Backend-charjino/app/Modules/Catalog/OfferIdentity.php:
 * unique package bases stay; region / delivery / plan are appended only when
 * that base is shared on the shop; leftover ties get `-sku-{id}`.
 */

const UNIT_ALIASES = {
  stars: "stars",
  star: "stars",
  استارز: "stars",
  استاره: "stars",
  استار: "stars",
  ستاره: "stars",
  ستاره‌: "stars",
  uc: "uc",
  یوسی: "uc",
  cp: "cp",
  سیپی: "cp",
  usd: "usd",
  dollar: "usd",
  dollars: "usd",
  دلار: "usd",
  try: "try",
  tl: "try",
  lira: "try",
  لیر: "try",
  eur: "eur",
  euro: "eur",
  euros: "eur",
  یورو: "eur",
  gbp: "gbp",
  pound: "gbp",
  پوند: "gbp",
  aed: "aed",
  dirham: "aed",
  درهم: "aed",
  sar: "sar",
  vbucks: "vbucks",
  "v-bucks": "vbucks",
  ویباکس: "vbucks",
  robux: "robux",
  gems: "gems",
  gem: "gems",
  جم: "gems",
  coins: "coins",
  coin: "coins",
  کوین: "coins",
  gold: "gold",
  points: "points",
  point: "points",
  امتیاز: "points",
  crystals: "crystals",
  crystal: "crystals",
  کریستال: "crystals",
  diamonds: "diamonds",
  diamond: "diamonds",
  الماس: "diamonds",
  premium: "premium",
  پرمیوم: "premium",
  months: "months",
  month: "months",
  ماه: "months",
  days: "days",
  day: "days",
  روز: "days",
  rp: "rp",
  vp: "vp",
  ucoins: "uc",
};

const ISO_UNITS = new Set([
  "usd", "eur", "gbp", "try", "aed", "sar", "cad", "aud", "nzd", "chf", "jpy",
  "nok", "sek", "dkk", "pln", "inr", "krw", "cny", "thb", "myr", "sgd", "hkd",
  "twd", "php", "idr", "vnd", "kwd", "qar", "bhd", "omr", "egp", "brl", "mxn",
  "zar", "rub", "uah", "czk", "huf", "ron", "ils",
]);

const TOKEN_STOP = new Set([
  "of", "the", "and", "for", "with", "pack", "card", "gift", "value", "code",
  "from", "to", "a", "an", "or", "on", "in",
]);

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function latinDigits(value) {
  return asString(value)
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[٬,]/g, "");
}

function foldUnit(value) {
  return latinDigits(value)
    .toLowerCase()
    .replace(/[\s._]+/g, "");
}

function knownUnit(raw) {
  const folded = foldUnit(raw);
  if (!folded) return "";
  if (UNIT_ALIASES[folded]) return UNIT_ALIASES[folded];
  if (/^[a-z]{3}$/.test(folded) && ISO_UNITS.has(folded)) return folded;
  return UNIT_ALIASES[asString(raw).toLowerCase()] || "";
}

export function formatVariantQuantity(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "";
  if (Math.abs(n - Math.round(n)) < 0.001) return String(Math.round(n));
  return String(n).replace(".", "-");
}

function slugToken(raw) {
  const folded = foldUnit(raw);
  if (!/^[a-z][a-z0-9]{1,15}$/.test(folded)) return "";
  if (TOKEN_STOP.has(folded)) return "";
  return folded;
}

function nameUnit(raw) {
  return knownUnit(raw) || slugToken(raw);
}

function slugFromAmountUnit(amount, unit) {
  const qty = formatVariantQuantity(amount);
  const key = knownUnit(unit);
  if (!qty || !key) return "";
  return `${qty}-${key}`;
}

function slugFromNameAmountUnit(amount, unit) {
  const qty = formatVariantQuantity(amount);
  const key = nameUnit(unit);
  if (!qty || !key) return "";
  return `${qty}-${key}`;
}

function parseAmountUnit(text) {
  const raw = latinDigits(text);
  if (!raw) return "";
  const pattern = /(\d+(?:[.,]\d+)?)\s*([A-Za-z\u0600-\u06FF][A-Za-z\u0600-\u06FF._-]{0,24})/gu;
  let match = pattern.exec(raw);
  while (match) {
    const qty = match[1].replace(",", ".");
    const slug = slugFromNameAmountUnit(qty, match[2]);
    if (slug) return slug;
    match = pattern.exec(raw);
  }
  return "";
}

function splitQtyUnit(slug) {
  const i = asString(slug).lastIndexOf("-");
  if (i < 1) return { qty: "", unit: "" };
  return { qty: slug.slice(0, i), unit: slug.slice(i + 1) };
}

function distinctivePrefix(row, qtyUnit) {
  if (!qtyUnit) return "";
  const { qty, unit } = splitQtyUnit(qtyUnit);
  const text = latinDigits(row?.nameEn || row?.name_en || row?.label || row?.name || "");
  const tokens = text.toLowerCase().match(/[a-z][a-z0-9]{1,15}/g) || [];
  const leftover = [];
  for (const token of tokens) {
    if (TOKEN_STOP.has(token)) continue;
    if (qty && token === String(qty).replace(/-/g, "")) continue;
    if (unit && (knownUnit(token) === unit || slugToken(token) === unit)) continue;
    leftover.push(token);
  }
  return leftover.slice(0, 3).join("-");
}

function nameFallbackSlug(row) {
  const text = latinDigits(row?.nameEn || row?.name_en || row?.name || row?.label || row?.code || "");
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length >= 2 && slug.length <= 60) return slug;
  return "";
}

function faceSlug(row) {
  const face = row?.face && typeof row.face === "object" ? row.face : null;
  const amount = face?.amount ?? row?.faceAmount;
  const currency = asString(face?.currency || row?.faceCurrency);
  return slugFromAmountUnit(amount, currency);
}

export function packageVariantBase(row) {
  const fromFace = faceSlug(row);
  if (fromFace) return fromFace;
  const qtyUnit =
    parseAmountUnit(row?.nameEn || row?.name_en) ||
    parseAmountUnit(row?.name) ||
    parseAmountUnit(row?.faceLabel) ||
    parseAmountUnit([asString(row?.label), asString(row?.sub)].filter(Boolean).join(" ")) ||
    parseAmountUnit(row?.code) ||
    "";
  const prefix = distinctivePrefix(row, qtyUnit);
  if (qtyUnit && prefix) return `${prefix}-${qtyUnit}`;
  if (qtyUnit) return qtyUnit;
  return nameFallbackSlug(row);
}

export function shopSupportsVariantPages(href) {
  const path = asString(href).split("?")[0].replace(/\/+$/, "");
  if (path.startsWith("/gift-card/") || path.startsWith("/shop/top-ups/") || path.startsWith("/catalog/")) return true;
  if (path === "/playstation-plus" || path.startsWith("/playstation-plus/")) return true;
  if (path === "/xbox-game-pass" || path.startsWith("/xbox-game-pass/")) return true;
  return false;
}

export function normalizeVariantSlug(value) {
  const id = asString(value).toLowerCase();
  if (!id || id.length > 80 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return "";
  return id;
}

export function variantShopPath(shopHref, slug) {
  const base = asString(shopHref).split("?")[0].replace(/\/+$/, "");
  const id = normalizeVariantSlug(slug);
  if (!base || !id || !shopSupportsVariantPages(base)) return base;
  return `${base}/${id}`;
}

export function catalogLifecycleRedirect(error, variantSlug) {
  const status = Number(error?.statusCode || 0);
  if (status !== 301 && status !== 308) return "";
  const to = asString(error?.data?.to).split("?")[0].replace(/\/+$/, "");
  if (!to.startsWith("/")) return "";
  const slug = normalizeVariantSlug(variantSlug);
  if (!slug) return to;
  const parts = to.split("/").filter(Boolean);
  if (parts[0] === "catalog" && parts.length === 2 && parts[1] !== "category") {
    return `${to}/${slug}`;
  }
  return to;
}

export function canonicalOfferPath(amount) {
  const path = asString(amount?.href || amount?.path).split("?")[0].replace(/\/+$/, "");
  if (!shopSupportsVariantPages(path)) return "";
  const parts = path.split("/").filter(Boolean);
  if (path.startsWith("/shop/top-ups/")) return parts.length >= 4 ? path : "";
  if (path === "/playstation-plus" || path === "/xbox-game-pass") return "";
  if (path.startsWith("/playstation-plus/") || path.startsWith("/xbox-game-pass/")) return path;
  return parts.length >= 3 ? path : "";
}

export function offerIdentityToken(raw) {
  return asString(raw)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function offerDeliveryToken(handle, fulfillment, code) {
  const blob = `${handle} ${fulfillment} ${code}`.toLowerCase();
  for (const token of ["reserve", "manual", "auto"]) {
    if (blob.includes(token)) return token;
  }
  return "";
}

export function offerPlanToken(name, nameEn, code) {
  const blob = `${name} ${nameEn} ${code}`.toLowerCase();
  for (const token of ["ultimate", "essential", "premium", "core"]) {
    if (new RegExp(`(?:^|[^a-z0-9])${token}(?:[^a-z0-9]|$)`).test(blob)) return token;
  }
  return "";
}

export function offerFulfillmentToken(fulfillment) {
  const token = offerIdentityToken(fulfillment);
  if (["auto", "manual", "reserve", "topup", "giftcard"].includes(token)) return "";
  return token;
}

/**
 * @param {Array<{id: number, base: string, region?: string, delivery?: string, plan?: string, fulfillment?: string}>} entries
 * @returns {Record<number, string>}
 */
export function disambiguateShopSlugs(entries) {
  const groups = {};
  for (const entry of Array.isArray(entries) ? entries : []) {
    const id = Number(entry?.id);
    if (!Number.isInteger(id) || id < 1) continue;
    let base = asString(entry.base);
    if (!base) base = `sku-${id}`;
    if (!groups[base]) groups[base] = [];
    groups[base].push({
      id,
      base,
      region: offerIdentityToken(entry.region),
      delivery: offerIdentityToken(entry.delivery),
      plan: offerIdentityToken(entry.plan),
      fulfillment: offerIdentityToken(entry.fulfillment),
    });
  }
  const out = {};
  for (const [base, group] of Object.entries(groups)) {
    if (group.length === 1) {
      out[group[0].id] = base;
      continue;
    }
    Object.assign(out, disambiguateOfferGroup(base, group));
  }
  return out;
}

function disambiguateOfferGroup(base, group) {
  const keys = ["region", "delivery", "plan", "fulfillment"];
  const out = {};
  for (const entry of group) {
    const parts = [base];
    for (const key of keys) {
      if (!offerKeyVaries(group, key)) continue;
      if (entry[key]) parts.push(entry[key]);
    }
    out[entry.id] = parts.join("-");
  }
  const seen = {};
  for (const [id, slug] of Object.entries(out)) {
    if (!seen[slug]) seen[slug] = [];
    seen[slug].push(Number(id));
  }
  for (const [slug, ids] of Object.entries(seen)) {
    if (ids.length < 2) continue;
    for (const id of ids) {
      out[id] = `${slug}-sku-${id}`;
    }
  }
  return out;
}

function offerKeyVaries(group, key) {
  const values = new Set(group.map((entry) => String(entry[key] || "")));
  return values.size > 1;
}

export function withVariantPaths(amounts, shopHref) {
  const rows = Array.isArray(amounts) ? amounts : [];
  const href = asString(shopHref).split("?")[0];
  const fallback = disambiguateShopSlugs(rows.map((row) => {
    const skuId = Number(row?.skuId || row?.id);
    return {
      id: skuId,
      base: packageVariantBase(row) || (skuId > 0 ? `sku-${skuId}` : "sku"),
      region: row?.region,
      delivery: offerDeliveryToken(row?.handle || href, row?.fulfillment || row?.fulfillment_type || "", row?.code || ""),
      plan: offerPlanToken(row?.name || "", row?.nameEn || row?.name_en || "", row?.code || ""),
      fulfillment: offerFulfillmentToken(row?.fulfillment || row?.fulfillment_type || ""),
    };
  }));
  return rows.map((row) => {
    const apiPath = asString(row?.path).split("?")[0];
    const apiSlug = asString(row?.variantSlug);
    if (apiPath && shopSupportsVariantPages(apiPath)) {
      return {
        ...row,
        variantSlug: apiSlug || apiPath.slice(apiPath.lastIndexOf("/") + 1),
        href: apiPath,
      };
    }
    if (!shopSupportsVariantPages(href)) return row;
    const skuId = Number(row?.skuId || row?.id);
    const variantSlug = apiSlug || fallback[skuId] || packageVariantBase(row) || (skuId > 0 ? `sku-${skuId}` : "sku");
    return {
      ...row,
      variantSlug,
      href: variantShopPath(href, variantSlug),
    };
  });
}

export function findAmountByVariantSlug(amounts, slug) {
  const id = normalizeVariantSlug(slug);
  if (!id) return null;
  return (Array.isArray(amounts) ? amounts : []).find((row) => asString(row?.variantSlug) === id) || null;
}

function toFaDigitsLocal(value) {
  return String(value).replace(/[0-9]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

function shopDisplayName(shopName) {
  return asString(shopName)
    .replace(/^\s*خرید\s+/u, "")
    .replace(/\s*[|—–]\s*تحویل فوری.*$/u, "")
    .replace(/\s*[|—–]\s*شارژینو\s*$/u, "")
    .trim();
}

function shopMentionsUnit(shop, unitKey) {
  if (!shop || !unitKey) return false;
  const lower = shop.toLowerCase();
  if (lower.includes(unitKey)) return true;
  for (const [alias, key] of Object.entries(UNIT_ALIASES)) {
    if (key !== unitKey || alias.length < 2) continue;
    if (shop.includes(alias) || lower.includes(alias)) return true;
  }
  return false;
}

export function packageLabel(amount) {
  const face = asString(amount?.faceLabel);
  if (face) return face;
  const sub = asString(amount?.sub);
  const label = asString(amount?.label);
  const picks = [
    asString(amount?.name),
    asString(amount?.nameEn),
    sub && label ? `${label} ${sub}` : "",
    label,
  ];
  for (const text of picks) {
    const t = asString(text);
    if (t && /^[0-9۰-۹]/.test(t) && t.length <= 48) return t;
  }
  if (label && sub) return `${label} ${sub}`;
  return label || asString(amount?.name) || asString(amount?.nameEn);
}

export function skuVariantHeading(shopName, amount) {
  const shop = shopDisplayName(shopName);
  let pack = packageLabel(amount).replace(/^\s*خرید\s+/u, "").trim();
  if (shop && pack.startsWith(shop)) {
    pack = pack.slice(shop.length).replace(/^[\s\-–:]+/, "").trim();
  }
  if (!pack && !shop) return "خرید | تحویل فوری";
  if (!pack) return `خرید ${shop} | تحویل فوری`;
  if (!shop) return `خرید ${toFaDigitsLocal(pack)} | تحویل فوری`;
  if (shop.includes(pack)) return `خرید ${shop} | تحویل فوری`;
  const qtyMatch = pack.match(/^[0-9۰-۹][0-9۰-۹٫.]*/);
  const packBare = pack.replace(/^[0-9۰-۹][0-9۰-۹٫.]*\s*/, "").trim();
  if (qtyMatch && packBare && shop.includes(packBare)) {
    return `خرید ${toFaDigitsLocal(qtyMatch[0])} ${shop} | تحویل فوری`;
  }
  const unitKey = knownUnit(packBare);
  if (qtyMatch && unitKey && shopMentionsUnit(shop, unitKey)) {
    return `خرید ${toFaDigitsLocal(qtyMatch[0])} ${shop} | تحویل فوری`;
  }
  if (qtyMatch && unitKey) {
    return `خرید ${toFaDigitsLocal(qtyMatch[0])} ${packBare} ${shop} | تحویل فوری`;
  }
  return `خرید ${toFaDigitsLocal(pack)} ${shop} | تحویل فوری`;
}

export function skuVariantDocumentTitle(shopName, amount) {
  return `${skuVariantHeading(shopName, amount)} - شارژینو`;
}

export function amountsForVariantGrid(displayAmounts, selected) {
  const rows = Array.isArray(displayAmounts) ? displayAmounts : [];
  const skuId = Number(selected?.skuId);
  if (!selected || !skuId) return rows;
  if (rows.some((row) => Number(row?.skuId) === skuId)) return rows;
  return [selected, ...rows];
}

export function variantCrawlerLinks({ hubHref, hubTitle, amounts, currentSlug } = {}) {
  const items = [];
  const hub = asString(hubHref);
  const title = asString(hubTitle);
  if (hub && title) items.push({ href: hub, title: `همه بسته‌های ${title}` });
  const current = normalizeVariantSlug(currentSlug);
  for (const row of Array.isArray(amounts) ? amounts : []) {
    const href = asString(row?.href);
    const name = packageLabel(row);
    if (!href || !name) continue;
    if (current && asString(row?.variantSlug) === current) continue;
    items.push({ href, title: name });
  }
  return items;
}
