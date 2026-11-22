import Link from "next/link";
import { HELP_COPY, HELP_IMG } from "./data/helpIndex";
import { ChevronGlyph, PaperGlyph, SearchGlyph } from "./HelpCenterIcons";

export function HelpCenterSectionTitle({ children }) {
  return <h2 className="mb-4 text-[22px] font-semibold leading-[28.6px] text-[rgb(26,26,26)]">{children}</h2>;
}

export function HelpCenterSearchField({ variant = "hero" }) {
  const hero = variant === "hero";
  return (
    <Link
      href="/support"
      aria-label={HELP_COPY.searchArticles}
      className={
        hero
          ? "flex h-[49px] w-full items-center gap-3 rounded-lg border-[0.8px] border-[rgba(26,26,26,0.15)] bg-white px-4 py-3 text-start text-[15px] leading-[23.25px] text-[rgb(89,89,89)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
          : "flex h-[30px] min-w-[140px] items-center justify-between gap-3 rounded-lg border-[0.8px] border-white/15 bg-white/5 px-4 text-[14px] leading-[21.7px] text-white/78"
      }
    >
      {hero ? (
        <span className="flex text-[rgb(89,89,89)]" aria-hidden="true">
          <SearchGlyph />
        </span>
      ) : null}
      <span className="grow">{hero ? HELP_COPY.searchArticles : HELP_COPY.search}</span>
      <kbd className="text-[12px] font-medium leading-3" style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}>
        Ctrl K
      </kbd>
    </Link>
  );
}

export function HelpCenterHero() {
  return (
    <header
      className="flex min-h-[245px] items-end justify-center bg-black bg-cover bg-center px-8 py-16 text-center"
      style={{ backgroundImage: `url("${HELP_IMG.hero}")` }}
      data-testid="docs-home-hero"
    >
      <div className="flex w-[760px] max-w-full flex-col items-center">
        <h1 className="max-w-[696px] text-[60px] font-medium leading-[67.2px] text-white">{HELP_COPY.howCanWeHelp}</h1>
        <div className="mt-12 w-[640px] max-w-full">
          <HelpCenterSearchField variant="hero" />
        </div>
      </div>
    </header>
  );
}

export function HelpCenterCard({ href, title, summary, icon }) {
  return (
    <div
      className="flex flex-col rounded-lg border-[0.8px] border-[rgba(26,26,26,0.15)] bg-white"
      data-testid="docs-home-collection-card"
    >
      <span className="mx-6 mt-6 flex h-6 w-6" aria-hidden="true">
        <img src={icon} alt="" className="size-6 object-contain" />
      </span>
      <div className="flex flex-col gap-1 px-6 pb-6 pt-4">
        <Link href={href} className="block text-[15px] font-semibold leading-[19.5px] text-[rgb(26,26,26)]">
          {title}
        </Link>
        {summary ? <p className="text-[13px] leading-[19.5px] text-[rgb(89,89,89)]">{summary}</p> : null}
      </div>
    </div>
  );
}

export function HelpCenterCardGrid({ items }) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-3" role="list">
      {items.map((item) => (
        <div key={item.slug || item.href} role="listitem">
          <HelpCenterCard
            href={item.href || `/support/collections/${item.slug}`}
            title={item.title}
            summary={item.summary}
            icon={item.icon}
          />
        </div>
      ))}
    </div>
  );
}

export function HelpCenterArticleRow({ href, title, summary }) {
  return (
    <div role="listitem" className="border-b-[0.8px] border-[rgba(26,26,26,0.1)] last:border-b-0">
      <Link href={href} className="-mx-3 grid items-center gap-3 rounded-lg px-3 py-2" style={{ gridTemplateColumns: "1fr 20px" }}>
        <span>
          <span className={`block font-semibold text-[rgb(26,26,26)] ${summary ? "text-[16px] leading-[24.8px]" : "text-[14px] leading-[21.7px]"}`}>
            {title}
          </span>
          {summary ? <span className="mt-0.5 block text-[14px] leading-[21.7px] text-[rgb(89,89,89)]">{summary}</span> : null}
        </span>
        <span className="flex text-[#ffc950]" aria-hidden="true">
          <PaperGlyph />
        </span>
      </Link>
    </div>
  );
}

export function HelpCenterArticleList({ items, showSummary = false }) {
  return (
    <div role="list">
      {items.map((row) => (
        <HelpCenterArticleRow
          key={row.slug || row.href}
          href={row.href}
          title={row.title}
          summary={showSummary ? row.summary : undefined}
        />
      ))}
    </div>
  );
}

export function HelpCenterBreadcrumb({ items }) {
  return (
    <nav aria-label="مسیر صفحه" className="mb-6 flex flex-wrap items-center gap-2 text-[14px] text-[rgb(89,89,89)]">
      {items.map((item, i) => {
        const last = i === items.length - 1;
        return (
          <span key={`${item.label}-${i}`} className="flex items-center gap-2">
            {last || !item.href ? (
              <span className="text-[rgb(26,26,26)]">{item.label}</span>
            ) : (
              <Link href={item.href} className="hover:underline">
                {item.label}
              </Link>
            )}
            {last ? null : (
              <span className="flex rtl:rotate-180" aria-hidden="true">
                <ChevronGlyph />
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function HelpCenterStillNeed() {
  return (
    <section className="rounded-lg border-[0.8px] border-[rgba(26,26,26,0.15)] bg-black p-6 text-center text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
      <h2 className="mb-4 text-[22px] font-semibold leading-[28.6px]">{HELP_COPY.stillNeed}</h2>
      <div className="text-[15px] leading-[23.25px]">{HELP_COPY.stillDesc}</div>
      <Link
        href="/contact-us"
        className="mt-6 inline-flex rounded-[6px] bg-[rgb(255,201,80)] px-4 py-2 text-[15px] font-semibold leading-[23.25px] text-black"
      >
        {HELP_COPY.contact}
      </Link>
    </section>
  );
}
