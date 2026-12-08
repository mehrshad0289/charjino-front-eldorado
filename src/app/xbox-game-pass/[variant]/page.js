import { notFound } from "next/navigation";
import XboxGamePassShopPage, { generateXboxGamePassMetadata } from "../../../components/eldorado/XboxGamePassShopPage";
import { normalizeVariantSlug } from "../../../lib/sku-variant";

export const instant = false;

export async function generateMetadata({ params, searchParams }) {
  const { variant } = await params;
  const slug = normalizeVariantSlug(variant);
  if (!slug) notFound();
  return generateXboxGamePassMetadata({ searchParams, variantSlug: slug });
}

export default async function XboxGamePassVariantPage({ params, searchParams }) {
  const { variant } = await params;
  const slug = normalizeVariantSlug(variant);
  if (!slug) notFound();
  return XboxGamePassShopPage({ searchParams, variantSlug: slug });
}
