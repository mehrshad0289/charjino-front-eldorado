import { NextResponse } from "next/server";
import { listingShopHref } from "./listing";
import { loadMarketListing } from "./store-engine";

export async function redirectLegacyListingId(request, listingId) {
  const listing = await loadMarketListing(listingId);
  const dest = listing ? listingShopHref(listing) : "";
  if (!dest) {
    return new Response("Not Found", { status: 404 });
  }
  return NextResponse.redirect(new URL(dest, request.url), 301);
}
