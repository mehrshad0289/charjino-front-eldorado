import CategoryNav from "../../../components/eldorado/CategoryNav";
import Footer from "../../../components/eldorado/Footer";
import ChatBubble from "../../../components/eldorado/ChatBubble";
import GamesShopSearch from "../../../components/eldorado/GamesShopSearch";
import { FA } from "../../../components/eldorado/data/faCopy";
import { CONSOLE_PLATFORMS } from "../../../lib/console-games";

import { metadataFromSeo, resolveShopCategorySeo } from "../../../lib/shop-seo";
import JsonLd from "../../../components/seo/json-ld";
import { breadcrumbJsonLd, collectionPageJsonLd, shopHubItemListJsonLd } from "@/lib/json-ld";
import CrawlerLinkList from "../../../components/seo/crawler-link-list";
import { loadIndexableGameKeyCards } from "../../../lib/game-key-shop";

export const instant = false;

export async function generateMetadata() {
  const seo = await resolveShopCategorySeo("games");
  return metadataFromSeo(
    seo || {
      title: "خرید بازی کنسول با تومان | شارژینو",
      description: "خرید بازی کنسول از آگهی‌های شارژینو با پرداخت تومانی. دیسک، کارتریج، اکانت و راک پیشنهاد فروشنده‌ها است.",
      path: "/shop/games",
    },
  );
}

export default async function GamesShopPage() {
  const seo = await resolveShopCategorySeo("games");
  const keyCards = await loadIndexableGameKeyCards(24);
  const title = seo?.h1 || FA.games;
  const description =
    seo?.body ||
    seo?.description ||
    "کنسول را انتخاب کنید. تب بازی آگهی‌های دیسک، کارتریج، اکانت و راک است. شارژ با آیدی، آیتم و ارز داخل بازی در دستهٔ خودشان می‌مانند.";
  const keyList = shopHubItemListJsonLd({
    name: "کلید بازی",
    path: "/shop/games",
    offers: keyCards.map((item) => ({ href: item.href, title: item.name })),
  });
  return (
    <div className="min-h-screen bg-page text-ink">
      <JsonLd data={breadcrumbJsonLd([{ name: "خانه", path: "/" }, { name: title, path: "/shop/games" }])} />
      <JsonLd data={collectionPageJsonLd({ name: title, description, path: "/shop/games", itemList: keyList })} />
      <JsonLd data={keyList} />
      <CrawlerLinkList
        items={keyCards.map((item) => ({ href: item.href, title: item.name }))}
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
      </main>
      <Footer />
      <ChatBubble />
    </div>
  );
}
