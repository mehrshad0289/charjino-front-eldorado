import { notFound } from "next/navigation";
import CategoryNav from "../../components/eldorado/CategoryNav";
import Footer from "../../components/eldorado/Footer";
import ChatBubble from "../../components/eldorado/ChatBubble";
import ShopNoResults from "../../components/eldorado/ShopNoResults";
import ShopPagination from "../../components/eldorado/ShopPagination";
import PhysicalProductCard from "../../components/eldorado/PhysicalProductCard";
import JsonLd from "../../components/seo/json-ld";
import CrawlerLinkList from "../../components/seo/crawler-link-list";
import { FA } from "../../components/eldorado/data/faCopy";
import { serverFetch, ApiError } from "../../lib/server-fetcher";
import { apiPaths } from "../../lib/api-paths";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbJsonLd, collectionPageJsonLd, shopHubItemListJsonLd } from "../../lib/json-ld";
import {
  encodePhysicalSlug,
  loadPhysicalHubProducts,
  physicalCategoryIntro,
  physicalCategoryPath,
  physicalVariationCards,
  physicalVariationOffers,
} from "../../lib/physical-shop";

export const instant = false;

export async function generateMetadata() {
  return buildMetadata({
    title: `خرید ${FA.physicalProducts} | شارژینو`,
    description: `خرید ${FA.physicalProducts} از شارژینو.`,
    path: "/physical",
  });
}

export default async function PhysicalCategoriesPage({ searchParams }) {
  const query = searchParams ? await searchParams : {};
  let payload;
  try {
    payload = await serverFetch(apiPaths.physicalCategories);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }

  const categories = Array.isArray(payload?.categories) ? payload.categories : [];
  const hub = await loadPhysicalHubProducts(query);
  const cards = physicalVariationCards(hub.products);
  const offers = [
    ...categories
      .filter((category) => category?.slug && category?.name)
      .map((category) => ({ href: physicalCategoryPath(category.slug), title: category.name })),
    ...physicalVariationOffers(hub.products),
  ];
  const itemList = shopHubItemListJsonLd({
    name: FA.physicalProducts,
    path: "/physical",
    offers,
  });

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "خانه", path: "/" },
          { name: FA.physicalProducts, path: "/physical" },
        ])}
      />
      <JsonLd
        data={collectionPageJsonLd({
          name: FA.physicalProducts,
          description: `خرید ${FA.physicalProducts} از شارژینو.`,
          path: "/physical",
          itemList,
        })}
      />
      <JsonLd data={itemList} />
      <CrawlerLinkList items={offers} label={FA.physicalProducts} />
      <CategoryNav activeCategory="Physical" />
      <main className="relative py-8">
        <div className="mx-auto w-full max-w-[1208px] px-4 lg:px-6">
          <h1 className="mb-6 text-start text-2xl font-bold">{FA.physicalProducts}</h1>
          {categories.length === 0 ? (
            <ShopNoResults title={FA.nothingFound} text={FA.shopEmpty} />
          ) : (
            <ul className="flex flex-col gap-3">
              {categories.map((category) => {
                if (!category?.slug) return null;
                const intro = physicalCategoryIntro(category.description);
                return (
                  <li key={category.id ?? category.slug}>
                    <a
                      href={`/physical/c/${encodePhysicalSlug(category.slug)}`}
                      className="mt-6 inline-flex h-11 items-center rounded-lg bg-brand px-5 text-sm font-bold text-ink"
                    >
                      {category.name}
                    </a>
                    {intro ? (
                      <p className="mt-2 text-start text-[14px] leading-[22px] text-graytext">{intro}</p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-10">
            {cards.length === 0 ? (
              <ShopNoResults title={FA.nothingFound} text={FA.shopEmpty} />
            ) : (
              <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
                {cards.map((card) => (
                  <PhysicalProductCard key={card.key} product={card.product} variation={card.variation} />
                ))}
              </div>
            )}
            <ShopPagination path="/physical" page={hub.meta.current_page} totalPages={hub.meta.last_page} />
          </div>
        </div>
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
