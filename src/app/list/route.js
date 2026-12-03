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

function emptyBody(page, perPage) {
  return {
    success: false,
    products: [],
    total_items: 0,
    pages_count: 0,
    item_per_page: perPage,
    page_num: page,
  };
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

async function listParams(request) {
  const url = new URL(request.url);
  let page = url.searchParams.get("page");
  let perPage = url.searchParams.get("item_per_page");
  if (request.method === "POST") {
    const contentType = request.headers.get("content-type") || "";
    try {
      if (contentType.includes("application/json")) {
        const body = await request.json();
        if (page == null && body?.page != null) page = body.page;
        if (perPage == null && body?.item_per_page != null) perPage = body.item_per_page;
      } else if (
        contentType.includes("application/x-www-form-urlencoded") ||
        contentType.includes("multipart/form-data")
      ) {
        const form = await request.formData();
        if (page == null && form.has("page")) page = form.get("page");
        if (perPage == null && form.has("item_per_page")) perPage = form.get("item_per_page");
      }
    } catch {
      /* query string already read */
    }
  }

  return {
    page: clampInt(page, 1, 1, 1_000_000),
    item_per_page: clampInt(perPage, 50, 1, 100),
  };
}

async function proxy(request) {
  await connection();
  const { page, item_per_page } = await listParams(request);
  const target = new URL(`${getBackendUrl()}/emalls/list`);
  target.searchParams.set("page", String(page));
  target.searchParams.set("item_per_page", String(item_per_page));
  try {
    const res = await fetch(target, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    const text = await res.text();
    if (!res.ok) {
      return jsonResponse(emptyBody(page, item_per_page), res.status >= 400 ? res.status : 502);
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
    return jsonResponse(emptyBody(page, item_per_page), 502);
  }
}

export async function GET(request) {
  return proxy(request);
}

export async function POST(request) {
  return proxy(request);
}
