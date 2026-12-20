import { isGiftShopProduct, isTopupProduct, storefrontProductHref } from "./gift-card-shop";
import { searchHubTitle } from "./catalog-region";
import {
  canonicalTopupHrefKey,
  hubRegionCode,
  pickTopupDisplayName,
  topupHubKeyFromProduct,
  topupShopHref,
} from "./topup-hub";
import { toEnDigits } from "./fa-digits";

export const MEGA_OTHER_VERTICALS = ["Currency", "Accounts", "Top ups", "Items", "Boosting", "Gift cards", "Games"];

export const ALL_MEGA_VERTICALS = [
  "Gift cards",
  "Top ups",
  "Accounts",
  "Items",
  "Currency",
  "Games",
  "Boosting",
];

const SEARCH_ALIAS_GROUPS = [
  ["spotify", "اسپاتیفای"],
  ["roblox", "روبلاکس", "robux"],
  ["steam", "استیم"],
  ["xbox", "ایکس باکس", "ایکس‌باکس"],
  ["playstation", "psn", "پلی استیشن", "پلی‌استیشن"],
  ["nintendo", "نینتندو"],
  ["pubg", "pubg mobile", "پابجی", "پی یو بی جی", "پی‌یو‌بی‌جی"],
  ["telegram", "تلگرام"],
  ["itunes", "اپل", "اپ استور", "apple"],
  ["google play", "googleplay", "گوگل پلی", "گوگل‌پلی"],
  ["netflix", "نتفلیکس"],
  ["minecraft", "ماینکرافت", "ماینکرفت"],
  ["fortnite", "فورتنایت"],
  ["mobile legends", "mlbb", "موبایل لجندز", "موبایل لجند"],
  ["genshin", "genshin impact", "گنشین", "گنشین ایمپکت"],
  ["valorant", "ولورانت", "ولورنت"],
  ["discord", "دیسکورد"],
  ["love and deepspace", "لاو اند دیپ", "لاو اند دیپسپس", "لاو اند دیپ اسپیس"],
  ["wild rift", "wildrift", "وایلد ریفت", "وایلدریفت"],
];

const CLOSED_COMPACTS = new Set();
for (const group of SEARCH_ALIAS_GROUPS) {
  for (const alias of group) {
    const compact = compactText(alias);
    if (compact) CLOSED_COMPACTS.add(compact);
  }
}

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

function tokenize(value) {
  const seen = new Set();
  const all = [];
  const long = [];
  for (const part of foldMegaText(value).split(/\s+/).filter(Boolean)) {
    if (seen.has(part)) continue;
    seen.add(part);
    all.push(part);
    if (part.length >= 2) long.push(part);
  }
  return long.length > 0 ? long : all;
}

function wordContains(hay, token) {
  if (!token) return false;
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u").test(hay);
}

function wordStarts(hay, token) {
  if (!token) return false;
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}`, "u").test(hay);
}

function isClosedToken(token) {
  return CLOSED_COMPACTS.has(compactText(token));
}

function groupHitsQuery(group, foldedQ, compactQ) {
  return group.some((alias) => {
    const folded = foldMegaText(alias);
    const compact = compactText(alias);
    if (folded === foldedQ || (compact && compact === compactQ)) return true;
    return Boolean(compactQ && compact && compact.startsWith(compactQ));
  });
}

export function expandQueryVariants(query) {
  const folded = foldMegaText(query);
  if (!folded) return [];
  const compactQ = compactText(folded);
  const out = new Set([folded]);
  for (const group of SEARCH_ALIAS_GROUPS) {
    if (!groupHitsQuery(group, folded, compactQ)) continue;
    for (const alias of group) {
      const next = foldMegaText(alias);
      if (next) out.add(next);
    }
  }
  return [...out];
}

function haystackOf(game) {
  const rec = asRecord(game);
  return foldMegaText(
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
}

function tokenInHay(hay, token) {
  if (wordContains(hay, token)) return true;
  if (isClosedToken(token)) return false;
  return wordStarts(hay, token);
}

function variantMatches(hay, compactHay, variant) {
  const folded = foldMegaText(variant);
  if (!folded) return false;
  const compactV = compactText(folded);
  const tokens = tokenize(folded);
  if (compactV && compactHay.startsWith(compactV)) return true;
  if (tokens.length > 0 && tokens.every((token) => tokenInHay(hay, token))) return true;
  if (compactV.length >= 3 && !CLOSED_COMPACTS.has(compactV) && compactHay.includes(compactV)) return true;
  return false;
}

export function matchesMegaQuery(game, query) {
  const q = foldMegaText(query);
  if (!q) return true;
  const hay = haystackOf(game);
  if (!hay) return false;
  const compactHay = compactText(hay);
  return expandQueryVariants(query).some((variant) => variantMatches(hay, compactHay, variant));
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

function hasPersian(value) {
  return /[\u0600-\u06FF]/.test(asString(value));
}

function megaCardScore(row) {
  const href = asString(row.href);
  if (href.startsWith("/gift-card/") || href.startsWith("/shop/top-ups/")) return 0;
  if (/-accounts(?:\/|$)/.test(href) || /-items(?:\/|$)/.test(href) || /-currency(?:\/|$)/.test(href)) return 2;
  return 1;
}

function rowKey(row) {
  const rawHref = asString(row.href);
  const href = rawHref.startsWith("/physical/p/") ? rawHref : rawHref.split("?")[0];
  const category = asString(row.category);
  if (href) return `h:${href}|${category}`;
  return `n:${compactText(row.name)}|${category}`;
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
      searchText: asString(rec.searchText),
      hubKey: asString(rec.hubKey),
      tag: asString(rec.tag),
    };
    const key = rowKey(next);
    const current = winners.get(key);
    if (!current) {
      winners.set(key, next);
      order.push(key);
      continue;
    }
    if (megaCardScore(next) < megaCardScore(current)) {
      winners.set(key, { ...next, img: next.img || current.img });
    } else if (megaCardScore(next) === megaCardScore(current) && hasPersian(next.name) && !hasPersian(current.name)) {
      winners.set(key, { ...current, name: next.name, nameEn: next.nameEn || current.nameEn, img: current.img || next.img });
    } else if (!current.img && next.img) {
      current.img = next.img;
    }
  }
  return order.map((key) => winners.get(key)).filter(Boolean);
}

export function rankMegaHits(rows, query) {
  const compactQ = compactText(query);
  const foldedQ = foldMegaText(query);
  const variantCompacts = new Set(expandQueryVariants(query).map(compactText).filter(Boolean));
  const short = foldedQ.length > 0 && foldedQ.length <= 2;
  const scored = (Array.isArray(rows) ? rows : []).map((row, index) => {
    const rec = asRecord(row);
    const name = foldMegaText(rec.name);
    const nameEn = foldMegaText(rec.nameEn);
    const compactN = compactText(rec.name);
    const compactEn = compactText(rec.nameEn);
    let score = 0;
    if (compactQ && (compactN === compactQ || compactEn === compactQ)) score += 120;
    else if (variantCompacts.has(compactN) || variantCompacts.has(compactEn)) score += 110;
    else if (compactQ && (compactN.startsWith(compactQ) || compactEn.startsWith(compactQ))) score += 70;
    if (foldedQ && (name.startsWith(foldedQ) || nameEn.startsWith(foldedQ))) score += 40;
    else if (foldedQ && (wordStarts(name, foldedQ) || wordStarts(nameEn, foldedQ))) score += 35;
    if (foldedQ && (wordContains(name, foldedQ) || wordContains(nameEn, foldedQ))) score += 20;
    if (matchesMegaQuery(rec, query)) score += 10;
    if (short && megaCardScore(rec) === 0) score += 50;
    return { row: rec, score, index };
  });
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.map((item) => item.row);
}

export function flattenMegaCatalog(megasByKey, labels) {
  const rows = [];
  for (const key of ALL_MEGA_VERTICALS) {
    const mega = megasByKey?.[key];
    const category = asString(labels?.[key]) || key;
    for (const game of Array.isArray(mega?.all) ? mega.all : []) {
      const rec = asRecord(game);
      const name = asString(rec.name);
      const href = asString(rec.href);
      if (!name || !href) continue;
      rows.push({
        name,
        nameEn: asString(rec.nameEn),
        img: asString(rec.img) || asString(rec.icon),
        href,
        category,
        searchText: asString(rec.searchText),
        hubKey: asString(rec.hubKey),
        tag: asString(rec.tag),
      });
    }
  }
  return rows;
}

export function collectGlobalMegaHits(query, peek, labels) {
  const megas = {};
  for (const key of ALL_MEGA_VERTICALS) {
    megas[key] = typeof peek === "function" ? peek(key) : null;
  }
  return rankMegaHits(uniqueMegaGames(filterMegaGames(flattenMegaCatalog(megas, labels), query)), query);
}

export function collectOtherMegaHits(query, peek, labels, exceptKey = "") {
  const rows = [];
  for (const key of ALL_MEGA_VERTICALS) {
    if (exceptKey && key === exceptKey) continue;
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
  return rankMegaHits(uniqueMegaGames(rows), query);
}

function categoryLabel(item, labels) {
  const rec = asRecord(item);
  const slug = asString(rec.product_type || rec.group).toLowerCase();
  const text = `${asString(rec.categoryName)} ${asString(rec.group)}`;
  if (slug === "physical" || /کنسول/.test(text)) return labels.physicalProducts || "کنسول بازی";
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

function hubKeyFromHref(href) {
  const path = asString(href);
  const gift = path.match(/\/gift-card\/([^/?#]+)/);
  if (gift) return decodeURIComponent(gift[1]);
  const top = path.match(/\/shop\/top-ups\/([^/?#]+)/);
  if (top) return decodeURIComponent(top[1]);
  if (path.includes("playstation-plus")) return "playstation-plus";
  if (path.includes("xbox-game-pass")) return "xbox-game-pass";
  return "";
}

function categoryFromHref(href, labels) {
  if (href.startsWith("/physical/") || href === "/physical") {
    return labels.physicalProducts || "کنسول بازی";
  }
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

export function mapSmartSearchItems(items, labels, query = "") {
  const rows = [];
  for (const item of Array.isArray(items) ? items : []) {
    const rec = asRecord(item);
    const type = asString(rec.result_type) || "product";
    let href = asString(rec.href);
    const rawName = asString(rec.title) || asString(rec.name);
    if (!rawName || !href) continue;
    const fromHref = categoryFromHref(href, labels);
    const category =
      type === "category" || type === "group" ? "" : fromHref || categoryLabel(rec, labels);
    let hubKey = hubKeyFromHref(href) || asString(rec.platform);
    if (fromHref === labels.topUps) {
      hubKey = canonicalTopupHrefKey(hubKey) || hubKey;
      href = topupShopHref(hubKey) || href;
    }
    const region = fromHref === labels.giftCards ? asString(rec.region) || hubRegionCode(hubKey) : "";
    const giftOrTopup = fromHref === labels.giftCards || fromHref === labels.topUps;
    const name = giftOrTopup
      ? searchHubTitle({
          title: rawName,
          titleEn: asString(rec.title_en) || asString(rec.titleEn) || asString(rec.name_en),
          hubKey,
          region,
        }) || rawName
      : rawName;
    rows.push({
      name,
      nameEn: [rec.title_en, rec.titleEn, rec.name_en, rec.name, rec.title, hubKey, region].map(asString).filter(Boolean).join(" "),
      img: asString(rec.thumbnail) || asString(rec.image) || asString(rec.icon),
      href,
      category,
    });
  }
  return rankMegaHits(uniqueMegaGames(rows), query);
}

function searchItemToGame(item, category) {
  const rec = asRecord(item);
  const topup = isTopupProduct(rec);
  const hub = topup
    ? canonicalTopupHrefKey(topupHubKeyFromProduct(rec))
    : hubKeyFromHref(storefrontProductHref(rec) || asString(rec.href));
  const href = topup && hub ? topupShopHref(hub) : storefrontProductHref(rec) || asString(rec.href);
  const region = topup ? "" : asString(rec.region) || hubRegionCode(hub);
  const rawName = asString(rec.title) || asString(rec.name);
  const name = hub
    ? searchHubTitle({
        title: rawName,
        titleEn: asString(rec.titleEn) || asString(rec.title_en) || asString(rec.name_en),
        hubKey: hub,
        region,
      }) ||
      pickTopupDisplayName({
        hubKey: hub,
        hubTitle: "",
        nameEn: asString(rec.titleEn) || asString(rec.title_en) || asString(rec.name_en),
        faTitle: rawName,
      })
    : rawName;
  return {
    name,
    nameEn: [rec.title_en, rec.titleEn, rec.name_en, rec.title, rec.name, hub, region].map(asString).filter(Boolean).join(" "),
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
