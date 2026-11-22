const GA_ID_PATTERN = /^G-[A-Z0-9]+$/;
const CONTENTSQUARE_TAG_PATTERN = /^[a-f0-9]{13}$/i;

/** Public measurement IDs from the previous storefront. Not secrets. */
export const CHARJINO_GA_MEASUREMENT_ID = "G-W90H63PDCT";
export const CHARJINO_CONTENTSQUARE_TAG_ID = "2fdb1ac96e1e9";

export function googleAnalyticsId() {
  const fromEnv = String(process.env.NEXT_PUBLIC_GA_ID || "").trim();
  if (GA_ID_PATTERN.test(fromEnv)) return fromEnv;
  if (process.env.NODE_ENV === "production") return CHARJINO_GA_MEASUREMENT_ID;
  return null;
}

export function contentsquareTagId() {
  const fromEnv = String(process.env.NEXT_PUBLIC_CONTENTSQUARE_TAG_ID || "").trim();
  if (CONTENTSQUARE_TAG_PATTERN.test(fromEnv)) return fromEnv.toLowerCase();
  if (process.env.NODE_ENV === "production") return CHARJINO_CONTENTSQUARE_TAG_ID;
  return null;
}
