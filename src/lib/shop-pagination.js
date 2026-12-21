export const SHOP_PAGE_SIZE = 20;

export function parseShopPage(value) {
  const page = Number.parseInt(String(value ?? "1"), 10);
  if (!Number.isFinite(page) || page < 1) return 1;
  return page;
}

export function shopPageHref(path, page, query = {}) {
  const base = String(path || "").split("?")[0] || "/";
  const params = new URLSearchParams();
  const q = typeof query.q === "string" ? query.q.trim() : "";
  if (q) params.set("q", q);
  if (query.keep && typeof query.keep === "object") {
    for (const [key, value] of Object.entries(query.keep)) {
      if (key === "page" || key === "q" || value == null || value === "") continue;
      if (Array.isArray(value)) {
        for (const item of value) {
          const text = String(item ?? "").trim();
          if (text) params.append(key, text);
        }
        continue;
      }
      params.set(key, String(value));
    }
  }
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export function shopPageWindow(current, totalPages, radius = 2) {
  const last = Math.max(1, Number(totalPages) || 1);
  const page = Math.min(Math.max(1, Number(current) || 1), last);
  const pages = [];
  const start = Math.max(1, page - radius);
  const end = Math.min(last, page + radius);
  if (start > 1) pages.push(1);
  if (start > 2) pages.push("…");
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (end < last - 1) pages.push("…");
  if (end < last) pages.push(last);
  return pages;
}
