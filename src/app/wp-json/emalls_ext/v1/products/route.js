import { connection } from "next/server";
import { getBackendUrl } from "@/lib/env";

export const instant = false;

function clampInt(value, fallback, min, max) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, parsed));
}

function asString(value) {
  if (value == null) return "";
  return String(value).trim();
}

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "public, max-age=60",
    },
  });
}

function invalidToken() {
  return jsonResponse(
    {
      Error: "Invalid token",
      shop_domain: "charjino.ir",
      plugin_version: "1.4.0",
    },
    401,
  );
}

async function pluginParams(request) {
  const url = new URL(request.url);
  let token = url.searchParams.get("token");
  let page = url.searchParams.get("page");
  let limit = url.searchParams.get("limit");
  let variation = url.searchParams.get("variation");
  if (request.method === "POST") {
    const contentType = request.headers.get("content-type") || "";
    try {
      if (contentType.includes("application/json")) {
        const body = await request.json();
        if (token == null && body?.token != null) token = body.token;
        if (page == null && body?.page != null) page = body.page;
        if (limit == null && body?.limit != null) limit = body.limit;
        if (variation == null && body?.variation != null) variation = body.variation;
      } else if (
        contentType.includes("application/x-www-form-urlencoded") ||
        contentType.includes("multipart/form-data")
      ) {
        const form = await request.formData();
        if (token == null && form.has("token")) token = form.get("token");
        if (page == null && form.has("page")) page = form.get("page");
        if (limit == null && form.has("limit")) limit = form.get("limit");
        if (variation == null && form.has("variation")) variation = form.get("variation");
      }
    } catch {
      /* query string already read */
    }
  }

  return {
    token: asString(token),
    page: clampInt(page, 1, 1, 1_000_000),
    limit: clampInt(limit, 50, 1, 100),
    variation: asString(variation),
  };
}

async function proxy(request) {
  await connection();
  const { token, page, limit, variation } = await pluginParams(request);
  const target = `${getBackendUrl()}/emalls/products`;
  const body = new URLSearchParams();
  if (token) body.set("token", token);
  body.set("page", String(page));
  body.set("limit", String(limit));
  if (variation) body.set("variation", variation);
  try {
    const res = await fetch(target, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
      cache: "no-store",
    });
    const text = await res.text();
    if (res.status === 401) {
      return text ? new Response(text, {
        status: 401,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "X-Robots-Tag": "noindex, nofollow",
          "Cache-Control": "no-store",
        },
      }) : invalidToken();
    }
    if (!res.ok) {
      return jsonResponse(
        {
          count: 0,
          max_pages: 0,
          products: [],
          Version: "1.4.0",
          NeedSession: false,
          TokenSendByEmalls: token,
          metadata: { plugin_version: "1.4.0", shop_domain: "charjino.ir" },
        },
        res.status >= 400 ? res.status : 502,
      );
    }

    return new Response(text, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "public, max-age=60",
      },
    });
  } catch {
    return jsonResponse(
      {
        count: 0,
        max_pages: 0,
        products: [],
        Version: "1.4.0",
        NeedSession: false,
        TokenSendByEmalls: token,
        metadata: { plugin_version: "1.4.0", shop_domain: "charjino.ir" },
      },
      502,
    );
  }
}

export async function GET(request) {
  return proxy(request);
}

export async function POST(request) {
  return proxy(request);
}
