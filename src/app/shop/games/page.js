import { notFound } from "next/navigation";
import CategoryNav from "../../../components/eldorado/CategoryNav";
import Footer from "../../../components/eldorado/Footer";
import ChatBubble from "../../../components/eldorado/ChatBubble";
import GamesShopSearch from "../../../components/eldorado/GamesShopSearch";
import GameKeyProductGrid from "../../../components/eldorado/GameKeyProductGrid";
import GameKeyInfiniteList from "../../../components/eldorado/GameKeyInfiniteList";
import ShopPagination from "../../../components/eldorado/ShopPagination";
import { FA } from "../../../components/eldorado/data/faCopy";
import { CONSOLE_PLATFORMS } from "../../../lib/console-games";
import { GAME_KEY_PAGE_SIZE, loadGameKeyProducts } from "../../../lib/game-key-shop";
import { parseShopPage, shopPageHref } from "../../../lib/shop-pagination";
import { metadataFromSeo, resolveShopCategorySeo } from "../../../lib/shop-seo";
import JsonLd from "../../../components/seo/json-ld";
import { breadcrumbJsonLd, collectionPageJsonLd, shopHubItemListJsonLd } from "@/lib/json-ld";
import CrawlerLinkList from "../../../components/seo/crawler-link-list";

export const instant = false;

export async function generateMetadata({ searchParams }) {
  const query = searchParams ? await searchParams : {};
  const page = parseShopPage(query.page);
  const seo = await resolveShopCategorySeo("games");
  return metadataFromSeo({
    ...(seo || {
      title: "خرید بازی کنسول با تومان | شارژینو",
      description: "خرید بازی کنسول از آگهی‌های شارژینو با پرداخت تومانی. دیسک، کارتریج، اکانت و راک پیشنهاد فروشنده‌ها است.",
    }),
    path: shopPageHref("/shop/games", page),
  });
}

export default async function GamesShopPage({ searchParams }) {
  const query = searchParams ? await searchParams : {};
  const page = parseShopPage(query.page);
  const seo = await resolveShopCategorySeo("games");
  const keys = await loadGameKeyProducts({ page, perPage: GAME_KEY_PAGE_SIZE });
  if (page > 1 && keys.items.length === 0) notFound();
  const title = seo?.h1 || FA.games;
  const description =
    seo?.body ||
    seo?.description ||
    "کنسول را انتخاب کنید. تب بازی آگهی‌های دیسک، کارتریج، اکانت و راک است. شارژ با آیدی، آیتم و ارز داخل بازی در دستهٔ خودشان می‌مانند.";
  const path = shopPageHref("/shop/games", page);
  const keyList = shopHubItemListJsonLd({
    name: "کلید بازی",
    path,
    offers: keys.items.map((item) => ({ href: item.href, title: item.name })),
  });
  return (
    <div className="min-h-screen bg-page text-ink">
      <JsonLd data={breadcrumbJsonLd([{ name: "خانه", path: "/" }, { name: title, path: "/shop/games" }])} />
      <JsonLd data={collectionPageJsonLd({ name: title, description, path, itemList: keyList })} />
      <JsonLd data={keyList} />
      <CrawlerLinkList
        items={keys.items.map((item) => ({ href: item.href, title: item.name }))}
        label="کلید بازی"
      />
      <CategoryNav activeCategory="Games" />
      <main className="mx-auto w-full max-w-[1048px] px-4 py-8">
        <h1 className="text-[30px] font-semibold leading-[36px]">{title}</h1>
        <p className="mt-2 max-w-[640px] text-[15px] leading-7 text-graytext">{description}</p>
        <GamesShopSearch
          consoles={CONSOLE_PLATFORMS.map((console) => ({
            name: console.title,
            nameEn: console.key,
            img: console.image,
            href: `/shop/games/${console.key}`,
            text: console.text,
            searchText: `${console.title} ${console.key} ${console.text}`,
          }))}
        />
        {keys.items.length ? (
          <div className="mt-8">
            <GameKeyProductGrid items={keys.items} eagerCount={page === 1 ? 4 : 0} />
            <GameKeyInfiniteList page={keys.page} totalPages={keys.totalPages} />
            <ShopPagination path="/shop/games" page={keys.page} totalPages={keys.totalPages} />
          </div>
        ) : null}
      </main>
      <Footer />
      <ChatBubble />
    </div>
  );
}
