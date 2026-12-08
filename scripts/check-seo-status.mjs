import assert from "node:assert/strict";
import { BRAND_HUB_PATHS, lookupLegacyRedirect, PROTECTED_PATHS } from "../src/lib/legacy-redirects.mjs";
import rows from "../src/data/legacy-redirects.json" with { type: "json" };

function searchParams(source) {
  const q = source.indexOf("?");
  return new URLSearchParams(q === -1 ? "" : source.slice(q + 1));
}

function pathOf(source) {
  const q = source.indexOf("?");
  return q === -1 ? source : source.slice(0, q);
}

let failed = 0;
function check(name, ok, detail = "") {
  if (ok) {
    console.log(`ok  ${name}`);
    return;
  }
  failed += 1;
  console.error(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
}

const brandHubs = new Set(BRAND_HUB_PATHS);

for (const row of rows) {
  if (!row.source.includes("?") && brandHubs.has(pathOf(row.source))) {
    check(`brand hub stays ${row.source}`, lookupLegacyRedirect(pathOf(row.source), "") === null);
    continue;
  }
  const match = lookupLegacyRedirect(pathOf(row.source), searchParams(row.source));
  const targetOk = row.action === "410" || match?.target === row.target;
  check(
    `map ${row.action} ${row.source}`,
    match?.action === row.action && targetOk,
    match ? JSON.stringify(match) : "no match",
  );
}

for (const path of PROTECTED_PATHS) {
  check(`protected ${path}`, lookupLegacyRedirect(path, "") === null);
}

check(
  "page query falls back to the path target",
  lookupLegacyRedirect("/catalog/category", new URLSearchParams("page=999"))?.target === "/",
);
check(
  "category query stays specific",
  lookupLegacyRedirect("/catalog/category", new URLSearchParams("category=game-keys"))?.target === "/shop/games/pc",
);

const sample = [
  ...rows.filter((row) => row.action === "301").slice(0, 16),
  ...rows.filter((row) => row.action === "410"),
].slice(0, 20);

const base = process.env.BASE_URL?.replace(/\/+$/, "");
if (base) {
  async function hit(source) {
    const response = await fetch(`${base}${source}`, { redirect: "manual" });
    return { status: response.status, location: response.headers.get("location") || "" };
  }
  for (const row of sample) {
    const response = await hit(row.source);
    if (row.action === "410") {
      check(`http 410 ${row.source}`, response.status === 410, `status ${response.status}`);
      continue;
    }
    const locationPath = response.location.replace(/^https?:\/\/[^/]+/i, "") || response.location;
    check(
      `http 301 ${row.source}`,
      response.status === 301 && locationPath === row.target,
      `status ${response.status} location ${response.location}`,
    );
  }
  for (const path of PROTECTED_PATHS) {
    const response = await hit(path);
    check(
      `http protected ${path}`,
      response.status !== 301 && response.status !== 308 && response.status !== 410,
      `status ${response.status} location ${response.location}`,
    );
  }
  const missing = await hit("/catalog/this-handle-does-not-exist-seo-check");
  check("http unknown catalog slug is 404", missing.status === 404, `status ${missing.status}`);
  const blogMissing = await hit("/blog/this-category-does-not-exist-seo/this-post-does-not-exist-seo");
  check("http unknown blog slug is 404", blogMissing.status === 404, `status ${blogMissing.status}`);
  const shopMissing = await hit("/shop/accounts/this-hub-does-not-exist-seo-check");
  check("http unknown shop hub is 404", shopMissing.status === 404, `status ${shopMissing.status}`);
  const giftMissing = await hit("/gift-card/this-card-does-not-exist-seo-check");
  check("http unknown gift card is 404", giftMissing.status === 404, `status ${giftMissing.status}`);
  for (const path of ["/gift-card/steam", "/gift-card/xbox", "/gift-card/playstation", "/gift-card/google-play", "/gift-card/itunes", "/gift-card/telegram"]) {
    const response = await fetch(`${base}${path}`, { redirect: "manual" });
    const html = await response.text();
    const canonical = html.match(/rel="canonical" href="([^"]+)"/);
    check(
      `http brand hub ${path}`,
      response.status === 200 && canonical?.[1]?.endsWith(path),
      `status ${response.status} canonical ${canonical?.[1] || ""}`,
    );
  }
  const plus = await fetch(`${base}/playstation-plus`, { redirect: "manual" });
  const plusHtml = await plus.text();
  const plusCanonical = plusHtml.match(/rel="canonical" href="([^"]+)"/);
  check(
    "http playstation-plus hub",
    plus.status === 200 && plusCanonical?.[1]?.endsWith("/playstation-plus"),
    `status ${plus.status} canonical ${plusCanonical?.[1] || plus.headers.get("location") || ""}`,
  );
  const boosting = await hit("/shop/boosting");
  check("http boosting 404", boosting.status === 404, `status ${boosting.status}`);
  const article = await fetch(`${base}/blog/call-of-duty-mobile/codm-redeem-code`);
  const articleHtml = await article.text();
  check(
    "http blog cover image",
    article.status === 200 && /<img[^>]*alt="[^"]+"/.test(articleHtml) && articleHtml.includes("/storage/blog/"),
    `status ${article.status}`,
  );
} else {
  console.log(`lookup sample ready (${sample.length} rows); set BASE_URL to check HTTP`);
}

assert.equal(sample.length, 20);
if (failed) {
  console.error(`${failed} check(s) failed`);
  process.exit(1);
}
console.log(`passed ${rows.length} redirect rows${base ? " and HTTP sample" : ""}`);
