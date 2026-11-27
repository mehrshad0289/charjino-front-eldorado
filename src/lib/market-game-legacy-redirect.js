import { NextResponse } from "next/server";
import { canonicalMarketGamePath } from "./shop-hub-canonical";
import { absoluteUrl } from "./site";

export async function redirectLegacyMarketGame(_request, gameId) {
  const dest = await canonicalMarketGamePath(gameId);
  if (!dest) {
    return new Response("Not Found", { status: 404 });
  }
  return NextResponse.redirect(absoluteUrl(dest), 301);
}
