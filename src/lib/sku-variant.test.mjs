import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  canonicalOfferPath,
  catalogLifecycleRedirect,
  disambiguateShopSlugs,
  findAmountByVariantSlug,
  normalizeVariantSlug,
  packageVariantBase,
  shopSupportsVariantPages,
  skuVariantDocumentTitle,
  skuVariantHeading,
  withVariantPaths,
} from "./sku-variant.js";

const identityCases = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), "offer-identity-cases.json"), "utf8"),
);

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

test("colliding package values on a shop get unique slugs", () => {
  const rows = withVariantPaths(
    [
      { skuId: 11, nameEn: "50 USD", priceToman: 1 },
      { skuId: 22, name: "۵۰ دلار", nameEn: "50 USD", priceToman: 9 },
      { skuId: 33, nameEn: "100 USD", priceToman: 2 },
    ],
    "/gift-card/steam-wallet-tr",
  );
  assert.deepEqual(rows.map((row) => row.variantSlug), ["50-usd-sku-11", "50-usd-sku-22", "100-usd"]);
  assert.equal(rows[0].href, "/gift-card/steam-wallet-tr/50-usd-sku-11");
  assert.equal(findAmountByVariantSlug(rows, "100-usd").skuId, 33);
  assert.equal(shopSupportsVariantPages("/playstation-plus"), true);
  assert.equal(shopSupportsVariantPages("/xbox-game-pass"), true);
  assert.equal(shopSupportsVariantPages("/catalog/gamekey-hades"), true);
});

test("PHP and JS disambiguateShopSlugs match the shared fixture", () => {
  for (const item of identityCases.cases) {
    const got = disambiguateShopSlugs(item.entries);
    for (const [id, slug] of Object.entries(item.expected)) {
      assert.equal(got[Number(id)], slug, `${item.name}:${id}`);
    }
  }
});

test("API path is the storefront URL, not a second slug engine", () => {
  const rows = withVariantPaths(
    [
      { skuId: 11, nameEn: "50 USD", path: "/gift-card/steam-wallet-tr/50-usd", variantSlug: "50-usd" },
      { skuId: 99, nameEn: "ignored", path: "/catalog/gamekey-hades/hades", variantSlug: "hades" },
    ],
    "/gift-card/wrong-shop",
  );
  assert.equal(rows[0].href, "/gift-card/steam-wallet-tr/50-usd");
  assert.equal(rows[0].variantSlug, "50-usd");
  assert.equal(rows[1].href, "/catalog/gamekey-hades/hades");
  assert.equal(rows[1].variantSlug, "hades");
});

test("legacy ?sku= href is not a canonical offer path", () => {
  assert.equal(canonicalOfferPath({ href: "/gift-card/telegram-stars?sku=12" }), "");
  assert.equal(canonicalOfferPath({ href: "/gift-card/telegram-stars" }), "");
  assert.equal(canonicalOfferPath({ href: "/gift-card/telegram-stars/50-stars" }), "/gift-card/telegram-stars/50-stars");
  assert.equal(canonicalOfferPath({ path: "/shop/top-ups/pubg-mobile/60-uc" }), "/shop/top-ups/pubg-mobile/60-uc");
  assert.equal(canonicalOfferPath({ path: "/catalog/gamekey-hades/hades" }), "/catalog/gamekey-hades/hades");
  assert.equal(canonicalOfferPath({ href: "/xbox-game-pass/ultimate-1-months" }), "/xbox-game-pass/ultimate-1-months");
  assert.equal(canonicalOfferPath({ href: "/shop/accounts/efootball/some-ad" }), "");
});

test("unknown concatenated slugs are rejected", () => {
  assert.equal(normalizeVariantSlug("telegram-stars50"), "telegram-stars50");
  assert.equal(normalizeVariantSlug("50--stars"), "");
  assert.equal(normalizeVariantSlug(""), "");
  assert.equal(findAmountByVariantSlug([{ variantSlug: "50-stars", skuId: 1 }], "missing"), null);
  assert.equal(findAmountByVariantSlug([{ variantSlug: "50-stars", skuId: 1 }], "50-stars").skuId, 1);
});

test("catalog variant keeps its slug across a catalog-to-catalog 301", () => {
  const error = { statusCode: 301, data: { to: "/catalog/gamekey-hades-steam" } };
  assert.equal(catalogLifecycleRedirect(error, "hades"), "/catalog/gamekey-hades-steam/hades");
  assert.equal(catalogLifecycleRedirect(error), "/catalog/gamekey-hades-steam");
  assert.equal(
    catalogLifecycleRedirect({ statusCode: 301, data: { to: "/shop/gift-cards" } }, "hades"),
    "/shop/gift-cards",
  );
  assert.equal(catalogLifecycleRedirect({ statusCode: 404, data: { to: "/catalog/x" } }, "hades"), "");
});

test("variant title is package-specific", () => {
  const amount = { faceLabel: "۵۰ استارز", label: "۵۰ استارز" };
  assert.equal(skuVariantHeading("استارز تلگرام", amount), "خرید ۵۰ استارز تلگرام | تحویل فوری");
  assert.equal(
    skuVariantDocumentTitle("خرید استارز تلگرام", { nameEn: "50 Stars", label: "خرید استارز تلگرام 50 Stars" }),
    "خرید ۵۰ استارز تلگرام | تحویل فوری - شارژینو",
  );
});
