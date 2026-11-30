import { isGiftShopProduct, isTopupProduct, storefrontProductHref } from "./gift-card-shop";
import { pickTopupDisplayName, topupHubKeyFromProduct } from "./topup-hub";
import { toEnDigits } from "./fa-digits";

export const MEGA_OTHER_VERTICALS = ["Currency", "Accounts", "Top ups", "Items", "Boosting"];

function asRecord(value) {
  return value && typeof value === "object" ? value : {};
}

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function foldMegaText(value) {
  return toEnDigits(asString(value))
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/[أإآ]/g, "ا");
}

function compactText(value) {
  return foldMegaText(value).replace(/[\s\u200c\-_·]+/g, "");
}

export function matchesMegaQuery(game, query) {
  const q = foldMegaText(query);
  if (!q) return true;
  const rec = asRecord(game);
  const hay = foldMegaText(
    [
      rec.name,
      rec.nameEn,
      rec.title,
      rec.title_en,
      rec.titleEn,
      rec.hubKey,
      rec.tag,
      rec.gameTitle,
      rec.gameTitleFa,
      rec.searchText,
    ]
      .map(asString)
      .filter(Boolean)
      .join(" "),
  );
  if (!hay) return false;
  if (hay.includes(q)) return true;
  const compactHay = compactText(hay);
  const compactQ = compactText(q);
  return Boolean(compactQ && compactHay.includes(compactQ));
}

export function filterMegaGames(games, query) {
  return (Array.isArray(games) ? games : []).filter((game) => matchesMegaQuery(game, query));
}

export function filterTopupPacks(packs, query) {
  return (Array.isArray(packs) ? packs : []).filter((row) => {
    const rec = asRecord(row);
    return matchesMegaQuery(
      {
        name: rec.name || rec.label,
        nameEn: rec.nameEn,
        title: [rec.label, rec.sub].map(asString).filter(Boolean).join(" "),
        searchText: rec.searchText,
      },
      query,
    );
  });
}

function megaCardScore(row) {
  const href = asString(row.href);
  if (href.startsWith("/gift-card/") || href.startsWith("/shop/top-ups/")) return 0;
  if (/-accounts(?:\/|$)/.test(href) || /-items(?:\/|$)/.test(href) || /-currency(?:\/|$)/.test(href)) return 2;
  return 1;
}

export function uniqueMegaGames(rows) {
  const winners = new Map();
  const order = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    const rec = asRecord(row);
    const name = asString(rec.name);
    if (!name) continue;
    const next = {
      name,
      nameEn: asString(rec.nameEn),
      img: asString(rec.img) || asString(rec.icon) || asString(rec.thumbnail),
      href: asString(rec.href),
      category: asString(rec.category),
    };
    const key = compactText(name) || `${next.href}|${name}|${next.category}`;
    const current = winners.get(key);
    if (!current) {
      winners.set(key, next);
      order.push(key);
      continue;
    }
    if (megaCardScore(next) < megaCardScore(current)) {
      winners.set(key, { ...next, img: next.img || current.img });
    } else if (!current.img && next.img) {
      current.img = next.img;
    }
  }
  return order.map((key) => winners.get(key)).filter(Boolean);
}

export function collectOtherMegaHits(query, peek, labels) {
  const rows = [];
  for (const key of MEGA_OTHER_VERTICALS) {
    const data = typeof peek === "function" ? peek(key) : null;
    const category = asString(labels?.[key]) || key;
    for (const game of filterMegaGames(data?.all, query)) {
      rows.push({
        name: game.name,
        nameEn: game.nameEn,
        img: game.img || game.icon || "",
        href: game.href || "",
        category,
      });
    }
  }
  return uniqueMegaGames(rows);
}

function categoryLabel(item, labels) {
  const rec = asRecord(item);
  const slug = asString(rec.product_type || rec.group).toLowerCase();
  const text = `${asString(rec.categoryName)} ${asString(rec.group)}`;
  if (slug === "gift-card" || slug === "gift_card") return labels.giftCards;
  if (slug === "game-topup" || slug === "call-of-duty-mobile" || slug === "free-fire") return labels.topUps;
  if (slug === "game-keys") return labels.games;
  if (slug === "steam-wallet" || slug === "steam-gifts") return labels.currency;
  if (/گیفت|gift\s*-?\s*card/i.test(text)) return labels.giftCards;
  if (/شارژ|top\s*-?\s*up/i.test(text)) return labels.topUps;
  if (/ارز|currency|wallet|کلید/i.test(text)) return labels.currency;
  if (/آیتم|item/i.test(text)) return labels.items;
  if (/بوست|boost/i.test(text)) return labels.boosting;
  if (/اکانت|account/i.test(text)) return labels.accounts;
  return asString(rec.categoryName) || asString(rec.group) || labels.accounts;
}

function categoryFromHref(href, labels) {
  if (href.startsWith("/gift-card/") || href.startsWith("/shop/gift-cards") || href.includes("/playstation-plus") || href.includes("/xbox-game-pass")) {
    return labels.giftCards;
  }
  if (href.startsWith("/shop/top-ups")) return labels.topUps;
  if (href.includes("/game-keys") || href.startsWith("/shop/games")) return labels.games;
  if (href.includes("steam-wallet") || href.includes("steam-gifts") || href.startsWith("/shop/currency")) return labels.currency;
  if (href.startsWith("/shop/accounts")) return labels.accounts;
  if (href.startsWith("/shop/items")) return labels.items;
  if (href.startsWith("/shop/boosting")) return labels.boosting;
  return "";
}

export function mapSmartSearchItems(items, labels) {
  const rows = [];
  for (const item of Array.isArray(items) ? items : []) {
    const rec = asRecord(item);
    const type = asString(rec.result_type) || "product";
    const name = asString(rec.title) || asString(rec.name);
    const href = asString(rec.href);
    if (!name || !href) continue;
    const fromHref = categoryFromHref(href, labels);
    const category =
      type === "category" || type === "group" ? "" : fromHref || categoryLabel(rec, labels);
    rows.push({
      name,
      nameEn: [rec.title_en, rec.titleEn, rec.name_en, rec.name, rec.title].map(asString).filter(Boolean).join(" "),
      img: asString(rec.thumbnail) || asString(rec.image) || asString(rec.icon),
      href,
      category,
    });
  }
  return uniqueMegaGames(rows);
}

function searchItemToGame(item, category) {
  const rec = asRecord(item);
  const href = storefrontProductHref(rec) || asString(rec.href);
  const topupHref = isTopupProduct(rec) ? href : "";
  const hub = topupHref ? topupHubKeyFromProduct(rec) : "";
  const name = hub
    ? pickTopupDisplayName({
        hubKey: hub,
        hubTitle: "",
        nameEn: asString(rec.titleEn) || asString(rec.title_en) || asString(rec.name_en),
        faTitle: asString(rec.title) || asString(rec.name),
      })
    : asString(rec.title) || asString(rec.name);
  return {
    name,
    nameEn: [rec.title_en, rec.titleEn, rec.name_en, rec.title, rec.name, hub].map(asString).filter(Boolean).join(" "),
    img: asString(rec.thumbnail) || asString(rec.image),
    href,
    category,
  };
}

export function partitionSearchItems(items, labels) {
  const gift = [];
  const other = [];
  for (const item of Array.isArray(items) ? items : []) {
    const rec = asRecord(item);
    if (asString(rec.result_type) && rec.result_type !== "product") continue;
    if (isGiftShopProduct(rec)) gift.push(searchItemToGame(rec, labels.giftCards));
    else other.push(searchItemToGame(rec, categoryLabel(rec, labels)));
  }
  return { gift: uniqueMegaGames(gift), other: uniqueMegaGames(other) };
}
