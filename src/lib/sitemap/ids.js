export const SITEMAP_KINDS = ["pages", "hubs", "blog", "catalog", "listings", "variants", "physical"];

export function sitemapFileId(kind, chunk = 1) {
  if (kind === "pages" || kind === "hubs" || kind === "blog") return kind;
  return chunk <= 1 ? kind : `${kind}-${chunk}`;
}

export function parseSitemapFileId(id) {
  const raw = String(id || "")
    .trim()
    .toLowerCase()
    .replace(/\.xml$/i, "");
  if (raw === "pages" || raw === "hubs" || raw === "blog") {
    return { kind: raw, chunk: 1 };
  }
  const match = /^(listings|catalog|variants|physical)(?:-(\d+))?$/.exec(raw);
  if (!match) return null;
  const chunk = match[2] ? Number.parseInt(match[2], 10) : 1;
  if (!Number.isFinite(chunk) || chunk < 1) return null;
  return { kind: match[1], chunk };
}

function chunkFileIds(kind, total, chunkSize) {
  const n = Math.max(1, Math.ceil(Math.max(0, total) / chunkSize));
  return Array.from({ length: n }, (_, index) => sitemapFileId(kind, index + 1));
}

export function listingFileIds(total, chunkSize) {
  return chunkFileIds("listings", total, chunkSize);
}

export function catalogFileIds(total, chunkSize) {
  return chunkFileIds("catalog", total, chunkSize);
}

export function variantFileIds(total, chunkSize) {
  return chunkFileIds("variants", total, chunkSize);
}

export function physicalFileIds(total, chunkSize) {
  return chunkFileIds("physical", total, chunkSize);
}
