import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import GiftCardBanner from "../components/eldorado/GiftCardBanner";
import ProductBanner from "../components/eldorado/ProductBanner";
import ProductBreadcrumb from "../components/eldorado/ProductBreadcrumb";
import ProductTitleCard from "../components/eldorado/ProductTitleCard";
import ProductOfferCard from "../components/eldorado/ProductOfferCard";
import ProductProtectCard from "../components/eldorado/ProductProtectCard";
import ProductSellerCard from "../components/eldorado/ProductSellerCard";
import ProductCarousel from "../components/eldorado/ProductCarousel";
import ProductDescriptionCard from "../components/eldorado/ProductDescriptionCard";
import ProductMoreGrid from "../components/eldorado/ProductMoreGrid";
import Footer from "../components/eldorado/Footer";
import ChatBubble from "../components/eldorado/ChatBubble";
import { CURRENCY_LISTING_COPY } from "../components/eldorado/data/listingData";
import { consolePlatform, normalizeConsoleAttributeValue } from "./console-games";
import { toFaDigits } from "./fa-digits";
import { formatTomanInWords } from "./price";
import { commerceItem } from "./ga-events";
import { bannerTabsFromHub, loadHubByMarketGame } from "./gift-card-shop";
import {
  currencyHubKeyForMarket,
  isStoreCategoryKey,
  listingToOffer,
  loadMarketListing,
  loadMarketListings,
  loadPlatformListings,
  loadStoreCategoryMeta,
  mediaUrl,
} from "./store-engine";
import { listingPublicSlug, listingShopHref, listingShopHub } from "./listing";
import { buildMetadata, SHOP_KIND_FA } from "./seo";
import { cleanPublicLabel } from "./public-label";
import JsonLd from "../components/seo/json-ld";
import { GaViewItem } from "../components/seo/ga-commerce";
import { breadcrumbJsonLd, listingProductJsonLd } from "./json-ld";

function offerKind(offer) {
  if (offer === "CustomItem") return "آیتم";
  if (offer === "Currency") return "ارز";
  if (offer === "ConsoleGame") return "بازی";
  return "اکانت";
}

function categoryForOffer(offer) {
  if (offer === "CustomItem") return "items";
  if (offer === "Currency") return "currency";
  if (offer === "ConsoleGame") return "games";
  return "accounts";
}

function decodeSegment(value) {
  let current = String(value || "").trim();
  for (let i = 0; i < 3; i += 1) {
    try {
      const next = decodeURIComponent(current);
      if (next === current) break;
      current = next;
    } catch {
      break;
    }
  }
  return current.replace(/[\u200c\u200d]/g, "").trim();
}

export async function generateShopListingMetadata({ category, hub, slug }) {
  await connection();
  const listing = await loadMarketListing(decodeSegment(slug));
  if (!listing) notFound();
  const path = listingShopHref(listing);
  if (!path) notFound();
  const kind = offerKind(listing?.offer_type);
  const title = cleanPublicLabel(listing?.title || `آگهی ${kind}`);
  const game = listing?.game_name || "";
  const description = String(listing?.description || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  const cover = mediaUrl(listing?.cover_image?.url || listing?.images?.[0]?.url);
  const gameFa = cleanPublicLabel(listing?.game_name_fa || game);
  return buildMetadata({
    title: gameFa ? `${title} | ${kind} ${gameFa} | شارژینو` : `${title} | شارژینو`,
    description:
      description.length >= 40 && /[\u0600-\u06FF]/.test(description)
        ? description
        : `خرید ${title}${gameFa ? ` ${kind} ${gameFa}` : ""} از شارژینو با پرداخت تومانی.`,
    path,
    image: cover || undefined,
    noIndex: listing?.status && listing.status !== "active",
  });
}

const PROTECT = [
  { title: "فروشنده تأیید شده", text: "قبل از ثبت آگهی، هویت فروشنده بررسی شده است." },
  { title: "پول تا تأیید تحویل نگه داشته می‌شود", text: "فروشنده وقتی پول را می‌گیرد که تحویل را تأیید کرده باشی." },
  { title: "اگر آگهی با توضیح فرق داشت", text: "می‌توانی اختلاف ثبت کنی تا سفارش بررسی شود." },
  { title: "پشتیبانی", text: "اگر تحویل یا مشخصات مشکل داشت، از پشتیبانی شارژینو پیام بده." },
];

function rowsOf(listing) {
  return Array.isArray(listing.attribute_rows) ? listing.attribute_rows : [];
}

function imagesOf(listing, title) {
  const gallery = (Array.isArray(listing.images) ? listing.images : [])
    .map((image) => ({ url: mediaUrl(image?.url), alt: image?.alt || title }))
    .filter((image) => image.url);
  if (gallery.length) return gallery;
  const cover = mediaUrl(listing.cover_image?.url);
  return cover ? [{ url: cover, alt: title }] : [];
}

function listingPrice(listing) {
  const base = formatTomanInWords(listing.price_amount);
  if (!base) return "";
  if (listing.offer_type === "Currency" && listing.price_unit_label) {
    return `${base} / ${listing.price_unit_label}`;
  }
  return base;
}

function listingDetails(listing, { hideGame } = {}) {
  const game = listing.game_name || "";
  const rows = [{ label: "بازی", value: game, mobileHidden: hideGame }];
  if (listing.offer_type === "ConsoleGame") {
    const attrs = listing.attributes || {};
    const platformKey = String(attrs.platform || "");
    const platformTitle = consolePlatform(platformKey)?.title || platformKey;
    if (platformTitle) rows.push({ label: "پلتفرم", value: platformTitle });
    const schemaRows = rowsOf(listing).filter((row) => row.key !== "platform");
    if (schemaRows.length) {
      for (const row of schemaRows) {
        if (!row.value) continue;
        rows.push({ label: row.label_fa || row.key, value: String(row.value) });
      }
      return rows;
    }
    const labels = {
      format: "نوع",
      console_model: "کنسول",
      condition: "وضعیت",
      region: "ریجن",
      edition: "نسخه",
      dlc: "الحاقیه",
      shipping: "تحویل",
    };
    for (const key of Object.keys(labels)) {
      const raw = attrs[key];
      if (!raw) continue;
      rows.push({ label: labels[key], value: normalizeConsoleAttributeValue(key, raw) || String(raw) });
    }
    return rows;
  }
  if (listing.offer_type === "Currency") {
    if (listing.price_unit_label) rows.push({ label: "واحد", value: listing.price_unit_label });
    if (listing.attributes?.region) rows.push({ label: "ریجن یا سرور", value: String(listing.attributes.region) });
    if (listing.delivery_label) rows.push({ label: "تحویل", value: listing.delivery_label });
    if (listing.delivery_minutes != null) {
      rows.push({
        label: "زمان تحویل",
        value: `${toFaDigits(listing.delivery_minutes)} دقیقه`,
        instant: Number(listing.delivery_minutes) <= 60,
      });
    }
    if (listing.stock != null) rows.push({ label: "موجودی", value: toFaDigits(listing.stock) });
    if (listing.min_quantity != null) rows.push({ label: "حداقل خرید", value: toFaDigits(listing.min_quantity) });
    return rows;
  }
  rows.push(...rowsOf(listing).map((row) => ({ label: row.label_fa || row.key, value: row.value })));
  rows.push({ label: "ضمانت", value: "۵ روز رایگان" });
  rows.push({ label: "زمان تحویل", value: "فوری", instant: true });
  return rows;
}

function listingTrust(listing) {
  const offer = listing.offer_type;
  if (offer === "Currency") {
    return {
      guarantee: "فروشنده بعد از تحویل پول می‌گیرد",
      guaranteeNote: "وقتی ارز را گرفتی و تأیید کردی، پول آزاد می‌شود",
      support: "پشتیبانی",
      supportNote: "اگر تحویل یا آگهی مشکل داشت پیام بده",
    };
  }
  const format = String(listing.attributes?.format || "");
  const physical = offer === "ConsoleGame" && ["disc", "cartridge", "دیسک", "کارتریج"].includes(format);
  return {
    guarantee: "فروشنده بعد از تحویل پول می‌گیرد",
    guaranteeNote: physical
      ? "وقتی کالا را گرفتی و تأیید کردی، پول آزاد می‌شود"
      : "وقتی اکانت را گرفتی و تأیید کردی، پول آزاد می‌شود",
    support: "پشتیبانی",
    supportNote: "اگر تحویل یا آگهی مشکل داشت پیام بده",
  };
}

function listingBanner(listing) {
  if (listing.offer_type === "Currency") return "نرخ ارز بازی";
  const emailRow = rowsOf(listing).find((row) => /ایمیل|email/i.test(`${row.label_fa || ""} ${row.value || ""}`));
  return emailRow ? "دسترسی ایمیل در مشخصات آگهی" : "آگهی تأییدشده";
}

export async function ShopListingPage({ category, hub, slug }) {
  await connection();
  const key = String(category || "").toLowerCase();
  if (!isStoreCategoryKey(key)) notFound();
  const listingSlug = decodeSegment(slug);
  const hubKey = decodeSegment(hub);
  const [store, listing] = await Promise.all([
    loadStoreCategoryMeta(key),
    loadMarketListing(listingSlug),
  ]);
  if (!store || !listing) notFound();
  const offer = listing.offer_type || "Account";
  const canonical = categoryForOffer(offer);
  const path = listingShopHref(listing);
  if (!path) notFound();
  const expectedHub = listingShopHub(listing);
  if (
    canonical !== key ||
    expectedHub !== hubKey ||
    listingPublicSlug(listing.slug) !== listingPublicSlug(listingSlug)
  ) {
    permanentRedirect(path);
  }

  const title = cleanPublicLabel(listing.title || listing.game_name || store.label);
  const game = listing.game_name || store.label;
  const images = imagesOf(listing, title);
  const videos =
    offer === "Currency"
      ? []
      : (Array.isArray(listing.videos) ? listing.videos : [])
          .map((row) => ({ url: mediaUrl(row?.url), mime: row?.mime || "", alt: title }))
          .filter((row) => row.url);
  const price = listingPrice(listing);
  const attributeRows = rowsOf(listing);
  const seller = listing.seller || {};
  const ratingCount = Number(seller.rating_count || 0);
  const ratingAvg = Number(seller.rating_avg);
  const feedback = ratingCount && Number.isFinite(ratingAvg) ? toFaDigits(ratingAvg.toFixed(1)) : "—";
  const reviews = ratingCount ? `${toFaDigits(ratingCount)} نظر` : "هنوز نظری نیست";
  const productHub = await loadHubByMarketGame(game);
  const hubTabs = bannerTabsFromHub(productHub);
  const tabKey = canonical;
  const currencyHubKey = canonical === "currency" ? await currencyHubKeyForMarket(game) : "";
  const consolePlatformKey = offer === "ConsoleGame" ? String(listing.attributes?.platform || "") : "";
  const backHref =
    offer === "ConsoleGame" && consolePlatformKey
      ? `/shop/games/${encodeURIComponent(consolePlatformKey)}`
      : hubTabs.find((tab) => tab.key === tabKey)?.href ||
        (currencyHubKey
          ? `/shop/currency/${encodeURIComponent(currencyHubKey)}`
          : `/shop/${key}/${encodeURIComponent(listingShopHub(listing) || game)}`);
  const relatedOffer = offer === "CustomItem" ? "CustomItem" : offer === "Currency" ? "Currency" : offer === "ConsoleGame" ? "ConsoleGame" : undefined;
  const relatedSource = consolePlatformKey
    ? await loadPlatformListings({ platform: consolePlatformKey, offer: "ConsoleGame", perPage: 24 })
    : await loadMarketListings(game, relatedOffer);
  const related = relatedSource.items
    .filter((row) => String(row.id) !== String(listing.id))
    .map((row) => listingToOffer(row, canonical))
    .filter(Boolean);
  const carousel = related.map((item) => ({
    href: item.href,
    title: item.title,
    seller: item.seller,
    feedback: item.rating,
    count: "",
    price: item.price,
    priceAmount: item.priceAmount,
    priceWords: item.priceWords,
  }));
  const more = related.map((item) => ({
    href: item.href,
    title: item.title,
    seller: item.seller,
    feedback: item.rating,
    count: "",
    price: item.price,
    priceAmount: item.priceAmount,
    priceWords: item.priceWords,
    delivery: item.delivery,
    img: item.img,
  }));
  const offerCard = {
    price,
    priceAmount: listing.price_amount,
    priceWords: formatTomanInWords(listing.price_amount),
    banner: listingBanner(listing),
    buyHref: `/checkout?listing=${encodeURIComponent(String(listing.id))}`,
    buyLabel: "خرید",
    details: listingDetails(listing, { hideGame: true }),
    showWarranty: offer !== "Currency",
    trust: listingTrust(listing),
    item: commerceItem({
      item_id: listing.id,
      item_name: title,
      item_category: offerKind(offer),
      priceToman: listing.price_amount,
    }),
  };
  const desktopOfferCard = { ...offerCard, details: listingDetails(listing) };
  const descriptionChips =
    offer === "Currency"
      ? [listing.price_unit_label, listing.delivery_label, listing.attributes?.region].filter(Boolean)
      : attributeRows.slice(0, 4).map((row) => row.label_fa || row.value);
  const description = [
    listing.description || "فروشنده توضیح دیگری ننوشته است.",
    offer === "Currency" ? listing.rwt_notice || CURRENCY_LISTING_COPY.rwtFallback : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  return (
    <>
      <JsonLd
        data={listingProductJsonLd({
          listing,
          path,
          images,
          kind: offerKind(offer),
        })}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "شارژینو", path: "/" },
          { name: store.label || SHOP_KIND_FA[key] || "فروشگاه", path: `/shop/${key}` },
          { name: title, path },
        ])}
      />
      <GaViewItem item={offerCard.item} />
      <main className="min-h-[1200px]">
        {hubTabs.length > 0 ? (
          <GiftCardBanner active={tabKey} iconAlt={game} gameName={game} gameIcon={images[0]?.url || ""} tabs={hubTabs} />
        ) : (
          <ProductBanner
            game={{
              name: game,
              backHref,
              backLabel: "بازگشت به آگهی‌ها",
              icon: images[0]?.url || "",
            }}
          />
        )}
        <ProductBreadcrumb backHref={backHref} backLabel="بازگشت به آگهی‌ها" />
        <div className="mx-auto w-full max-w-[1208px] px-0 lg:px-6">
          <div className="flex flex-col lg:hidden">
            <ProductTitleCard product={{ title, images, videos }} />
            <ProductOfferCard offer={offerCard} />
            <div className="px-4 pb-4 pt-4">
              <ProductProtectCard title="خرید چطور محافظت می‌شود" items={PROTECT} />
            </div>
            <div className="bg-page px-4 pb-4 pt-2">
              <ProductCarousel cards={carousel} allHref={backHref} heading="آگهی‌های مشابه" />
            </div>
            <div className="px-4 pb-4">
              <div className="mb-2 text-[16px] font-bold leading-[24px]">فروشنده</div>
              <ProductSellerCard
                seller={{
                  id: seller.id,
                  slug: seller.slug,
                  name: seller.name || "فروشنده",
                  feedback,
                  reviews,
                  feedbackNote: reviews,
                  verifiedChip: "هویت تأیید شده",
                }}
              />
            </div>
            <div className="px-4 pb-8">
              <ProductDescriptionCard
                copy={{
                  title: "توضیحات آگهی",
                  chips: descriptionChips,
                  description,
                }}
              />
            </div>
          </div>

          <div className="mt-4 hidden gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_444px] lg:items-start">
            <div className="flex min-w-0 flex-col gap-6">
              <ProductTitleCard product={{ title, images, videos }} />
              <ProductCarousel cards={carousel} allHref={backHref} heading="آگهی‌های مشابه" />
              <ProductDescriptionCard
                copy={{
                  title: "توضیحات آگهی",
                  chips: descriptionChips,
                  description,
                }}
              />
            </div>
            <aside className="flex flex-col gap-6 lg:sticky lg:top-[var(--shop-header-h)]">
              <ProductOfferCard offer={desktopOfferCard} />
              <ProductProtectCard title="خرید چطور محافظت می‌شود" items={PROTECT} />
              <ProductSellerCard
                seller={{
                  id: seller.id,
                  slug: seller.slug,
                  name: seller.name || "فروشنده",
                  feedback,
                  reviews,
                  feedbackNote: reviews,
                  verifiedChip: "هویت تأیید شده",
                }}
              />
            </aside>
          </div>

          <div className="pb-10 lg:mt-10 lg:pb-14">
            <ProductMoreGrid cards={more} allHref={backHref} heading="آگهی‌های مشابه" extra="" />
          </div>
        </div>
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
