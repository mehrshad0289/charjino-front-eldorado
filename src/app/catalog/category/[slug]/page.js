import { notFound, redirect } from "next/navigation";
import CategoryNav from "../../../../components/eldorado/CategoryNav";
import PopularGames from "../../../../components/eldorado/PopularGames";
import Footer from "../../../../components/eldorado/Footer";
import ChatBubble from "../../../../components/eldorado/ChatBubble";
import { serverFetch, ApiError } from "../../../../lib/server-fetcher";
import { apiPaths } from "../../../../lib/api-paths";
import { productHref } from "../../../../lib/format-toman";
import { storefrontGroupHref, storefrontProductHref } from "../../../../lib/gift-card-shop";
import { buildMetadata } from "@/lib/seo";
import { cleanPublicLabel } from "../../../../lib/public-label";

export const instant = false;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const groupHref = storefrontGroupHref(slug);
  if (groupHref) return {};
  try {
    const payload = await serverFetch(apiPaths.catalogCategory(slug));
    const title = cleanPublicLabel(payload?.category?.title || payload?.category?.name);
    if (!title) notFound();
    return buildMetadata({
      title: `${title} | شارژینو`,
      description: `خرید ${title} از شارژینو با پرداخت تومانی.`,
      path: `/catalog/category/${encodeURIComponent(slug)}`,
    });
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }
}

export default async function CatalogCategoryPage({ params }) {
  const { slug } = await params;
  const groupHref = storefrontGroupHref(slug);
  if (groupHref) redirect(groupHref);
  let payload;
  try {
    payload = await serverFetch(apiPaths.catalogCategory(slug));
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }
  if (!payload?.category) notFound();
  const category = payload?.category || { title: slug };
  const products = Array.isArray(payload?.products) ? payload.products : [];
  const seen = new Set();
  const items = [];
  for (const row of products) {
    if (!row?.handle || !row?.title) continue;
    const href = storefrontProductHref(row) || productHref(row.handle);
    if (!href) continue;
    const key = href;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({
      key,
      name: row.title,
      tag: category.title || row.categoryName || "",
      img: row.thumbnail || "",
      href,
    });
  }

  return (
    <>
      <CategoryNav />
      <main className="relative py-8">
        <div className="mx-auto max-w-[1208px] px-4 md:px-6">
          <h1 className="mb-6 text-2xl font-bold">{category.title || slug}</h1>
        </div>
        <PopularGames items={items} title={null} />
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
