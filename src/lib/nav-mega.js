import { serverFetch } from "./server-fetcher";
import { apiPaths } from "./api-paths";
import {
  derivedGiftPlatform,
  giftCardPathKey,
  giftHubPlatform,
  giftShopGroupKey,
  giftShopHrefFromProduct,
  isTelegramDirectProduct,
  shopTopupHrefFromProduct,
  storefrontProductHref,
} from "./gift-card-shop";
import { preferFaTitle, searchHubTitle } from "./catalog-region";
import { gameCoverUrl, hubCardsFromCategory, loadStoreCategory } from "./store-engine";
import { EFOOTBALL_ACCOUNTS_HUB, isEfootballMarketName } from "./shop-hub-slug";
import {
  canonicalTopupHrefKey,
  cleanTopupGameTitle,
  hubRegionCode,
  humanizeTopupHub,
  joinTopupSearchText,
  pickTopupDisplayName,
  topupHubKey,
  topupHubKeyFromProduct,
  topupShopHref,
} from "./topup-hub";
import { ALL_GAMES, POPULAR_GAMES, RECENTLY_VIEWED_GAMES } from "../components/eldorado/data/referenceData";
import { CONSOLE_PLATFORMS } from "./console-games";
import { cleanPublicLabel } from "./public-label";
import {
  SHOP_ACCOUNTS_HREF,
  SHOP_BOOSTING_HREF,
  SHOP_CURRENCY_HREF,
  SHOP_GAMES_HREF,
  SHOP_GIFT_CARDS_HREF,
  SHOP_ITEMS_HREF,
  SHOP_PHYSICAL_HREF,
  SHOP_TOPUPS_HREF,
} from "../components/eldorado/data/faCopy";

export const NAV_VERTICALS = {
  Currency: { source: "market", offer: "Currency", landing: SHOP_CURRENCY_HREF, shopKey: "currency" },
  Accounts: { source: "market", offer: "Account", landing: SHOP_ACCOUNTS_HREF, shopKey: "accounts" },
  "Top ups": { source: "catalog", slug: "game-topup", landing: SHOP_TOPUPS_HREF, shopKey: "top-ups" },
  Items: { source: "market", offer: "CustomItem", landing: SHOP_ITEMS_HREF, promo: true, shopKey: "items" },
  Boosting: { source: "market", offer: "RequestedBoosting", landing: SHOP_BOOSTING_HREF, shopKey: "boosting" },
  "Gift cards": { source: "catalog", slug: "gift-card", landing: SHOP_GIFT_CARDS_HREF, shopKey: "gift-cards" },
  Games: { source: "store", landing: SHOP_GAMES_HREF, shopKey: "games" },
  Physical: { source: "physical", landing: SHOP_PHYSICAL_HREF, shopKey: "physical" },
};

function asRecord(value) {
  return value && typeof value === "object" ? value : {};
}

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

const ICON_BY_NAME = new Map();
for (const row of [...RECENTLY_VIEWED_GAMES, ...POPULAR_GAMES, ...ALL_GAMES]) {
  const key = asString(row.name).toLowerCase();
  if (key && row.img && !ICON_BY_NAME.has(key)) ICON_BY_NAME.set(key, row.img);
}

function iconFor(name) {
  return ICON_BY_NAME.get(asString(name).toLowerCase()) || "";
}

function emptyMega(promo = false) {
  return { popular: [], all: [], promo };
}

function shopGameHref(shopKey, rec) {
  if (shopKey === "accounts" && isEfootballMarketName(rec.game_name || rec.game_name_fa)) {
    return `/shop/accounts/${EFOOTBALL_ACCOUNTS_HUB}`;
  }
  const id = rec.id != null ? String(rec.id) : asString(rec.game_name);
  if (!shopKey || !id) return "";
  return `/shop/${shopKey}/${encodeURIComponent(id)}`;
}

function catalogPageItems(payload) {
  return Array.isArray(payload?.items) ? payload.items : Array.isArray(payload) ? payload : [];
}

async function fetchGiftMegaProducts() {
  const [gift, telegram] = await Promise.all([
    fetchCatalogPages("gift-card"),
    fetchCatalogPages("telegram").catch(() => []),
  ]);
  return [...telegram, ...gift];
}

async function fetchCatalogPages(slug) {
  const first = await serverFetch(apiPaths.catalogProducts({ category: slug, page: 1, perPage: 100 }));
  const rows = [...catalogPageItems(first)];
  const totalPages = Math.min(Number(first?.meta?.totalPages) || 1, 6);
  if (totalPages <= 1) return rows;

  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, index) =>
      serverFetch(apiPaths.catalogProducts({ category: slug, page: index + 2, perPage: 100 })).catch(() => null),
    ),
  );
  for (const payload of rest) {
    if (payload) rows.push(...catalogPageItems(payload));
  }
  return rows;
}

const MEGA_TTL_MS = 60_000;
const megaMemo = new Map();

export async function buildNavMegaCached(verticalKey) {
  const key = `gift-hubs-v2:${verticalKey}`;
  const hit = megaMemo.get(key);
  if (hit && Date.now() - hit.at < MEGA_TTL_MS) return hit.data;
  const data = await buildNavMega(verticalKey);
  megaMemo.set(key, { at: Date.now(), data });
  return data;
}

function catalogHref(product, verticalKey) {
  const rec = asRecord(product);
  if (verticalKey === "Gift cards") return giftShopHrefFromProduct(rec);
  if (verticalKey === "Top ups") return shopTopupHrefFromProduct(rec) || topupShopHref(asString(rec.platform) || asString(rec.handle));
  return storefrontProductHref(rec);
}

function topupCatalogExtras(products) {
  const extras = new Map();
  for (const item of Array.isArray(products) ? products : []) {
    const rec = asRecord(item);
    const hub = canonicalTopupHrefKey(topupHubKeyFromProduct(rec));
    if (!hub) continue;
    const img = asString(rec.thumbnail) || asString(rec.image) || asString(rec.imageUrl);
    const nameEn = cleanTopupGameTitle(asString(rec.titleEn) || asString(rec.title_en) || asString(rec.nameEn));
    const faTitle = cleanTopupGameTitle(preferFaTitle(rec) || asString(rec.title));
    const current = extras.get(hub) || { img: "", popular: false, nameEn: "", faTitle: "" };
    extras.set(hub, {
      img: current.img || img,
      popular: current.popular || Boolean(rec.isPopular),
      nameEn: current.nameEn || nameEn,
      faTitle: current.faTitle || (faTitle && faTitle.toLowerCase() !== hub ? faTitle : ""),
    });
  }
  return extras;
}

function toTopupMegaRow(hubKey, hubTitle, extra = {}) {
  const key = canonicalTopupHrefKey(hubKey) || asString(hubKey);
  const href = topupShopHref(key);
  if (!href) return null;
  const gameFa = asString(extra.gameTitleFa) || asString(extra.faTitle);
  const gameEn = asString(extra.gameTitle) || asString(extra.nameEn);
  const hub = pickTopupDisplayName({
    hubKey: key,
    hubTitle: extra.hubTitle || hubTitle,
    nameEn: gameEn,
    faTitle: gameFa,
  });
  const name = hub;
  const nameEn = joinTopupSearchText(
    name,
    extra.searchText,
    gameEn,
    gameFa,
    extra.tag,
    extra.hubTitle,
    humanizeTopupHub(key),
    key,
  );
  return {
    name,
    nameEn,
    img: extra.img || iconFor(name) || iconFor(gameEn) || iconFor(hubTitle) || "",
    href,
    hubKey: key,
    popular: Boolean(extra.popular) || POPULAR_TOPUP_HUBS.has(key),
  };
}

function physicalIcon(icon) {
  const value = asString(icon);
  if (!value) return "";
  if (value.startsWith("http://") || value.startsWith("https://") || value.startsWith("/")) return value;
  return `/storage/${value.replace(/^\/+/, "")}`;
}

function physicalMegaRow(node, ancestors) {
  const name = asString(node?.name);
  const slug = asString(node?.slug);
  if (!name || !slug) return null;
  const path = ancestors.filter(Boolean).join(" / ");
  return {
    name,
    nameEn: [path, name].filter(Boolean).join(" "),
    img: physicalIcon(node?.icon),
    href: `/physical/c/${encodeURIComponent(slug)}`,
    category: path,
  };
}

function walkPhysicalNodes(nodes, ancestors, rows) {
  for (const node of Array.isArray(nodes) ? nodes : []) {
    const row = physicalMegaRow(node, ancestors);
    if (row) rows.push(row);
    walkPhysicalNodes(node?.children, [...ancestors, asString(node?.name)], rows);
  }
}

async function mapPhysicalMega() {
  const payload = await serverFetch(apiPaths.physicalCategories, { signal: AbortSignal.timeout(2500) });
  const roots = Array.isArray(payload?.categories) ? payload.categories : [];
  const pages = await Promise.all(
    roots.map(async (root) => {
      const slug = asString(root?.slug);
      if (!slug) return { root, children: [] };
      try {
        const page = await serverFetch(apiPaths.physicalCategory(slug, "per_page=1"));
        return { root, children: Array.isArray(page?.category?.children) ? page.category.children : [] };
      } catch {
        return { root, children: [] };
      }
    }),
  );
  const popular = [];
  const all = [];
  for (const entry of pages) {
    const rootRow = physicalMegaRow(entry.root, []);
    if (!rootRow) continue;
    popular.push(rootRow);
    all.push(rootRow);
    walkPhysicalNodes(entry.children, [asString(entry.root?.name)], all);
  }
  const toRow = (row) => ({
    name: row.name,
    nameEn: row.nameEn,
    img: row.img,
    href: row.href,
    category: row.category,
  });
  return { popular: popular.map(toRow), all: all.map(toRow) };
}

async function mapGamesMega() {
  const rows = CONSOLE_PLATFORMS.map((row) => ({
    name: row.title,
    nameEn: row.key,
    img: row.image,
    href: `/shop/games/${row.key}`,
  }));
  return { popular: rows, all: rows };
}

async function mapTopupMega() {
  const category = await loadStoreCategory("top-ups");
  const cards = hubCardsFromCategory(category);
  if (cards.length === 0) return { popular: [], all: [] };

  let extras = new Map();
  try {
    extras = topupCatalogExtras(await fetchCatalogPages("game-topup"));
  } catch {
    extras = new Map();
  }

  const seen = new Set();
  const rows = [];
  for (const card of cards) {
    const key = canonicalTopupHrefKey(card.key) || asString(card.key);
    if (!key || seen.has(key)) continue;
    const catalog = extras.get(key) || extras.get(topupHubKey(card.key)) || {};
    const extra = {
      ...catalog,
      gameTitleFa: asString(card.gameTitleFa) || asString(catalog.faTitle),
      gameTitle: asString(card.gameTitle) || asString(catalog.nameEn),
      faTitle: asString(card.gameTitleFa) || asString(catalog.faTitle),
      nameEn: asString(card.gameTitle) || asString(catalog.nameEn),
      tag: asString(card.tag),
      hubTitle: asString(card.hubTitle),
      searchText: asString(card.nameEn),
      img: asString(catalog.img) || asString(card.img),
    };
    const row = toTopupMegaRow(key, card.name, extra);
    if (!row) continue;
    seen.add(key);
    rows.push(row);
  }
  rows.sort((a, b) => a.name.localeCompare(b.name, "fa"));

  const byKey = new Map(rows.map((row) => [row.hubKey, row]));
  const curated = [...POPULAR_TOPUP_HUBS].map((key) => byKey.get(key)).filter(Boolean);
  const popular = (curated.length > 0 ? curated : rows.filter((row) => row.popular)).slice(0, 12);
  const toRow = (row) => ({ name: row.name, nameEn: row.nameEn || "", img: row.img, href: row.href });
  return {
    popular: (popular.length > 0 ? popular : rows.slice(0, 12)).map(toRow),
    all: rows.map(toRow),
  };
}

function giftMegaPlatformFromHref(href, hubKey) {
  const path = asString(href);
  if (path.includes("playstation-plus")) return "playstation";
  if (path.includes("xbox-game-pass")) return "xbox";
  const gift = path.match(/\/gift-card\/([^/?#]+)/);
  if (gift) return giftHubPlatform(decodeURIComponent(gift[1]));
  const telegram = path.match(/\/telegram\/([^/?#]+)/);
  if (telegram) return giftHubPlatform(decodeURIComponent(telegram[1]));
  return giftHubPlatform(hubKey);
}

async function mapGiftMega() {
  let products = [];
  try {
    products = await fetchGiftMegaProducts();
  } catch {
    products = [];
  }
  const unique = uniqueCatalogGames(products, "Gift cards");
  let cards = [];
  try {
    cards = hubCardsFromCategory(await loadStoreCategory("gift-cards"));
  } catch {
    cards = [];
  }
  const imgByFamily = new Map();
  for (const card of cards) {
    const family = giftMegaPlatformFromHref(card.href, card.key);
    const img = asString(card.img);
    if (family && img && !imgByFamily.has(family)) imgByFamily.set(family, img);
  }
  const rows = unique
    .filter((row) => asString(row.href).startsWith("/") && asString(row.name))
    .map((row) => {
      const platform = giftMegaPlatformFromHref(row.href, row.platform);
      return {
        ...row,
        platform,
        img: row.img || imgByFamily.get(platform) || "",
        popular: Boolean(row.popular) || POPULAR_CATALOG_PLATFORMS.includes(platform),
      };
    });
  if (rows.length === 0) return { popular: [], all: [] };
  rows.sort((a, b) => a.name.localeCompare(b.name, "fa"));
  const flagged = rows.filter((row) => row.popular);
  const popular = (flagged.length > 0 ? flagged : rows).slice(0, 12);
  const toRow = (row) => ({ name: row.name, nameEn: row.nameEn || "", img: row.img, href: row.href });
  return {
    popular: popular.map(toRow),
    all: rows.map(toRow),
  };
}

function uniqueCatalogGames(products, verticalKey) {
  const seen = new Map();
  for (const item of products) {
    const rec = asRecord(item);
    const handle = asString(rec.handle);
    if (verticalKey === "Top ups") {
      const hub = canonicalTopupHrefKey(topupHubKeyFromProduct(rec));
      if (!hub) continue;
      const current = seen.get(hub);
      const extra = {
        img: asString(rec.thumbnail) || asString(rec.image),
        popular: Boolean(rec.isPopular),
        nameEn: asString(rec.titleEn) || asString(rec.title_en) || asString(rec.nameEn),
        faTitle: preferFaTitle(rec) || asString(rec.title),
      };
      const row = toTopupMegaRow(hub, extra.nameEn, extra);
      if (!row) continue;
      if (!current) {
        seen.set(hub, row);
        continue;
      }
      if (row.popular && !current.popular) seen.set(hub, { ...row, img: row.img || current.img });
      else if (!current.img && row.img) current.img = row.img;
      continue;
    }
    const rawTitle = preferFaTitle(rec) || asString(rec.title) || asString(rec.titleEn);
    const title = rawTitle;
    if (!title) continue;
    if (!handle) continue;
    const derived = verticalKey === "Gift cards" ? derivedGiftPlatform(rec) : "";
    const group = verticalKey === "Gift cards" ? giftShopGroupKey(rec) : "";
    const platform = verticalKey === "Gift cards" ? derived : asString(rec.platform);
    const pathKey = verticalKey === "Gift cards" ? giftCardPathKey(rec) : "";
    const region =
      asString(rec.region) || (pathKey ? hubRegionCode(pathKey) : "") || "";
    const href = catalogHref(rec, verticalKey);
    const key = group
      ? `g:${group}:${region || href || handle}`
      : platform
        ? `p:${platform}:${region || href || handle}`
        : `t:${href || handle}`;
    const current = seen.get(key);
    const rank =
      (rec.isPopular ? 2 : 0) + (verticalKey === "Gift cards" && isTelegramDirectProduct(rec) ? 1 : 0);
    const lastmod = rec.updatedAt || rec.updated_at || rec.createdAt || rec.created_at || "";
    const name =
      verticalKey === "Gift cards"
        ? searchHubTitle({
            title,
            titleEn: asString(rec.titleEn) || asString(rec.nameEn),
            hubKey: pathKey || group || platform,
            region,
          }) || title
        : title;
    const row = {
      name,
      nameEn: joinTopupSearchText(asString(rec.titleEn) || asString(rec.nameEn), group, region, pathKey, handle),
      img: asString(rec.thumbnail) || asString(rec.image),
      href,
      popular: Boolean(rec.isPopular),
      platform,
      rank,
      lastmod,
    };
    if (!current) {
      seen.set(key, row);
      continue;
    }
    if (rank > (current.rank || 0)) {
      seen.set(key, { ...row, img: row.img || current.img, lastmod: lastmod || current.lastmod });
    } else {
      if (!current.img && row.img) current.img = row.img;
      if (lastmod && (!current.lastmod || lastmod > current.lastmod)) current.lastmod = lastmod;
    }
  }
  return [...seen.values()].filter((row) => row.href);
}

const POPULAR_CATALOG_PLATFORMS = [
  "xbox",
  "playstation",
  "steam",
  "itunes",
  "roblox",
  "amazon",
  "razer-gold",
  "discord",
  "valorant",
  "google-play",
  "pubg",
  "pubg-mobile",
];

const POPULAR_TOPUP_HUBS = new Set([
  "pubg-mobile",
  "free-fire",
  "mobile-legends",
  "genshin-impact",
  "fortnite",
  "valorant",
  "roblox",
  "cod-mobile",
  "clash-of-clans",
  "honkai-star-rail",
  "ea-fc-mobile",
  "fc-points",
  "fc-coins",
  "blood-strike",
]);

function mapCatalogMega(products, verticalKey) {
  const unique = uniqueCatalogGames(products, verticalKey);
  const locale = verticalKey === "Top ups" ? "en" : "fa";
  const all = [...unique].sort((a, b) => a.name.localeCompare(b.name, locale));
  const flagged = unique.filter((row) => row.popular);
  const byPlatform = unique.filter((row) =>
    verticalKey === "Top ups"
      ? POPULAR_TOPUP_HUBS.has(row.hubKey || row.platform)
      : POPULAR_CATALOG_PLATFORMS.includes(row.platform),
  );
  const popular = (flagged.length > 0 ? flagged : byPlatform.length > 0 ? byPlatform : unique).slice(0, 12);
  const toRow = (row) => ({
    name: row.name,
    nameEn: row.nameEn || "",
    img: row.img,
    href: row.href,
    lastmod: row.lastmod || "",
  });
  return { popular: popular.map(toRow), all: all.map(toRow) };
}

function mapMarketMega(items, offer, shopKey) {
  const rows = (Array.isArray(items) ? items : [])
    .map((item) => {
      const rec = asRecord(item);
      const name = cleanPublicLabel(asString(rec.game_name_fa) || asString(rec.game_name));
      if (!name) return null;
      const offers = Array.isArray(rec.popular_offers) ? rec.popular_offers : [];
      const href = shopGameHref(shopKey, rec);
      if (!href) return null;
      return {
        name,
        nameEn: asString(rec.game_name),
        img: gameCoverUrl(rec) || iconFor(rec.game_name) || iconFor(name),
        href,
        popular: offers.includes(offer),
        sort: Number(rec.sort_order) || 0,
      };
    })
    .filter(Boolean);
  const all = [...rows].sort((a, b) => a.name.localeCompare(b.name, "fa"));
  const popular = rows.filter((row) => row.popular).slice(0, 12);
  const bySort = [...rows].sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name, "fa"));
  const toRow = (row) => ({ name: row.name, nameEn: row.nameEn || "", img: row.img, href: row.href });
  return {
    popular: (popular.length > 0 ? popular : bySort.slice(0, 12)).map(toRow),
    all: all.map(toRow),
  };
}

function normMegaName(value) {
  return asString(value).toLowerCase().replace(/\s+/g, " ").trim();
}

async function overlayCatalogHubs(mapped, shopKey) {
  let cards = [];
  try {
    cards = hubCardsFromCategory(await loadStoreCategory(shopKey));
  } catch {
    cards = [];
  }
  const hrefByName = new Map();
  const imgByName = new Map();
  const catalogRows = [];
  for (const card of cards) {
    const href = asString(card.href);
    if (!href.startsWith(`/shop/${shopKey}/`)) continue;
    const row = {
      name: asString(card.name) || asString(card.gameTitleFa) || asString(card.gameTitle),
      nameEn: asString(card.gameTitle),
      img: asString(card.img),
      href,
    };
    if (!row.name) continue;
    catalogRows.push(row);
    for (const label of [row.name, card.gameTitle, card.gameTitleFa, card.name]) {
      const key = normMegaName(label);
      if (!key) continue;
      hrefByName.set(key, href);
      if (row.img) imgByName.set(key, row.img);
    }
  }
  const rewrite = (row) => {
    const href = hrefByName.get(normMegaName(row.name)) || hrefByName.get(normMegaName(row.nameEn));
    const img = row.img || imgByName.get(normMegaName(row.name)) || imgByName.get(normMegaName(row.nameEn)) || "";
    return {
      ...row,
      ...(href ? { href } : {}),
      ...(img ? { img } : {}),
    };
  };
  const rewritten = mapped.all.map(rewrite);
  const seen = new Set(rewritten.map((row) => row.href));
  const extras = catalogRows.filter((row) => !seen.has(row.href));
  const all = [...rewritten, ...extras].sort((a, b) => a.name.localeCompare(b.name, "fa"));
  return {
    popular: mapped.popular.map(rewrite),
    all,
  };
}

export async function buildNavMega(verticalKey) {
  const config = NAV_VERTICALS[verticalKey];
  if (!config) return emptyMega(false);

  try {
    if (verticalKey === "Games") {
      const storeMega = await mapGamesMega();
      return { ...storeMega, promo: false };
    }
    if (verticalKey === "Physical") {
      const physicalMega = await mapPhysicalMega();
      return { ...physicalMega, promo: false };
    }
    if (config.source === "catalog") {
      if (verticalKey === "Top ups") {
        const storeMega = await mapTopupMega();
        if (storeMega.all.length > 0) return { ...storeMega, promo: Boolean(config.promo) };
      }
      if (verticalKey === "Gift cards") {
        const giftMega = await mapGiftMega();
        if (giftMega.all.length > 0) return { ...giftMega, promo: Boolean(config.promo) };
      }
      const products =
        verticalKey === "Gift cards"
          ? await fetchGiftMegaProducts()
          : await fetchCatalogPages(config.slug);
      const mapped = mapCatalogMega(products, verticalKey);
      return { ...mapped, promo: Boolean(config.promo) };
    }

    const payload = await serverFetch(apiPaths.marketGames(config.offer));
    const items = Array.isArray(payload?.items) ? payload.items : [];
    let mapped = mapMarketMega(items, config.offer, config.shopKey);
    if (config.shopKey === "currency") mapped = await overlayCatalogHubs(mapped, config.shopKey);
    return { ...mapped, promo: Boolean(config.promo) };
  } catch {
    return emptyMega(Boolean(config.promo));
  }
}
