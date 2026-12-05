import { connection } from "next/server";
import { NextResponse } from "next/server";
import { GAME_KEY_PAGE_SIZE, loadGameKeyProducts } from "../../../../lib/game-key-shop";
import { parseShopPage } from "../../../../lib/shop-pagination";

export const instant = false;

export async function GET(request) {
  await connection();
  const url = new URL(request.url);
  const platform = url.searchParams.get("platform") || "";
  const q = url.searchParams.get("q") || "";
  const page = parseShopPage(url.searchParams.get("page"));
  const data = await loadGameKeyProducts({
    platform,
    q,
    page,
    perPage: GAME_KEY_PAGE_SIZE,
  });
  return NextResponse.json(
    { success: true, data },
    { headers: { "Cache-Control": "public, max-age=60" } },
  );
}
