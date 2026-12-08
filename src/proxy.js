import { NextResponse } from "next/server";
import {
  ACCESS_TOKEN_MAX_AGE,
  AUTH_COOKIE_BASE_OPTIONS,
} from "@/lib/auth-cookie-options";
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from "@/lib/constants";
import { getBackendUrl } from "@/lib/env";
import { needsAccessRefresh } from "@/lib/jwt-exp";
import { RefreshAuthError, requestNewAccessToken } from "@/lib/request-access-token";
import { isPublicCachePath, isSitemapPath, PAGE_CACHE_CONTROL } from "@/lib/page-cache";
import { isIndexableSeoHost, seoHostFromRequest } from "@/lib/seo-host";
import { shopHubSlug } from "@/lib/shop-hub-slug";
import { absoluteUrl } from "@/lib/site";
import { lookupLegacyRedirect } from "@/lib/legacy-redirects.mjs";
import { missingDocumentResponse } from "@/lib/missing-document";
import { boostingShelfEmpty } from "@/lib/empty-shelf";
import { giftCardPathToDedicatedShop } from "@/lib/dedicated-subscription-shop";

function buildRequestHeadersWithAccessToken(request, accessToken) {
  const headers = new Headers(request.headers);
  const cookies = request.cookies
    .getAll()
    .filter((cookie) => cookie.name !== ACCESS_TOKEN_COOKIE)
    .map((cookie) => `${cookie.name}=${cookie.value}`);

  cookies.push(`${ACCESS_TOKEN_COOKIE}=${accessToken}`);
  headers.set("cookie", cookies.join("; "));
  return headers;
}

function isRefreshAuthError(error) {
  return (
    error instanceof RefreshAuthError ||
    (error instanceof Error && error.name === "RefreshAuthError")
  );
}

const NOINDEX_FOLLOW_PREFIXES = ["/pagelist", "/sell", "/verify", "/coming-soon", "/dsa", "/pay/test"];
const NOINDEX_NOFOLLOW_PREFIXES = ["/login", "/dashboard", "/checkout", "/orders", "/payments"];

function pathHasPrefix(pathname, prefix) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function applySeoHeaders(request, response) {
  const pathname = request.nextUrl.pathname;
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-DNS-Prefetch-Control", "on");
  const indexable = isIndexableSeoHost(seoHostFromRequest(request));
  if (!indexable) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  } else if (NOINDEX_NOFOLLOW_PREFIXES.some((prefix) => pathHasPrefix(pathname, prefix))) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  } else if (NOINDEX_FOLLOW_PREFIXES.some((prefix) => pathHasPrefix(pathname, prefix))) {
    response.headers.set("X-Robots-Tag", "noindex, follow");
  }
  const authed = Boolean(request.cookies.get(ACCESS_TOKEN_COOKIE)?.value);
  if (
    request.method === "GET" &&
    !authed &&
    indexable &&
    isPublicCachePath(pathname) &&
    !isSitemapPath(pathname)
  ) {
    response.headers.set("Cache-Control", PAGE_CACHE_CONTROL);
  }
  return response;
}

function next(request, init) {
  return applySeoHeaders(request, NextResponse.next(init));
}

const NUMERIC_SHOP_HUB = /^\/shop\/(accounts|items|currency|boosting)\/(\d+)$/;
const SHOP_HUB_PATH = /^\/shop\/(accounts|items|currency|boosting|top-ups|gift-cards|games)\/([^/]+)(\/.*)?$/;

function shopTabHref(hub, category) {
  const tabs = Array.isArray(hub?.tabs) ? hub.tabs : [];
  const hit = tabs.find((tab) => String(tab?.storeCategory || "").toLowerCase() === category);
  const href = String(hit?.href || "").split("?")[0];
  return href.startsWith(`/shop/${category}/`) ? href : "";
}

async function redirectNumericShopHub(pathname) {
  const match = pathname.match(NUMERIC_SHOP_HUB);
  if (!match) return null;
  const category = match[1];
  const gameId = match[2];
  try {
    const response = await fetch(`${getBackendUrl()}/catalog/product-hubs/by-market-game/${gameId}`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const payload = await response.json();
    const dest = shopTabHref(payload?.data, category);
    if (!dest || dest === pathname) return null;
    return NextResponse.redirect(absoluteUrl(dest), 308);
  } catch {
    return null;
  }
}

function hyphenateSegment(value) {
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    decoded = value;
  }
  return decoded.replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

function redirectSpacedShopHub(pathname) {
  const match = pathname.match(SHOP_HUB_PATH);
  if (!match) return null;
  const category = match[1];
  const hub = match[2];
  const rest = match[3] || "";
  let decoded = hub;
  try {
    decoded = decodeURIComponent(hub);
  } catch {
    decoded = hub;
  }
  if (/^\d+$/.test(decoded)) return null;
  const slug = shopHubSlug(decoded) || decoded;
  const restParts = rest
    .split("/")
    .filter(Boolean)
    .map((part) => hyphenateSegment(part))
    .filter(Boolean);
  const restPath = restParts.length ? `/${restParts.map((part) => encodeURIComponent(part)).join("/")}` : "";
  const dest = `/shop/${category}/${encodeURIComponent(slug)}${restPath}`;
  if (dest === pathname) return null;
  return NextResponse.redirect(absoluteUrl(dest), 301);
}

function legacyRedirectResponse(request) {
  const match = lookupLegacyRedirect(request.nextUrl.pathname, request.nextUrl.searchParams);
  if (!match) return null;
  if (match.action === "410") {
    return new NextResponse("Gone", {
      status: 410,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex",
        "Cache-Control": "public, max-age=86400",
      },
    });
  }
  if (match.action === "301" && match.target) {
    const response = NextResponse.redirect(absoluteUrl(match.target), 301);
    response.headers.set("Cache-Control", "public, max-age=86400");
    return response;
  }
  return null;
}

export async function proxy(request) {
  const legacy = legacyRedirectResponse(request);
  if (legacy) return legacy;

  const pathname = request.nextUrl.pathname;
  const dedicatedFromGiftCard = giftCardPathToDedicatedShop(pathname);
  if (dedicatedFromGiftCard) {
    const response = NextResponse.redirect(absoluteUrl(dedicatedFromGiftCard), 301);
    response.headers.set("Cache-Control", "public, max-age=86400");
    return response;
  }
  if ((pathname === "/shop/boosting" || pathname === "/shop/boosting/") && (request.method === "GET" || request.method === "HEAD")) {
    try {
      if (await boostingShelfEmpty()) {
        return new NextResponse(request.method === "HEAD" ? null : "Not Found", {
          status: 404,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "X-Robots-Tag": "noindex, follow",
            "Cache-Control": "no-store",
          },
        });
      }
    } catch {
      /* let the page decide */
    }
  }
  const spacedHub = redirectSpacedShopHub(pathname);
  if (spacedHub) {
    return applySeoHeaders(request, spacedHub);
  }
  const shopRedirect = await redirectNumericShopHub(pathname);
  if (shopRedirect) {
    return applySeoHeaders(request, shopRedirect);
  }

  const missing = await missingDocumentResponse(pathname, request.method);
  if (missing) return missing;

  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refreshToken) {
    return next(request);
  }

  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!needsAccessRefresh(accessToken)) {
    return next(request);
  }

  try {
    const nextAccessToken = await requestNewAccessToken(refreshToken);
    const response = next(request, {
      request: {
        headers: buildRequestHeadersWithAccessToken(request, nextAccessToken),
      },
    });

    response.cookies.set(ACCESS_TOKEN_COOKIE, nextAccessToken, {
      ...AUTH_COOKIE_BASE_OPTIONS,
      maxAge: ACCESS_TOKEN_MAX_AGE,
    });

    return response;
  } catch (error) {
    if (!isRefreshAuthError(error)) {
      return next(request);
    }

    const response = next(request);
    response.cookies.delete({ name: ACCESS_TOKEN_COOKIE, path: "/" });
    response.cookies.delete({ name: REFRESH_TOKEN_COOKIE, path: "/" });
    return response;
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|fonts/|home/|image/|icons/|illustrations/|storage/).*)",
  ],
};
