import { notFound, redirect } from "next/navigation";
import GameKeyShopPage from "../../../components/eldorado/GameKeyShopPage";
import { serverFetch, ApiError } from "../../../lib/server-fetcher";
import { apiPaths } from "../../../lib/api-paths";
import { productHref } from "../../../lib/format-toman";
import { storefrontProductHref } from "../../../lib/gift-card-shop";
import { hrefWithSku, skuIdFromQuery } from "../../../lib/sku-query";
import { buildMetadata, notFoundMetadata } from "@/lib/seo";

export const instant = false;

export async function generateMetadata({ params }) {
  const { handle } = await params;
  try {
    const product = await serverFetch(apiPaths.catalogProduct(handle));
    if (!product?.title) {
      return notFoundMetadata({
        title: "محصول پیدا نشد | شارژینو",
        description: "این محصول در شارژینو پیدا نشد. از فروشگاه یا دسته‌ها ادامه بده.",
      });
    }
    const shopHref = storefrontProductHref(product);
    const path = shopHref || productHref(handle);
    const seoTitle = String(product.seoTitle || "").trim();
    const seoDescription = String(product.seoDescription || "").trim();
    const description = String(product.description || product.subtitle || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 160);
    return buildMetadata({
      title: seoTitle || `${product.title} | شارژینو`,
      description: seoDescription || description || `خرید ${product.title} از شارژینو.`,
      path,
      image: product.thumbnail || product.image || undefined,
      noIndex: product.indexable === false,
    });
  } catch {
    return notFoundMetadata({
      title: "محصول پیدا نشد | شارژینو",
      description: "این محصول در شارژینو پیدا نشد. از فروشگاه یا دسته‌ها ادامه بده.",
    });
  }
}

export default async function CatalogProductPage({ params, searchParams }) {
  const { handle } = await params;
  const query = searchParams ? await searchParams : {};
  let product;
  try {
    product = await serverFetch(apiPaths.catalogProduct(handle));
  } catch (error) {
    if (error instanceof ApiError && (error.statusCode === 404 || error.statusCode === 301 || error.statusCode === 308)) {
      notFound();
    }
    throw error;
  }
  if (!product?.title) notFound();
  const shopHref = storefrontProductHref(product);
  if (shopHref && shopHref !== productHref(handle)) {
    redirect(hrefWithSku(shopHref, query.sku));
  }
  return <GameKeyShopPage product={product} initialSkuId={skuIdFromQuery(query.sku)} />;
}
