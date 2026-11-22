import HelpCenterShell from "./HelpCenterChrome";
import { HELP_COPY } from "./data/helpIndex";
import { HelpCenterArticleList, HelpCenterBreadcrumb, HelpCenterCardGrid, HelpCenterSectionTitle } from "./HelpCenterUi";

export default function HelpCenterCollection({ collection, parent }) {
  const crumbs = [{ href: "/support", label: HELP_COPY.allCollections }];
  if (parent) crumbs.push({ href: `/support/collections/${parent.slug}`, label: parent.title });
  crumbs.push({ label: collection.title });

  const children = collection.children || [];
  const articles = collection.articles || [];
  const count = children.length ? children.reduce((n, c) => n + (c.articles?.length || 0), 0) : articles.length;

  return (
    <HelpCenterShell>
      <article className="mx-auto w-full max-w-[830px] pb-16 pt-8">
        <header className="mb-8">
          <HelpCenterBreadcrumb items={crumbs} />
          <h1 className="mb-3 text-[40px] font-semibold leading-[44.8px] text-[rgb(26,26,26)]">{collection.title}</h1>
          <p className="text-[18px] leading-[27.9px] text-[rgb(89,89,89)]">{collection.summary}</p>
          {count ? <div className="mt-3 text-[14px] text-[rgb(89,89,89)]">{HELP_COPY.articlesCount(count)}</div> : null}
        </header>

        {children.length > 0 ? (
          <section className="mb-12">
            <HelpCenterSectionTitle>{HELP_COPY.collections}</HelpCenterSectionTitle>
            <HelpCenterCardGrid items={children} />
          </section>
        ) : null}

        {articles.length > 0 ? (
          <section>
            <HelpCenterArticleList items={articles} showSummary />
          </section>
        ) : null}
      </article>
    </HelpCenterShell>
  );
}
