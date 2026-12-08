/**
 * PlayStation Plus and Xbox Game Pass are their own shops, not a gift-card
 * region grid. Region Game Pass SKUs stay under `/gift-card/xbox-game-pass-{region}`.
 */

export function dedicatedSubscriptionHub(platform) {
  const id = String(platform || "").trim().toLowerCase();
  if (id === "playstation-plus" || id === "ps-plus") return "/playstation-plus";
  if (id === "xbox-game-pass") return "/xbox-game-pass";
  return "";
}

export function dedicatedSubscriptionPath(platform, variantSlug = "") {
  const hub = dedicatedSubscriptionHub(platform);
  if (!hub) return "";
  const slug = String(variantSlug || "").trim().toLowerCase();
  if (!slug) return hub;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return hub;
  return `${hub}/${slug}`;
}

export function giftCardPathToDedicatedShop(pathname) {
  const raw = String(pathname || "").split("?")[0].replace(/\/+$/, "") || "/";
  const parts = raw.split("/").filter(Boolean);
  if (parts[0] !== "gift-card" || parts.length < 2 || parts.length > 3) return "";
  return dedicatedSubscriptionPath(parts[1], parts[2] || "");
}
