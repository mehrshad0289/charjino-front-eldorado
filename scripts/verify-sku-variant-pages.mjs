const FRONTEND = (process.env.FRONTEND_URL || "http://localhost:3003").replace(/\/+$/, "");
const SITE = (process.env.SITE_URL || "https://charjino.ir").replace(/\/+$/, "");

const SHOPS = [
  { id: "telegram-stars", hub: "/gift-card/telegram-stars" },
  { id: "steam-wallet-tr", hub: "/gift-card/steam-wallet-tr" },
  { id: "xbox-tr", hub: "/gift-card/xbox-tr" },
  { id: "pubg-mobile", hub: "/shop/top-ups/pubg-mobile" },
];

async function fetchHtml(path) {
  const started = Date.now();
  const res = await fetch(`${FRONTEND}${path}`, { redirect: "manual", signal: AbortSignal.timeout(120000) });
  const html = await res.text();
  return { status: res.status, html, ms: Date.now() - started, location: res.headers.get("location") || "" };
}

async function fetchFollow(path, limit = 8) {
  let current = path;
  const chain = [];
  const seen = new Set();
  for (let i = 0; i < limit; i += 1) {
    if (seen.has(current)) break;
    seen.add(current);
    const page = await fetchHtml(current);
    const next = locationPath(page.location);
    chain.push({ path: current, status: page.status, location: next });
    if ([301, 302, 307, 308].includes(page.status) && next && next !== current) {
      current = next;
      continue;
    }
    return { ...page, path: current, chain };
  }
  return { status: 0, html: "", ms: 0, location: "", path: current, chain };
}

function attr(html, regex) {
  const match = html.match(regex);
  return match ? match[1].trim() : "";
}

function canonicalOf(html) {
  return attr(html, /<link rel="canonical" href="([^"]+)"/i);
}

function titleOf(html) {
  return attr(html, /<title>([^<]+)<\/title>/i);
}

function ogUrlOf(html) {
  return attr(html, /<meta property="og:url" content="([^"]+)"/i);
}

function productPriceOf(html) {
  return attr(html, /<meta property="product:price:amount" content="([^"]+)"/i);
}

function offerCount(html) {
  return (html.match(/"@type"\s*:\s*"Offer"/g) || []).length;
}

function variantPathsFromHub(html, hub) {
  const prefix = hub.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`href="(${prefix}/[a-z0-9]+(?:-[a-z0-9]+)*)"`, "gi");
  const found = new Set();
  let match = re.exec(html);
  while (match) {
    found.add(match[1]);
    match = re.exec(html);
  }
  return [...found];
}

function skuQuery(html) {
  const match = html.match(/[?&]sku=(\d+)/);
  return match ? match[1] : "";
}

function locationPath(location) {
  if (!location) return "";
  try {
    return new URL(location, SITE).pathname.replace(/\/+$/, "") || "";
  } catch {
    return String(location).split("?")[0].replace(/\/+$/, "");
  }
}

async function main() {
  const report = [];
  for (const shop of SHOPS) {
    const requested = await fetchHtml(shop.hub);
    const hubPage = await fetchFollow(shop.hub);
    const liveHub = hubPage.path || shop.hub;
    const paths = variantPathsFromHub(hubPage.html, liveHub);
    const skuId = skuQuery(hubPage.html);
    const skuPage = skuId ? await fetchHtml(`${liveHub}?sku=${skuId}`) : null;
    const missing = await fetchHtml(`${liveHub}/not-a-real-pack-xyz`);
    const variants = [];
    for (const path of paths) {
      const page = await fetchHtml(path);
      variants.push({
        path,
        status: page.status,
        ms: page.ms,
        canonical: canonicalOf(page.html),
        ogUrl: ogUrlOf(page.html),
        title: titleOf(page.html),
        price: productPriceOf(page.html),
        offers: offerCount(page.html),
      });
    }
    report.push({
      shop: shop.id,
      requestedHub: shop.hub,
      requestedStatus: requested.status,
      requestedLocation: locationPath(requested.location),
      hubChain: hubPage.chain,
      hub: liveHub,
      amountCount: paths.length,
      uniquePaths: new Set(paths).size,
      hubStatus: hubPage.status,
      hubCanonical: canonicalOf(hubPage.html),
      hubOg: ogUrlOf(hubPage.html),
      hubTitle: titleOf(hubPage.html),
      hubMs: hubPage.ms,
      skuStatus: skuPage?.status ?? null,
      skuCanonical: skuPage ? canonicalOf(skuPage.html) : "",
      skuRedirect: skuPage?.location || "",
      missingStatus: missing.status,
      variants,
    });
  }
  console.log(JSON.stringify(report, null, 2));
  const failed = [];
  for (const row of report) {
    const hubCanon = `${SITE}${row.hub}`;
    if (row.hubStatus !== 200) failed.push(`${row.shop} hub ${row.hubStatus}`);
    if (row.hubCanonical !== hubCanon) failed.push(`${row.shop} hub canonical ${row.hubCanonical}`);
    if (row.hubOg && row.hubOg !== hubCanon) failed.push(`${row.shop} hub og:url ${row.hubOg}`);
    if (row.skuStatus && row.skuStatus !== 200) failed.push(`${row.shop} ?sku= ${row.skuStatus}`);
    if (row.skuCanonical && row.skuCanonical !== hubCanon) failed.push(`${row.shop} ?sku= canonical ${row.skuCanonical}`);
    if (row.skuRedirect) failed.push(`${row.shop} ?sku= redirected ${row.skuRedirect}`);
    if (row.missingStatus !== 404) failed.push(`${row.shop} missing slug ${row.missingStatus}`);
    if (row.uniquePaths !== row.amountCount) failed.push(`${row.shop} duplicate variant paths`);
    if (row.amountCount < 1) failed.push(`${row.shop} too few variant links (${row.amountCount})`);
    const prices = new Set(row.variants.map((item) => item.price).filter(Boolean));
    const titles = new Set(row.variants.map((item) => item.title).filter(Boolean));
    for (const item of row.variants) {
      const want = `${SITE}${item.path}`;
      if (item.status !== 200) failed.push(`${item.path} ${item.status}`);
      if (item.canonical !== want) failed.push(`${item.path} canonical ${item.canonical}`);
      if (item.ogUrl && item.ogUrl !== want) failed.push(`${item.path} og:url ${item.ogUrl}`);
      if (item.offers !== 1) failed.push(`${item.path} offers ${item.offers}`);
      if (!item.title) failed.push(`${item.path} missing title`);
      if (!item.price) failed.push(`${item.path} missing price`);
    }
    if (row.variants.length > 1 && titles.size < 2) failed.push(`${row.shop} titles not unique`);
    if (row.variants.length > 1 && prices.size < 2) failed.push(`${row.shop} prices not unique`);
  }
  if (failed.length) {
    console.error("FAILED\n" + failed.join("\n"));
    process.exit(1);
  }
  console.error("OK");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
