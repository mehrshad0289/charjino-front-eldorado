/**
 * Stable storefront slug for one catalog SKU (gift-card / top-up package).
 * Keep in sync with Backend-charjino/app/Modules/Catalog/SkuVariantSlug.php.
 *
 * Built from face value or package name (50-stars, 20-usd, 60-uc), never from
 * price or sort order. Duplicate slugs on the same shop get `-{skuId}`.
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

function slugFromAmountUnit(amount, unit) {
  const qty = formatVariantQuantity(amount);
  const key = knownUnit(unit);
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
    const slug = slugFromAmountUnit(qty, match[2]);
    if (slug) return slug;
    match = pattern.exec(raw);
  }
  return "";
}

function faceSlug(row) {
  const face = row?.face && typeof row.face === "object" ? row.face : null;
  const amount = face?.amount ?? row?.faceAmount;
  const currency = asString(face?.currency || row?.faceCurrency);
  return slugFromAmountUnit(amount, currency);
}

export function packageVariantBase(row) {
  return (
    faceSlug(row) ||
    parseAmountUnit(row?.nameEn || row?.name_en) ||
    parseAmountUnit(row?.name) ||
    parseAmountUnit(row?.faceLabel) ||
    parseAmountUnit([asString(row?.label), asString(row?.sub)].filter(Boolean).join(" ")) ||
    parseAmountUnit(row?.code) ||
    ""
  );
}

export function shopSupportsVariantPages(href) {
  const path = asString(href).split("?")[0];
  return path.startsWith("/gift-card/") || path.startsWith("/shop/top-ups/");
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

export function withVariantPaths(amounts, shopHref) {
  const rows = Array.isArray(amounts) ? amounts : [];
  const href = asString(shopHref).split("?")[0];
  if (!shopSupportsVariantPages(href)) return rows;
  const prepared = rows.map((row) => {
    const skuId = Number(row?.skuId || row?.id);
    const base = packageVariantBase(row) || (skuId > 0 ? `sku-${skuId}` : "sku");
    return { row, base, skuId };
  });
  const counts = new Map();
  for (const item of prepared) {
    counts.set(item.base, (counts.get(item.base) || 0) + 1);
  }
  return prepared.map((item) => {
    const collide = (counts.get(item.base) || 0) > 1 && item.skuId > 0;
    const variantSlug = collide ? `${item.base}-${item.skuId}` : item.base;
    return {
      ...item.row,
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
