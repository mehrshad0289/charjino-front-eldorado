import { Suspense } from "react";
import CategoryNav from "../components/eldorado/CategoryNav";
import Hero from "../components/eldorado/Hero";
import PopularCards from "../components/eldorado/PopularCards";
import RecentlyViewed from "../components/eldorado/RecentlyViewed";
import HowBuyingWorks from "../components/eldorado/HowBuyingWorks";
import RobloxCurrencies from "../components/eldorado/RobloxCurrencies";
import PopularGames from "../components/eldorado/PopularGames";
import ChatBubble from "../components/eldorado/ChatBubble";
import TradingSection from "../components/eldorado/TradingSection";
import GuaranteeCards from "../components/eldorado/GuaranteeCards";
import HomeBlogCards from "../components/eldorado/HomeBlogCards";
import Footer from "../components/eldorado/Footer";
import { getCatalogHome, mapCurrencyCards, mapPopularCards, mapPopularGames } from "../lib/catalog-home";
import { loadRecentlyViewed } from "../lib/recently-viewed";
import { loadBlogHub } from "../lib/blog";
import { getAccessToken } from "@/lib/auth-cookies";
import { needsAccessRefresh } from "@/lib/jwt-exp";
import JsonLd from "../components/seo/json-ld";
import { howToJsonLd, shopHubItemListJsonLd } from "../lib/json-ld";
import { HOW_BUYING_STEPS } from "../components/eldorado/HowBuyingWorks";
import { homeMetadata } from "@/lib/seo";
import CrawlerLinkList from "../components/seo/crawler-link-list";
import { loadIndexableGameKeyCards } from "../lib/game-key-shop";

export const instant = false;
export const metadata = homeMetadata();

async function HomeGameKeyCrawlerLinks() {
  const gameKeys = await loadIndexableGameKeyCards(24);
  return (
    <CrawlerLinkList
      items={gameKeys.map((item) => ({ href: item.href, title: item.name }))}
      label="کلید بازی"
    />
  );
}

async function HomeBlogSection() {
  const blog = await loadBlogHub(1, 12);
  const blogCards = [blog.featured, ...(blog.latest || [])].filter(Boolean);
  return (
    <>
      <CrawlerLinkList items={blogCards} label="بلاگ" />
      <JsonLd
        data={shopHubItemListJsonLd({
          name: "بلاگ شارژینو",
          path: "/blog",
          offers: blogCards,
        })}
      />
      <HomeBlogCards articles={blogCards} />
    </>
  );
}

async function loadHomeRecent() {
  const token = await getAccessToken();
  if (!token || needsAccessRefresh(token)) return [];
  return loadRecentlyViewed();
}

export default async function Home() {
  const [home, recentlyViewed] = await Promise.all([getCatalogHome(), loadHomeRecent()]);
  const catalog = home.ok ? home.data : {};
  const popularCards = mapPopularCards(catalog);
  const popularGames = mapPopularGames(catalog);
  const currency = mapCurrencyCards(catalog);
  const popularTitle = typeof catalog.popularTitle === "string" ? catalog.popularTitle.trim() : "";

  return (
    <>
      <JsonLd data={howToJsonLd({ name: "خرید مطمئن از شارژینو", steps: HOW_BUYING_STEPS })} />
      <CategoryNav />
      <main className="relative">
        <Hero />
        <div className="relative z-10">
          <PopularCards items={popularCards} title={popularTitle} />
          <Suspense fallback={null}>
            <HomeGameKeyCrawlerLinks />
          </Suspense>
          <RecentlyViewed items={recentlyViewed} />
          <div className="hidden md:block">
            <RobloxCurrencies big={currency.big} items={currency.small} />
          </div>
          <PopularGames items={popularGames} />
          <Suspense fallback={null}>
            <HomeBlogSection />
          </Suspense>
          <HowBuyingWorks />
          <TradingSection />
          <GuaranteeCards />
        </div>
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
