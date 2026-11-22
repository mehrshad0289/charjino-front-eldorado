import HelpCenterShell from "./HelpCenterChrome";
import { HELP_COPY, HELP_HOME_COLLECTIONS, HELP_MOST_VIEWED } from "./data/helpIndex";
import { HelpCenterArticleList, HelpCenterCardGrid, HelpCenterHero, HelpCenterSectionTitle, HelpCenterStillNeed } from "./HelpCenterUi";

export default function HelpCenterHome() {
  return (
    <HelpCenterShell hero={<HelpCenterHero />}>
      <main id="docs-main" className="mx-auto flex min-h-full w-full max-w-[830px] flex-col pb-16 pt-8">
        <div className="flex flex-col gap-12">
          <section>
            <HelpCenterSectionTitle>{HELP_COPY.mostViewed}</HelpCenterSectionTitle>
            <HelpCenterArticleList items={HELP_MOST_VIEWED} />
          </section>
          <section>
            <HelpCenterSectionTitle>{HELP_COPY.collections}</HelpCenterSectionTitle>
            <HelpCenterCardGrid items={HELP_HOME_COLLECTIONS} />
          </section>
          <HelpCenterStillNeed />
        </div>
      </main>
    </HelpCenterShell>
  );
}
