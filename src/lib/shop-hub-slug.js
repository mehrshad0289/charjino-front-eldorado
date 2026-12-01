import { topupHubKey } from "./topup-hub";

const CLEAN_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function shopHubSlug(value) {
  const raw = asString(value);
  if (!raw) return "";
  if (/^\d+$/.test(raw)) return raw;
  if (CLEAN_SLUG.test(raw)) return raw;
  const mapped = topupHubKey(raw);
  if (mapped) return mapped;
  return raw
    .replace(/[:'’]+/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}
