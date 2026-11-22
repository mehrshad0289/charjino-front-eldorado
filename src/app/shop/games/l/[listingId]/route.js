import { redirectLegacyListingId } from "@/lib/listing-legacy-redirect";

export const instant = false;

export async function GET(request, context) {
  const { listingId } = await context.params;
  return redirectLegacyListingId(request, listingId);
}

export async function HEAD(request, context) {
  return GET(request, context);
}
