import {
  APP_NAME,
  DEFAULT_DESCRIPTION,
  GOOGLE_SITE_VERIFICATION,
  OG_IMAGE,
  SITE_OG_LOCALE,
  SITE_URL,
  THEME_COLOR,
  TWITTER_IMAGE,
  absoluteUrl,
} from "./site";

export const SHOP_KIND_FA = {
  accounts: "اکانت",
  items: "آیتم",
  currency: "ارز",
  games: "بازی",
  boosting: "بوست",
  "gift-cards": "گیفت کارت",
  "top-ups": "شارژ بازی",
};

export const rootViewport = {
  themeColor: THEME_COLOR,
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

const ICON_PNG = [
  { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
  { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
  { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
  { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
];

const HOME_TITLE = `خرید گیفت کارت، شارژ بازی، ارز و اکانت با تومان | ${APP_NAME}`;

function noIndexRobots() {
  return {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  };
}

function indexRobots() {
  return {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  };
}

function robotsFor({ noIndex, follow }) {
  if (!noIndex) return indexRobots();
  if (follow === true) {
    return {
      index: false,
      follow: true,
      googleBot: { index: false, follow: true, noimageindex: true },
    };
  }
  return noIndexRobots();
}

function canonicalPath(path) {
  const raw = typeof path === "string" ? path.trim() : "";
  return raw || "";
}

export function buildMetadata({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  image,
  noIndex = false,
  follow,
  product,
} = {}) {
  const href = canonicalPath(path);
  const canonical = href ? absoluteUrl(href) : undefined;
  const pageTitle = title || APP_NAME;
  const ogImage = image
    ? [{ url: absoluteUrl(image), alt: pageTitle }]
    : [{ url: OG_IMAGE.url, width: OG_IMAGE.width, height: OG_IMAGE.height, alt: OG_IMAGE.alt }];
  const amount = Number(product?.amountIrr);
  const hasProductOffer = Number.isFinite(amount) && amount > 0;
  const availability =
    product?.availability === "outofstock" || product?.availability === "oos" ? "oos" : "instock";
  const other = hasProductOffer
    ? {
        "og:type": "product",
        "product:price:amount": String(amount),
        "product:price:currency": product?.currency || "IRR",
        "product:availability": availability,
      }
    : undefined;

  return {
    metadataBase: new URL(SITE_URL),
    title: pageTitle,
    description,
    applicationName: APP_NAME,
    ...(canonical ? { alternates: { canonical } } : {}),
    robots: robotsFor({ noIndex, follow }),
    openGraph: {
      ...(hasProductOffer ? {} : { type: "website" }),
      locale: SITE_OG_LOCALE,
      ...(canonical ? { url: canonical } : {}),
      siteName: APP_NAME,
      title: pageTitle,
      description,
      images: ogImage,
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description,
      images: image ? [absoluteUrl(image)] : [TWITTER_IMAGE],
    },
    ...(other ? { other } : {}),
  };
}

export function homeMetadata() {
  return buildMetadata({
    title: HOME_TITLE,
    description: DEFAULT_DESCRIPTION,
    path: "/",
  });
}

export function rootMetadata() {
  const home = homeMetadata();
  return {
    metadataBase: new URL(SITE_URL),
    title: home.title,
    description: home.description,
    applicationName: home.applicationName,
    robots: home.robots,
    openGraph: {
      type: home.openGraph.type,
      locale: home.openGraph.locale,
      siteName: home.openGraph.siteName,
      title: home.openGraph.title,
      description: home.openGraph.description,
      images: home.openGraph.images,
    },
    twitter: home.twitter,
    icons: {
      icon: ICON_PNG,
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
      shortcut: "/favicon.ico",
    },
    manifest: "/site.webmanifest",
    verification: { google: GOOGLE_SITE_VERIFICATION },
    formatDetection: { telephone: false, email: false, address: false },
    appleWebApp: {
      capable: true,
      title: APP_NAME,
      statusBarStyle: "black-translucent",
    },
  };
}

export function noIndexMetadata({ title, description, path, follow } = {}) {
  return buildMetadata({
    title: title || APP_NAME,
    description: description || DEFAULT_DESCRIPTION,
    path,
    noIndex: true,
    follow,
  });
}

const NOT_FOUND_TITLE = "صفحه پیدا نشد | شارژینو";
const NOT_FOUND_DESCRIPTION =
  "این مسیر در شارژینو پیدا نشد. از خانه، فروشگاه یا دسته‌ها شارژ بازی و گیفت کارت را ادامه بده.";

export function notFoundMetadata({ title, description } = {}) {
  return buildMetadata({
    title: title || NOT_FOUND_TITLE,
    description: description || NOT_FOUND_DESCRIPTION,
    noIndex: true,
    follow: true,
  });
}
