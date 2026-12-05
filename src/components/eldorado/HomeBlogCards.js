import Link from "next/link";
import BlogArticleCard from "./BlogArticleCard";
import { FA } from "./data/faCopy";

function uniqueArticles(rows, limit) {
  const seen = new Set();
  const out = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    const href = String(row?.href || "").trim();
    const title = String(row?.title || "").trim();
    if (!href || !title || seen.has(href)) continue;
    seen.add(href);
    out.push(row);
    if (out.length >= limit) break;
  }
  return out;
}

export default function HomeBlogCards({ articles }) {
  const cards = uniqueArticles(articles, 12);
  if (cards.length === 0) return null;

  return (
    <section className="relative z-10 mb-12">
      <div className="mx-auto max-w-[1208px] md:px-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 px-4">
            <h2 className="block text-lg font-bold leading-[27px]">{FA.blog}</h2>
            <Link href="/blog" prefetch className="shrink-0 text-sm font-bold leading-[21px] text-linkblue">
              {FA.blogAll}
            </Link>
          </div>
          <div className="home-blog-scroller max-h-[calc(2*130px+0.75rem)] overflow-x-hidden overflow-y-auto overscroll-y-contain sm:max-h-[calc(2*160px+0.75rem)] md:max-h-[calc(3*160px+1.5rem)]">
            <ul className="grid grid-cols-1 auto-rows-[130px] gap-3 sm:auto-rows-[160px] md:grid-cols-2">
              {cards.map((article) => (
                <BlogArticleCard article={article} compact key={article.href} light loading="lazy" />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
