import Link from "next/link";
import HelpCenterShell from "./HelpCenterChrome";
import { getCollection, HELP_COPY } from "./data/helpIndex";
import { HelpCenterBreadcrumb } from "./HelpCenterUi";

function Blocks({ body }) {
  return (body || []).map((block, i) => {
    if (block.type === "h2") {
      return (
        <h2 key={i} className="mb-3 mt-8 text-[22px] font-semibold leading-[27.5px]">
          {block.text}
        </h2>
      );
    }
    if (block.type === "ol") {
      return (
        <ol key={i} className="mb-4 list-decimal space-y-2 ps-6">
          {block.items.map((item) => (
            <li key={item} className="text-[15px] leading-[23.25px]">
              {item}
            </li>
          ))}
        </ol>
      );
    }
    if (block.type === "ul") {
      return (
        <ul key={i} className="mb-4 list-disc space-y-2 ps-6">
          {block.items.map((item) => (
            <li key={item} className="text-[15px] leading-[23.25px]">
              {item}
            </li>
          ))}
        </ul>
      );
    }
    if (block.type === "links") {
      return (
        <ul key={i} className="mb-4 list-disc space-y-2 ps-6">
          {block.items.map((item) => (
            <li key={item.href} className="text-[15px] leading-[23.25px]">
              <Link href={item.href} className="text-[rgb(2,88,217)] underline">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      );
    }
    return (
      <p key={i} className="mb-4 text-[15px] leading-[23.25px]">
        {block.text}
      </p>
    );
  });
}

export default function HelpCenterArticle({ article }) {
  const col = article.collection ? getCollection(article.collection) : null;
  const crumbs = [{ href: "/support", label: HELP_COPY.allCollections }];
  if (col) crumbs.push({ href: `/support/collections/${col.slug}`, label: col.title });
  crumbs.push({ label: article.title });

  return (
    <HelpCenterShell activeSlug={article.slug}>
      <article className="mx-auto w-full max-w-[830px] pb-16 pt-8">
        <HelpCenterBreadcrumb items={crumbs} />
        <header className="mb-8 border-b-[0.8px] border-[rgba(26,26,26,0.15)] pb-8">
          <h1 className="mb-3 text-[36px] font-semibold leading-[40.32px]">{article.title}</h1>
          {article.description ? <p className="mb-6 text-[18px] leading-[27.9px] text-[rgb(89,89,89)]">{article.description}</p> : null}
          {article.updated ? <time className="text-[13px] leading-[18.2px] text-[rgb(89,89,89)]">{article.updated}</time> : null}
        </header>
        <div>
          <Blocks body={article.body} />
        </div>
      </article>
    </HelpCenterShell>
  );
}
