import Link from "next/link";
import CategoryNav from "../../components/eldorado/CategoryNav";
import ChatBubble from "../../components/eldorado/ChatBubble";
import Footer from "../../components/eldorado/Footer";
import ShopNoResults from "../../components/eldorado/ShopNoResults";
import { FA } from "../../components/eldorado/data/faCopy";
import { rewriteGiftSearchItems } from "../../lib/gift-card-shop";
import { mapSmartSearchItems, rankMegaHits, uniqueMegaGames } from "../../lib/mega-gift-search";
import { loadGlobalSearchHubHits } from "../../lib/shop-search-hubs";
import { loadPhysicalSearchHits } from "../../lib/physical-search";
import { apiPaths } from "../../lib/api-paths";
import { serverFetch, ApiError } from "../../lib/server-fetcher";
import { buildMetadata } from "@/lib/seo";
import { hotjarSuppress } from "@/lib/hotjar";

export const instant = false;

const SEARCH_LABELS = {
  giftCards: FA.giftCards,
  topUps: FA.topUps,
  currency: FA.currency,
  accounts: FA.accounts,
  items: FA.items,
  boosting: FA.boosting,
  games: FA.games,
  physicalProducts: FA.physicalProducts,
};

const MEGA_LABELS = {
  "Gift cards": FA.giftCards,
  "Top ups": FA.topUps,
  Accounts: FA.accounts,
  Items: FA.items,
  Currency: FA.currency,
  Games: FA.games,
  Boosting: FA.boosting,
};

function searchQuery(value) {
  return String(value || "").trim().slice(0, 100);
}

export async function generateMetadata({ searchParams }) {
  const q = searchQuery((await searchParams)?.q);
  return buildMetadata({
    title: q ? `جستجو: ${q} | شارژینو` : "جستجو | شارژینو",
    description: q ? `نتایج جستجوی «${q}» در شارژینو.` : "جستجوی گیفت کارت، شارژ بازی، کنسول بازی و اکانت در شارژینو.",
    path: q ? `/search?q=${encodeURIComponent(q)}` : "/search",
    noIndex: true,
    follow: true,
  });
}

export default async function SearchPage({ searchParams }) {
  const q = searchQuery((await searchParams)?.q);
  let items = [];
  let failed = false;
  if (q.length >= 1) {
    const hubPromise = loadGlobalSearchHubHits(q, MEGA_LABELS);
    const physicalPromise = loadPhysicalSearchHits(q, 12).catch((error) => {
      if (error instanceof ApiError && error.statusCode === 404) return [];
      return [];
    });
    try {
      const [data, hubHits, physicalHits] = await Promise.all([
        serverFetch(apiPaths.smartSearch({ q, mode: "products", perPage: 30 })),
        hubPromise,
        physicalPromise,
      ]);
      const apiHits = mapSmartSearchItems(rewriteGiftSearchItems(data?.items), SEARCH_LABELS, q);
      items = rankMegaHits(uniqueMegaGames([...physicalHits, ...hubHits, ...apiHits]), q);
    } catch (error) {
      failed = !(error instanceof ApiError && error.statusCode === 404);
      const physicalHits = await physicalPromise;
      if (failed) {
        try {
          items = rankMegaHits(uniqueMegaGames([...physicalHits, ...(await hubPromise)]), q);
          failed = items.length === 0;
        } catch {
          items = physicalHits;
          failed = items.length === 0;
        }
      } else {
        items = physicalHits;
      }
    }
  }

  return (
    <>
      <CategoryNav />
      <main className="relative py-8">
        <div className="mx-auto w-full max-w-[1208px] px-4 md:px-6">
          <h1 className="mb-6 text-2xl font-bold">{q ? `نتایج «${q}»` : "جستجو"}</h1>
          <form action="/search" method="get" className="mb-8">
            <label className="sr-only" htmlFor="shop-search">
              {FA.search}
            </label>
            <input
              id="shop-search"
              name="q"
              type="search"
              defaultValue={q}
              placeholder={FA.search}
              className="flex h-[42px] w-full items-center rounded-lg border-2 border-searchstroke bg-searchbg px-3 text-sm outline-none"
              {...hotjarSuppress}
            />
          </form>
          {failed ? <p className="text-sm text-graytext">اتصال به سرور برقرار نشد.</p> : null}
          {q.length >= 1 && !failed && items.length === 0 ? (
            <ShopNoResults title={FA.nothingFound} text={FA.nothingFoundHint} />
          ) : null}
          {items.length > 0 ? (
            <ul className="flex flex-col">
              {items.map((row) => (
                <li key={`${row.href}-${row.name}`}>
                  <Link href={row.href || "/"} className="flex items-center gap-4 py-[11px] text-sm leading-[21px]">
                    {row.img ? (
                      <span className="h-8 w-8 shrink-0 overflow-hidden rounded-lg">
                        <img src={row.img} alt="" width="32" height="32" className="block h-8 w-8 object-cover align-middle" />
                      </span>
                    ) : null}
                    <span className="min-w-0 flex-1 truncate text-base text-ink hover:underline" dir="auto">
                      {row.name}
                    </span>
                    {row.category ? <span className="shrink-0 text-sm text-graytext">{row.category}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
