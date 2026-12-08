import { notFound } from "next/navigation";
import PlayStationPlusShopPage, { generatePlayStationPlusMetadata } from "../../../components/eldorado/PlayStationPlusShopPage";
import { normalizeVariantSlug } from "../../../lib/sku-variant";

export const instant = false;

export async function generateMetadata({ params, searchParams }) {
  const { variant } = await params;
  const slug = normalizeVariantSlug(variant);
  if (!slug) notFound();
  return generatePlayStationPlusMetadata({ searchParams, variantSlug: slug });
}

export default async function PlayStationPlusVariantPage({ params, searchParams }) {
  const { variant } = await params;
  const slug = normalizeVariantSlug(variant);
  if (!slug) notFound();
  return PlayStationPlusShopPage({ searchParams, variantSlug: slug });
}
