import rows from "../data/legacy-redirects.json" with { type: "json" };

/** New posts are published at these slugs from the admin. Never redirect them. */
export const PROTECTED_PATHS = ["/blog/codm-redeem-code", "/blog/mobile-legends-best-heroes"];

/** Owner override: these render as brand hubs, even if an older row points at one region. */
export const BRAND_HUB_PATHS = [
  "/gift-card/steam",
  "/gift-card/xbox",
  "/gift-card/playstation",
  "/gift-card/google-play",
  "/gift-card/itunes",
  "/gift-card/app-store-itunes",
  "/gift-card/telegram",
];

const PROTECTED = new Set(PROTECTED_PATHS);
const BRAND_HUBS = new Set(BRAND_HUB_PATHS);

function decodeSegment(value) {
  let current = String(value || "");
  for (let i = 0; i < 3; i += 1) {
    try {
      const next = decodeURIComponent(current);
      if (next === current) break;
      current = next;
    } catch {
      break;
    }
  }
  return current;
}

export function normalizePath(pathname) {
  const raw = String(pathname || "").split("?")[0].trim();
  if (!raw) return "/";
  const withSlash = raw.startsWith("/") ? raw : `/${raw}`;
  const segments = withSlash.split("/").map((part) => decodeSegment(part));
  let path = segments.join("/") || "/";
  if (path.length > 1) path = path.replace(/\/+$/, "");
  return path || "/";
}

function queryKey(params) {
  const keys = [...params.keys()].filter((key) => params.get(key) != null);
  keys.sort();
  const search = new URLSearchParams();
  for (const key of keys) search.append(key, params.get(key));
  return search.toString();
}

function buildMap(list) {
  const map = new Map();
  for (const row of list) {
    const source = String(row?.source || "").trim();
    const action = String(row?.action || "").trim();
    const target = String(row?.target || "").trim();
    if (!source || (action !== "301" && action !== "410")) continue;
    const qIndex = source.indexOf("?");
    const path = normalizePath(qIndex === -1 ? source : source.slice(0, qIndex));
    if (PROTECTED.has(path)) continue;
    const query = qIndex === -1 ? "" : queryKey(new URLSearchParams(source.slice(qIndex + 1)));
    const key = query ? `${path}?${query}` : path;
    map.set(key, { action, target: action === "301" ? target : "" });
  }
  return map;
}

const REDIRECTS = buildMap(rows);

export function lookupLegacyRedirect(pathname, searchParams) {
  const path = normalizePath(pathname);
  if (PROTECTED.has(path) || BRAND_HUBS.has(path)) return null;
  const params = searchParams instanceof URLSearchParams ? searchParams : new URLSearchParams(searchParams || "");
  const query = queryKey(params);
  if (query) {
    const exact = REDIRECTS.get(`${path}?${query}`);
    if (exact) return exact;
    const onlyPage = [...params.keys()].every((key) => key === "page");
    if (onlyPage && params.get("page")) {
      const base = REDIRECTS.get(path);
      if (base?.action === "301") return base;
    }
    return null;
  }
  return REDIRECTS.get(path) || null;
}

export function isRetiredSitemapPath(pathname) {
  return Boolean(lookupLegacyRedirect(pathname, ""));
}

export function legacyRedirectCount() {
  return REDIRECTS.size;
}
