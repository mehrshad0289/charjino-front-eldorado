import { NextResponse } from "next/server";
import { listingShopHref } from "./listing";
import { absoluteUrl } from "./site";
import { loadMarketListing } from "./store-engine";

export async function redirectLegacyListingId(_request, listingId) {
  const listing = await loadMarketListing(listingId);
  const dest = listing ? listingShopHref(listing) : "";
  if (!dest) {
    return new Response("Not Found", { status: 404 });
  }
  return NextResponse.redirect(absoluteUrl(dest), 301);
}
