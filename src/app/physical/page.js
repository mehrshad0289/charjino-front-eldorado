import { notFound } from "next/navigation";
import CategoryNav from "../../components/eldorado/CategoryNav";
import Footer from "../../components/eldorado/Footer";
import ChatBubble from "../../components/eldorado/ChatBubble";
import ShopNoResults from "../../components/eldorado/ShopNoResults";
import JsonLd from "../../components/seo/json-ld";
import { FA } from "../../components/eldorado/data/faCopy";
import { serverFetch, ApiError } from "../../lib/server-fetcher";
import { apiPaths } from "../../lib/api-paths";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "../../lib/json-ld";
import { encodePhysicalSlug } from "../../lib/physical-shop";

export const instant = false;

export async function generateMetadata() {
  return buildMetadata({
    title: `${FA.physicalProducts} | شارژینو`,
    description: "خرید محصولات فیزیکی از شارژینو.",
    path: "/physical",
  });
}

export default async function PhysicalCategoriesPage() {
  let payload;
  try {
    payload = await serverFetch(apiPaths.physicalCategories);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }

  const categories = Array.isArray(payload?.categories) ? payload.categories : [];

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "خانه", path: "/" },
          { name: FA.physicalProducts, path: "/physical" },
        ])}
      />
      <CategoryNav activeCategory="Physical" />
      <main className="relative py-8">
        <div className="mx-auto w-full max-w-[1208px] px-4 lg:px-6">
          <h1 className="mb-6 text-start text-2xl font-bold">محصولات فیزیکی</h1>
          {categories.length === 0 ? (
            <ShopNoResults title={FA.nothingFound} text={FA.shopEmpty} />
          ) : (
            <ul className="flex flex-col gap-3">
              {categories.map((category) =>
                category?.slug ? (
                  <li key={category.id ?? category.slug}>
                    <a
                      href={`/physical/c/${encodePhysicalSlug(category.slug)}`}
                      className="mt-6 inline-flex h-11 items-center rounded-lg bg-brand px-5 text-sm font-bold text-ink"
                    >
                      {category.name}
                    </a>
                  </li>
                ) : null,
              )}
            </ul>
          )}
        </div>
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
