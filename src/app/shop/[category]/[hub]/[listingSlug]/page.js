import { generateShopListingMetadata, ShopListingPage } from "@/lib/shop-listing-route";

export const instant = false;

export async function generateMetadata({ params }) {
  const { category, hub, listingSlug } = await params;
  return generateShopListingMetadata({ category, hub, slug: listingSlug });
}

export default async function Page({ params }) {
  const { category, hub, listingSlug } = await params;
  return ShopListingPage({ category, hub, slug: listingSlug });
}
