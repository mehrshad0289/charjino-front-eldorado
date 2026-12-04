import { irrFromToman } from "./price";

export const GA_CURRENCY = "IRR";

function ensureGtag() {
  if (typeof window === "undefined") return null;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }
  return window.gtag;
}

export function gaEvent(name, params) {
  const gtag = ensureGtag();
  if (!gtag) return;
  gtag("event", name, params);
}

export function commerceItem({ item_id, item_name, item_category, priceToman, quantity = 1 }) {
  const id = String(item_id ?? "").trim();
  if (!id) return null;
  const qty = Math.max(1, Math.trunc(Number(quantity) || 1));
  const row = {
    item_id: id,
    item_name: String(item_name || "محصول").slice(0, 100),
    price: irrFromToman(priceToman),
    quantity: qty,
  };
  const category = String(item_category || "").trim();
  if (category) row.item_category = category.slice(0, 100);
  return row;
}

export function catalogAmountItem(selected, item_category) {
  if (!selected?.skuId) return null;
  return commerceItem({
    item_id: selected.skuId,
    item_name: selected.label || selected.name || "محصول",
    item_category,
    priceToman: selected.priceToman,
    quantity: 1,
  });
}

function itemsValue(items) {
  return (Array.isArray(items) ? items : []).reduce((sum, item) => {
    const price = Number(item?.price) || 0;
    const qty = Number(item?.quantity) || 1;
    return sum + price * qty;
  }, 0);
}

export function trackViewItem(item) {
  if (!item?.item_id) return;
  gaEvent("view_item", {
    currency: GA_CURRENCY,
    value: itemsValue([item]),
    items: [item],
  });
}

export function trackAddToCart(item) {
  if (!item?.item_id) return;
  gaEvent("add_to_cart", {
    currency: GA_CURRENCY,
    value: itemsValue([item]),
    items: [item],
  });
}

export function trackBeginCheckout({ items, valueToman, coupon } = {}) {
  const list = (Array.isArray(items) ? items : []).filter((row) => row?.item_id);
  if (!list.length) return;
  const payload = {
    currency: GA_CURRENCY,
    value: irrFromToman(valueToman) || itemsValue(list),
    items: list,
  };
  const code = String(coupon || "").trim();
  if (code) payload.coupon = code;
  gaEvent("begin_checkout", payload);
}

export function trackPurchase({ transaction_id, items, valueToman, coupon } = {}) {
  const id = String(transaction_id || "").trim();
  if (!id) return;
  const key = `charjino.ga.purchase.${id}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // Private mode still sends; GA4 dedupes by transaction_id when it can.
  }
  const list = (Array.isArray(items) ? items : []).filter((row) => row?.item_id);
  const payload = {
    transaction_id: id,
    currency: GA_CURRENCY,
    value: irrFromToman(valueToman) || itemsValue(list),
  };
  const code = String(coupon || "").trim();
  if (code) payload.coupon = code;
  if (list.length) payload.items = list;
  gaEvent("purchase", payload);
}

export function categoryFromShopPath(path) {
  const href = String(path || "");
  if (href.startsWith("/gift-card")) return "giftcard";
  if (href.includes("top-up")) return "topup";
  if (href.includes("playstation-plus") || href.includes("xbox-game-pass")) return "subscription";
  if (href.startsWith("/catalog") || href.includes("/shop/games")) return "gamekey";
  if (href.includes("/shop/currency")) return "currency";
  if (href.includes("/shop/items")) return "items";
  if (href.includes("/shop/accounts")) return "accounts";
  if (href.startsWith("/physical")) return "physical";
  return "catalog";
}
