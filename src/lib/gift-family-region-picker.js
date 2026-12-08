function asRecord(value) {
  return value && typeof value === "object" ? value : {};
}

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function matchesGiftDelivery(product, giftDelivery) {
  const rec = asRecord(product);
  const instant = rec.instantUse === true || asString(rec.giftDelivery) === "instant_use";
  return giftDelivery === "instant_use" ? instant : !instant;
}

function giftProductHasBuyableSku(product) {
  const rec = asRecord(product);
  const skus = Array.isArray(rec.skus) ? rec.skus : [];
  return skus.some((raw) => {
    const price = Number(asRecord(raw).price);
    return Number.isFinite(price) && price > 0;
  });
}

/**
 * Region dropdown for a gift family. `products` must already be the family
 * list (same giftShopFamilyKey, same matchesGiftDelivery). Amounts/SEO of the
 * current shop stay on the scoped product list and are not passed here.
 */
export function giftFamilyRegionPicker(products, hrefFromProduct) {
  const hrefOf = typeof hrefFromProduct === "function" ? hrefFromProduct : () => "";
  const buyable = [];
  for (const item of Array.isArray(products) ? products : []) {
    const rec = asRecord(item);
    if (!asString(rec.region)) continue;
    const href = asString(hrefOf(rec)).split("?")[0];
    if (!href) continue;
    if (!giftProductHasBuyableSku(rec)) continue;
    buyable.push(rec);
  }
  const ranked = [...buyable].sort(
    (left, right) => Number(Boolean(asRecord(right).isPopular)) - Number(Boolean(asRecord(left).isPopular)),
  );
  const regionHrefs = {};
  for (const item of ranked) {
    const rec = asRecord(item);
    const region = asString(rec.region);
    if (!region || regionHrefs[region]) continue;
    const href = asString(hrefOf(rec)).split("?")[0];
    if (href) regionHrefs[region] = href;
  }
  const regions = Object.keys(regionHrefs).sort((a, b) => a.localeCompare(b, "fa"));
  return { regions, regionHrefs };
}
