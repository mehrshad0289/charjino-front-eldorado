import assert from "node:assert/strict";
import { test } from "node:test";
import {
  findAmountByVariantSlug,
  packageVariantBase,
  shopSupportsVariantPages,
  skuVariantDocumentTitle,
  skuVariantHeading,
  withVariantPaths,
} from "./sku-variant.js";

test("package slugs come from face or name, never price", () => {
  assert.equal(packageVariantBase({ nameEn: "50 Stars", name: "۵۰ استارز" }), "50-stars");
  assert.equal(packageVariantBase({ name: "۵۰ ستاره" }), "50-stars");
  assert.equal(packageVariantBase({ name: "60 WOW", nameEn: "60 WOW" }), "60-wow");
  assert.equal(packageVariantBase({ face: { amount: 20, currency: "USD" }, name: "ignored", priceToman: 999 }), "20-usd");
  assert.equal(packageVariantBase({ name: "60 UC", nameEn: "60 UC" }), "60-uc");
  assert.equal(packageVariantBase({ nameEn: "50 TRY", name: "50 TL" }), "50-try");
  assert.equal(packageVariantBase({ nameEn: "Essential 1 Month" }), "essential-1-months");
  assert.equal(packageVariantBase({ nameEn: "Extra 1 Month" }), "extra-1-months");
});

test("same package value shares one slug on a shop", () => {
  const rows = withVariantPaths(
    [
      { skuId: 11, nameEn: "50 USD", priceToman: 1 },
      { skuId: 22, name: "۵۰ دلار", nameEn: "50 USD", priceToman: 9 },
      { skuId: 33, nameEn: "100 USD", priceToman: 2 },
    ],
    "/gift-card/steam-wallet-tr",
  );
  assert.deepEqual(rows.map((row) => row.variantSlug), ["50-usd", "50-usd", "100-usd"]);
  assert.equal(rows[0].href, "/gift-card/steam-wallet-tr/50-usd");
  assert.equal(findAmountByVariantSlug(rows, "100-usd").skuId, 33);
  assert.equal(shopSupportsVariantPages("/playstation-plus"), true);
  assert.equal(shopSupportsVariantPages("/xbox-game-pass"), true);
});

test("variant title is package-specific", () => {
  const amount = { faceLabel: "۵۰ استارز", label: "۵۰ استارز" };
  assert.equal(skuVariantHeading("استارز تلگرام", amount), "خرید ۵۰ استارز تلگرام | تحویل فوری");
  assert.equal(
    skuVariantDocumentTitle("خرید استارز تلگرام", { nameEn: "50 Stars", label: "خرید استارز تلگرام 50 Stars" }),
    "خرید ۵۰ استارز تلگرام | تحویل فوری - شارژینو",
  );
});
