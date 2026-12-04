/** Referral exclusion + Torob campaign. Keep in sync with GA_PRIVACY_BOOT. */

export const GA_IGNORED_REFERRERS = ["bpm.shaparak.ir", "sep.shaparak.ir", "shaparak.ir"];

export const TOROB_CAMPAIGN = {
  source: "torob",
  medium: "cpc",
  name: "torob",
};

export const TOROB_UTM_QUERY = "utm_source=torob&utm_medium=cpc&utm_campaign=torob";

export function referrerHostname(referrer) {
  try {
    return new URL(String(referrer || "")).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function isShaparakHost(host) {
  const hostname = String(host || "").toLowerCase();
  return hostname === "shaparak.ir" || hostname.endsWith(".shaparak.ir");
}

export function isIgnoredReferrerHost(host) {
  const hostname = String(host || "").toLowerCase();
  if (!hostname) return false;
  if (isShaparakHost(hostname)) return true;
  return GA_IGNORED_REFERRERS.includes(hostname);
}

export function isTorobHost(host) {
  const hostname = String(host || "").toLowerCase();
  return hostname === "torob.com" || hostname.endsWith(".torob.com");
}

export function hasTorobUtm(search) {
  return /(?:^|[?&])utm_source=torob(?:&|$)/i.test(String(search || ""));
}
