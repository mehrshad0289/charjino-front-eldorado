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
  return variationId != null && variationId !== "" ? `${base}?variation=${encodeURIComponent(String(variationId))}` : base;
}

export function physicalPlainText(value) {
  return String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function variationPay(row) {
  const base = Number(row?.price);
  const sale = row?.is_sale && Number(row.sale_price) > 0 ? Number(row.sale_price) : 0;
  const onSale = Number.isFinite(base) && sale > 0 && sale < base;
  const pay = onSale ? sale : Number.isFinite(base) ? base : 0;
  return { pay, base: Number.isFinite(base) ? base : 0, onSale };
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
