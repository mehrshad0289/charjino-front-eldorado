import assert from "node:assert/strict";
import { test } from "node:test";
import { giftFamilyRegionPicker, matchesGiftDelivery } from "./gift-family-region-picker.js";

function gift(handle, region, extra = {}) {
  const path = String(handle || "").replace(/^giftcard-/, "");
  return {
    handle,
    region,
    href: path ? `/gift-card/${path}` : "",
    skus: extra.skus || [{ id: extra.skuId || 1, price: extra.price ?? 1000, name: extra.name || "10 USD" }],
    instantUse: extra.instantUse === true,
    giftDelivery: extra.instantUse ? "instant_use" : extra.giftDelivery,
    isPopular: extra.isPopular === true,
  };
}

function hrefFromProduct(product) {
  return product?.href || "";
}

test("family region picker lists every buyable region shop once, in fa sort order", () => {
  const picker = giftFamilyRegionPicker(
    [
      gift("giftcard-xbox-us", "US", { skuId: 59, name: "10 USD" }),
      gift("giftcard-xbox-sa", "SA", { skuId: 10, name: "50 SAR" }),
      gift("giftcard-xbox-de", "DE", { skuId: 11, name: "10 EUR" }),
      gift("giftcard-xbox-sa", "SA", { skuId: 99, name: "dup", isPopular: true }),
    ],
    hrefFromProduct,
  );
  assert.deepEqual(picker.regions, ["DE", "SA", "US"].sort((a, b) => a.localeCompare(b, "fa")));
  assert.equal(picker.regionHrefs.SA, "/gift-card/xbox-sa");
  assert.equal(picker.regionHrefs.US, "/gift-card/xbox-us");
  assert.equal(picker.regionHrefs.DE, "/gift-card/xbox-de");
  assert.equal(picker.regions.length, new Set(picker.regions).size);
});

test("picker skips products without a live priced shop page", () => {
  const picker = giftFamilyRegionPicker(
    [
      gift("giftcard-playstation-us", "US"),
      gift("giftcard-playstation-tr", "TR", { skus: [{ id: 2, price: 0, name: "50 TRY" }] }),
      gift("giftcard-playstation-de", "", { skuId: 3 }),
      gift("", "FR", { skuId: 4 }),
    ],
    hrefFromProduct,
  );
  assert.deepEqual(picker.regions, ["US"]);
  assert.equal(picker.regionHrefs.US, "/gift-card/playstation-us");
  assert.equal(picker.regionHrefs.TR, undefined);
  assert.equal(picker.regionHrefs.FR, undefined);
});

test("instant-use rows stay out of a standard delivery family list", () => {
  const family = [
    gift("giftcard-xbox-us", "US"),
    gift("giftcard-xbox-br-instant-use", "BR", { instantUse: true }),
  ].filter((item) => matchesGiftDelivery(item, "standard"));
  const picker = giftFamilyRegionPicker(family, hrefFromProduct);
  assert.deepEqual(picker.regions, ["US"]);
  assert.equal(picker.regionHrefs.BR, undefined);
});

test("region hrefs are shop hubs, not package amounts", () => {
  const us = gift("giftcard-google-play-us", "US");
  us.href = "/gift-card/google-play-us";
  const de = gift("giftcard-google-play-de", "DE");
  const picker = giftFamilyRegionPicker([us, de], hrefFromProduct);
  assert.equal(picker.regionHrefs.US, "/gift-card/google-play-us");
  assert.equal(picker.regionHrefs.DE, "/gift-card/google-play-de");
  assert.ok(!Object.values(picker.regionHrefs).some((href) => href.includes("/10-usd")));
});
