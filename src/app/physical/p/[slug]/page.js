import { notFound } from "next/navigation";
import CategoryNav from "../../../../components/eldorado/CategoryNav";
import Footer from "../../../../components/eldorado/Footer";
import ChatBubble from "../../../../components/eldorado/ChatBubble";
import PhysicalProductView from "../../../../components/eldorado/PhysicalProductView";
import JsonLd from "../../../../components/seo/json-ld";
import { FA } from "../../../../components/eldorado/data/faCopy";
import { serverFetch, ApiError } from "../../../../lib/server-fetcher";
import { apiPaths } from "../../../../lib/api-paths";
import { ensureAccessToken } from "../../../../lib/ensure-access-token";
import { buildMetadata, notFoundMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "../../../../lib/json-ld";
import {
  decodePhysicalSlug,
  encodePhysicalSlug,
  isPhysicalWishlisted,
  loadPhysicalProduct,
  physicalCategoryPath,
  physicalPlainText,
  physicalProductPath,
} from "../../../../lib/physical-shop";

export const instant = false;

function productDescription(product) {
  const plain = physicalPlainText(product?.description).slice(0, 160);
  const name = product?.name || "";
  return plain || (name ? `خرید ${name} از شارژینو` : "خرید محصول فیزیکی از شارژینو");
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await loadPhysicalProduct(slug);
  if (!product?.name) {
    return notFoundMetadata({
      title: "محصول پیدا نشد | شارژینو",
      description: "این محصول در محصولات فیزیکی شارژینو پیدا نشد.",
    });
  }
  return buildMetadata({
    title: `${product.name} | شارژینو`,
    description: productDescription(product),
    path: physicalProductPath(product.slug || slug),
    image: product.primary_image || undefined,
  });
}

export default async function PhysicalProductPage({ params, searchParams }) {
  const { slug } = await params;
  const query = searchParams ? await searchParams : {};
  const product = await loadPhysicalProduct(slug);
  if (!product) notFound();
  const key = decodePhysicalSlug(product.slug || slug);

  let comments = [];
  let related = [];
  try {
    comments = await serverFetch(apiPaths.physicalProductComments(key));
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }
  try {
    related = await serverFetch(apiPaths.physicalProductRelated(key));
  } catch (error) {
    if (!(error instanceof ApiError && error.statusCode === 404)) throw error;
  }

  let wished = false;
  const accessToken = await ensureAccessToken();
  if (accessToken) {
    try {
      const wishlist = await serverFetch(apiPaths.physicalWishlist, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      wished = isPhysicalWishlisted(wishlist, { slug: key, productId: product.id });
    } catch (error) {
      if (!(error instanceof ApiError && (error.statusCode === 401 || error.statusCode === 404))) throw error;
    }
  }

  const variations = Array.isArray(product?.variations) ? product.variations : [];
  const selectedId = query.variation ? Number(query.variation) : variations[0]?.id;
  const selected = variations.find((row) => row.id === selectedId) || variations[0] || null;
  const approvedComments = Array.isArray(comments)
    ? comments.filter((row) => row?.approved !== false && row?.approved !== 0)
    : [];
  const productPath = physicalProductPath(key, selected?.id);
  const category = product?.category;
  const crumbs = [
    { name: "خانه", path: "/" },
    { name: FA.physicalProducts, path: "/physical" },
  ];
  if (category?.slug && category?.name) {
    crumbs.push({ name: category.name, path: physicalCategoryPath(category.slug) });
  }
  crumbs.push({ name: product.name, path: `/physical/p/${encodePhysicalSlug(key)}` });

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <CategoryNav activeCategory="Physical" />
      <main className="relative min-h-[1200px]">
        <PhysicalProductView
          product={product}
          selected={selected}
          comments={approvedComments}
          related={Array.isArray(related) ? related : []}
          productPath={productPath}
          wished={wished}
        />
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
