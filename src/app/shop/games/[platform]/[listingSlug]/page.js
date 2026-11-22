import { generateShopListingMetadata, ShopListingPage } from "@/lib/shop-listing-route";

export const instant = false;

export async function generateMetadata({ params }) {
  const { platform, listingSlug } = await params;
  return generateShopListingMetadata({ category: "games", hub: platform, slug: listingSlug });
}

export default async function Page({ params }) {
  const { platform, listingSlug } = await params;
  return ShopListingPage({ category: "games", hub: platform, slug: listingSlug });
}
