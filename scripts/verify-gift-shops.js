const REGION = new Set([
  "ae", "ar", "au", "bd", "bh", "br", "by", "ca", "ch", "cn", "dk", "eu", "gb", "hk",
  "id", "in", "jp", "kh", "kr", "kw", "kz", "mo", "my", "no", "nz", "ph", "pl", "ru",
  "sa", "se", "sg", "th", "tr", "tw", "ua", "uk", "us", "vn", "za",
]);

function pathKey(handle) {
  let id = String(handle || "").toLowerCase().trim();
  if (id.startsWith("giftcard-")) id = id.slice("giftcard-".length);
  return id;
}

function regionOf(id) {
  const base = pathKey(id).replace(/-instant-use$/, "");
  const match = base.match(/-([a-z]{2})$/);
  if (!match || !REGION.has(match[1])) return "";
  return match[1].toUpperCase();
}

function familyOf(id) {
  const raw = pathKey(id);
  const base = raw.replace(/-instant-use$/, "");
  const region = regionOf(base);
  if (region) return base.slice(0, -(region.length + 1));
  return raw;
}

function matchesShop(product, shopId) {
  const family = familyOf(shopId);
  const handle = pathKey(product.handle);
  const productFamily = familyOf(handle) || String(product.platform || "").toLowerCase();
  if (productFamily !== family && String(product.platform || "").toLowerCase() !== family) return false;
  if (family === shopId) return true;
  if (handle === shopId) return true;
  const want = regionOf(shopId);
  if (!want) return false;
  return String(product.region || "").toUpperCase() === want;
}

function shopHref(id) {
  return `/gift-card/${id}`;
}

async function productsFor(platform) {
  const url = `https://api.charjino.ir/api/catalog/products?category=gift-card&platform=${encodeURIComponent(platform)}&perPage=100&withSkus=true`;
  const json = await fetch(url).then((res) => res.json());
  return json.data?.items || [];
}

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

async function main() {
  const astropay = await productsFor("astropay");
  const xbox = await productsFor("xbox");
  assert(astropay.length > 1, "astropay catalog empty");
  const th = astropay.filter((item) => matchesShop(item, "astropay-th"));
  assert(th.length > 0, "astropay-th matched nothing");
  assert(
    th.every((item) => String(item.region).toUpperCase() === "TH"),
    `astropay-th mixed regions: ${th.map((item) => item.region).join(",")}`,
  );
  assert(!th.some((item) => String(item.region).toUpperCase() === "US"), "astropay-th included US");
  const familyHref = shopHref("astropay");
  const regionHref = shopHref(pathKey(th[0].handle));
  assert(regionHref === "/gift-card/astropay-th", `TH href ${regionHref}`);
  const picked = astropay.find((item) => shopHref(pathKey(item.handle)) !== familyHref);
  assert(picked, "family astropay has no region shop");
  const sa = xbox.filter((item) => matchesShop(item, "xbox-sa"));
  assert(sa.length > 0, "xbox-sa matched nothing");
  assert(
    sa.every((item) => String(item.region).toUpperCase() === "SA"),
    `xbox-sa mixed regions: ${sa.map((item) => item.region).join(",")}`,
  );
  const amazon = await productsFor("amazon");
  const amazonUs = amazon.filter((item) => matchesShop(item, "amazon-us"));
  assert(amazonUs.every((item) => String(item.region).toUpperCase() === "US"), "amazon-us mixed");
  console.log(
    JSON.stringify(
      {
        astropayTh: th.map((item) => item.handle),
        xboxSa: sa.map((item) => item.handle),
        familyAstropayRedirectsTo: shopHref(pathKey(picked.handle)),
        amazonUs: amazonUs.length,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
