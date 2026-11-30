import { notFound } from "next/navigation";
import CategoryNav from "../../../../components/eldorado/CategoryNav";
import Footer from "../../../../components/eldorado/Footer";
import ChatBubble from "../../../../components/eldorado/ChatBubble";
import PhysicalCategoryBrowser from "../../../../components/eldorado/PhysicalCategoryBrowser";
import JsonLd from "../../../../components/seo/json-ld";
import { FA } from "../../../../components/eldorado/data/faCopy";
import { encodePhysicalSlug, findPhysicalNode, loadPhysicalShelf, physicalCategoryPath } from "../../../../lib/physical-shop";
import { buildMetadata, notFoundMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "../../../../lib/json-ld";

export const instant = false;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const shelf = await loadPhysicalShelf(slug);
  if (!shelf) {
    return notFoundMetadata({
      title: "دسته پیدا نشد | شارژینو",
      description: "این دسته در محصولات فیزیکی شارژینو پیدا نشد.",
    });
  }
  const node = findPhysicalNode(shelf.tree, shelf.activeSlug);
  const name = node?.name || shelf.tree?.name || FA.physicalProducts;
  return buildMetadata({
    title: `${name} | شارژینو`,
    description: `خرید ${name} از شارژینو`,
    path: physicalCategoryPath(shelf.activeSlug),
  });
}

export default async function PhysicalCategoryPage({ params }) {
  const { slug } = await params;
  const shelf = await loadPhysicalShelf(slug);
  if (!shelf) notFound();
  const node = findPhysicalNode(shelf.tree, shelf.activeSlug);
  const title = node?.name || shelf.tree?.name || slug;

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "خانه", path: "/" },
          { name: FA.physicalProducts, path: "/physical" },
          { name: title, path: `/physical/c/${encodePhysicalSlug(shelf.activeSlug)}` },
        ])}
      />
      <CategoryNav activeCategory="Physical" />
      <main className="relative">
        <div className="mx-auto w-full max-w-[1208px] px-4 pt-8 lg:px-6">
          <h1 className="text-start text-[30px] font-semibold leading-9">{title}</h1>
        </div>
        <PhysicalCategoryBrowser
          tree={shelf.tree}
          activeSlug={shelf.activeSlug}
          products={shelf.products}
          variationName={shelf.variationName}
        />
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
