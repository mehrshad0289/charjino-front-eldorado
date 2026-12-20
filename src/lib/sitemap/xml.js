import { absoluteUrl } from "../site";

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function sitemapLastmod(value) {
  if (!value || !String(value).trim()) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString().slice(0, 10);
}

/** Physical identity is `/physical/p/{slug}?v={id}` — never `?sku=`. */
export function isPhysicalVariationSitemapPath(href) {
  const raw = String(href || "").trim();
  if (!raw) return false;
  try {
    const url = /^https?:\/\//i.test(raw) ? new URL(raw) : new URL(raw, "https://charjino.ir");
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const parts = path.split("/").filter(Boolean);
    if (parts.length !== 3 || parts[0] !== "physical" || parts[1] !== "p") return false;
    const slug = parts[2];
    if (!slug || /^\d+$/.test(slug)) return false;
    const keys = [...url.searchParams.keys()];
    if (keys.length !== 1 || keys[0] !== "v") return false;
    if (url.searchParams.has("sku")) return false;
    const id = Number(url.searchParams.get("v"));
    return Number.isInteger(id) && id > 0;
  } catch {
    return false;
  }
}

export function sitemapPathKey(href) {
  const raw = String(href || "").trim();
  if (!raw) return "";
  if (isPhysicalVariationSitemapPath(raw)) {
    try {
      const url = /^https?:\/\//i.test(raw) ? new URL(raw) : new URL(raw, "https://charjino.ir");
      const path = url.pathname.replace(/\/+$/, "") || "/";
      return `${path}?v=${encodeURIComponent(String(url.searchParams.get("v")))}`;
    } catch {
      return "";
    }
  }
  return raw.split("?")[0].trim();
}

export function isSitemapIndexablePath(pathname) {
  const path = String(pathname || "").split("?")[0].trim();
  if (!path.startsWith("/")) return false;
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    /* keep encoded */
  }
  if (/\s/.test(decoded)) return false;
  const segments = decoded.replace(/\/+$/, "").split("/").filter(Boolean);
  let catalogHandle = segments[1] || "";
  if (segments[0] === "catalog" && segments.length === 2 && /^\d+$/.test(catalogHandle)) {
    return false;
  }
  if (segments[0] === "shop" && segments.length >= 3 && /^\d+$/.test(segments[2])) {
    return false;
  }
  if (segments.includes("l") && segments.some((part) => /^\d+$/.test(part))) {
    return false;
  }
  if (
    decoded.startsWith("/dashboard") ||
    decoded.startsWith("/login") ||
    decoded.startsWith("/checkout") ||
    decoded.startsWith("/payments") ||
    decoded.startsWith("/orders") ||
    decoded.startsWith("/verify") ||
    decoded.startsWith("/api/") ||
    decoded.startsWith("/pagelist") ||
    decoded.startsWith("/sell") ||
    decoded.startsWith("/physical/cart") ||
    decoded.startsWith("/physical/checkout")
  ) {
    return false;
  }
  return true;
}

function isSitemapIndexableLoc(loc) {
  try {
    const url = new URL(loc);
    if (url.search) return isPhysicalVariationSitemapPath(`${url.pathname}${url.search}`);
    return isSitemapIndexablePath(url.pathname.replace(/\/+$/, "") || "/");
  } catch {
    return false;
  }
}

export function urlsetXml(urls) {
  const body = urls
    .filter((url) => isSitemapIndexableLoc(url.loc))
    .map((url) => {
      const lastmod = url.lastmod ? `\n    <lastmod>${escapeXml(url.lastmod)}</lastmod>` : "";
      return `  <url>\n    <loc>${escapeXml(url.loc)}</loc>${lastmod}\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function sitemapIndexXml(entries) {
  const body = entries
    .map((entry) => {
      const loc = typeof entry === "string" ? entry : entry.loc;
      const lastmod = typeof entry === "string" ? undefined : entry.lastmod;
      const lastmodXml = lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : "";
      return `  <sitemap>\n    <loc>${escapeXml(loc)}</loc>${lastmodXml}\n  </sitemap>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

export function chunkPublicUrl(id) {
  const raw = String(id || "");
  if (raw === "variants" || raw.startsWith("variants-")) {
    return absoluteUrl(`/sitemap-${raw}.xml`);
  }
  return absoluteUrl(`/sitemap/${raw}.xml`);
}
