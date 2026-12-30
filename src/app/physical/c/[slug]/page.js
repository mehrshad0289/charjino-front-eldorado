import { notFound } from "next/navigation";
import CategoryNav from "../../../../components/eldorado/CategoryNav";
import Footer from "../../../../components/eldorado/Footer";
import ChatBubble from "../../../../components/eldorado/ChatBubble";
import PhysicalCategoryBrowser from "../../../../components/eldorado/PhysicalCategoryBrowser";
import JsonLd from "../../../../components/seo/json-ld";
import CrawlerLinkList from "../../../../components/seo/crawler-link-list";
import { FA } from "../../../../components/eldorado/data/faCopy";
import {
  findPhysicalNode,
  loadPhysicalCategoryListing,
  physicalCategoryIntro,
  physicalCategoryPath,
  physicalSeoDescription,
  physicalVariationOffers,
} from "../../../../lib/physical-shop";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbJsonLd, collectionPageJsonLd, shopHubItemListJsonLd } from "../../../../lib/json-ld";

export const instant = false;

export async function generateMetadata({ params, searchParams }) {
  const { slug } = await params;
  const query = searchParams ? await searchParams : {};
  const listing = await loadPhysicalCategoryListing(slug, query);
  if (!listing) notFound();
  const node = findPhysicalNode(listing.tree, listing.activeSlug);
  const name = node?.name || listing.tree?.name || FA.physicalProducts;
  return buildMetadata({
    title: `خرید ${name} | شارژینو`,
    description: physicalSeoDescription(node?.description, `خرید ${name} از شارژینو.`),
    path: physicalCategoryPath(listing.activeSlug),
  });
}

export default async function PhysicalCategoryPage({ params, searchParams }) {
  const { slug } = await params;
  const query = searchParams ? await searchParams : {};
  const listing = await loadPhysicalCategoryListing(slug, query);
  if (!listing) notFound();
  const node = findPhysicalNode(listing.tree, listing.activeSlug);
  const title = node?.name || listing.tree?.name || slug;
  const description = physicalCategoryIntro(node?.description);
  const categoryPath = physicalCategoryPath(listing.activeSlug);
  const offers = physicalVariationOffers(listing.products);
  const itemList = shopHubItemListJsonLd({
    name: title,
    path: categoryPath,
    offers,
  });

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "خانه", path: "/" },
          { name: FA.physicalProducts, path: "/physical" },
          { name: title, path: categoryPath },
        ])}
      />
      <JsonLd
        data={collectionPageJsonLd({
          name: title,
          description: description || `خرید ${title} از شارژینو.`,
          path: categoryPath,
          itemList,
        })}
      />
      <JsonLd data={itemList} />
      <CrawlerLinkList items={offers} label={title} />
      <CategoryNav activeCategory="Physical" />
      <main className="relative">
        <div className="mx-auto w-full max-w-[1208px] px-4 pt-8 lg:px-6">
          <h1 className="text-start text-[30px] font-semibold leading-9">{title}</h1>
          {description ? (
            <p className="mt-3 max-w-3xl text-start text-[14px] leading-[22px] text-graytext">{description}</p>
          ) : null}
        </div>
        <PhysicalCategoryBrowser
          tree={listing.tree}
          activeSlug={listing.activeSlug}
          products={listing.products}
          variationName={listing.variationName}
          attributes={listing.attributes}
          variation={listing.variation}
          meta={listing.meta}
          query={listing.query}
        />
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
