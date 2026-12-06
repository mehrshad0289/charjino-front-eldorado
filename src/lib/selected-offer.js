import { irrFromToman, tomanPrice } from "./price";
import { defaultAmount, hrefWithSku, pathWithoutSku } from "./sku-query";

export function selectedOffer(amounts, rawSku, initialRegion, orderable = true) {
  const amount = defaultAmount(amounts, rawSku, initialRegion);
  const toman = tomanPrice(amount?.priceToman ?? amount?.price);
  const inStock = orderable !== false && amount?.orderable !== false && toman > 0;
  const skuId = Number(amount?.skuId);
  return {
    amount,
    skuId: Number.isInteger(skuId) && skuId > 0 ? skuId : null,
    toman,
    amountIrr: irrFromToman(toman),
    availability: inStock ? "instock" : "oos",
  };
}

export function productPathWithSku(path, skuId) {
  return hrefWithSku(path, skuId) || path;
}

export function canonicalProductPath(path) {
  return pathWithoutSku(path);
}

export function productMetadataFields(offer) {
  if (!offer?.amountIrr) return undefined;
  return {
    amountIrr: offer.amountIrr,
    availability: offer.availability,
  };
}
