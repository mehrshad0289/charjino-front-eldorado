import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import CategoryNav from "../../../../components/eldorado/CategoryNav";
import Footer from "../../../../components/eldorado/Footer";
import ChatBubble from "../../../../components/eldorado/ChatBubble";
import PhysicalProductView from "../../../../components/eldorado/PhysicalProductView";
import JsonLd from "../../../../components/seo/json-ld";
import ProductMeta from "../../../../components/seo/product-meta";
import { FA } from "../../../../components/eldorado/data/faCopy";
import { serverFetch, ApiError } from "../../../../lib/server-fetcher";
import { apiPaths } from "../../../../lib/api-paths";
import { ensureAccessToken } from "../../../../lib/ensure-access-token";
import { irrFromToman } from "../../../../lib/price";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbJsonLd, physicalProductJsonLd } from "../../../../lib/json-ld";
import {
  decodePhysicalSlug,
  isPhysicalWishlisted,
  loadPhysicalProduct,
  loadPhysicalProductComments,
  loadPhysicalProductRelated,
  physicalCategoryPath,
  physicalMediaSrc,
  physicalProductDocumentTitle,
  physicalProductHeading,
  physicalProductKeywords,
  physicalProductMetaDescription,
  physicalProductPath,
  physicalRequestedVariationId,
  variationPay,
} from "../../../../lib/physical-shop";

export const instant = false;

function resolveVariation(product, query) {
  const variations = (Array.isArray(product?.variations) ? product.variations : []).filter(
    (row) => row?.is_active !== false && row?.is_active !== 0,
  );
  const requested = physicalRequestedVariationId(query);
  if (requested === null) {
    return { variations, selected: variations[0] || null, missingQuery: Boolean(variations[0]) };
  }
  const selected = variations.find((row) => Number(row.id) === requested) || null;
  if (!selected && variations[0]) {
    return { variations, selected: variations[0], missingQuery: true };
  }
  return { variations, selected, missingQuery: false };
}

export async function generateMetadata({ params, searchParams }) {
  await connection();
  const { slug } = await params;
  const query = searchParams ? await searchParams : {};
  const product = await loadPhysicalProduct(slug);
  if (!product?.name) notFound();
  const { selected } = resolveVariation(product, query);
  if (!selected) notFound();
  const offer = variationPay(selected);
  const titleName = physicalProductHeading(product, selected);
  const meta = buildMetadata({
    title: physicalProductDocumentTitle(product, selected),
    description: physicalProductMetaDescription(product, selected),
    path: physicalProductPath(product.slug || slug, selected.id),
    image: physicalMediaSrc(selected?.primary_image) || physicalMediaSrc(product.primary_image) || undefined,
    keywords: physicalProductKeywords(product),
    product: { amountIrr: irrFromToman(offer.pay) },
  });
  return {
    ...meta,
    other: {
      product_id: String(selected.id),
      product_name: titleName,
      product_price: String(irrFromToman(offer.pay)),
      availability: Number(selected.quantity) > 0 ? "instock" : "outofstock",
      guarantee: "بدون گارانتی",
      ...(offer.onSale ? { product_old_price: String(irrFromToman(offer.base)) } : {}),
    },
  };
}

export default async function PhysicalProductPage({ params, searchParams }) {
  await connection();
  const { slug } = await params;
  const query = searchParams ? await searchParams : {};
  const product = await loadPhysicalProduct(slug);
  if (!product) notFound();
  const key = decodePhysicalSlug(product.slug || slug);
  const { selected, missingQuery } = resolveVariation(product, query);
  if (!selected) notFound();
  if (missingQuery) redirect(physicalProductPath(key, selected.id));

  let comments = [];
  let related = [];
  try {
    [comments, related] = await Promise.all([
      loadPhysicalProductComments(key),
      loadPhysicalProductRelated(key),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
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

  const approvedComments = Array.isArray(comments)
    ? comments.filter((row) => row?.approved !== false && row?.approved !== 0)
    : [];
  const productPath = physicalProductPath(key, selected.id);
  const category = product?.category;
  const crumbs = [
    { name: "خانه", path: "/" },
    { name: FA.physicalProducts, path: "/physical" },
  ];
  if (category?.slug && category?.name) {
    crumbs.push({ name: category.name, path: physicalCategoryPath(category.slug) });
  }
  crumbs.push({ name: physicalProductHeading(product, selected) || product.name, path: productPath });

  const offer = variationPay(selected);

  return (
    <>
      <ProductMeta
        amountIrr={irrFromToman(offer.pay)}
        availability={Number(selected.quantity) > 0 ? "instock" : "outofstock"}
      />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd
        data={physicalProductJsonLd({
          product,
          variation: selected,
          path: productPath,
          comments: approvedComments,
        })}
      />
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
