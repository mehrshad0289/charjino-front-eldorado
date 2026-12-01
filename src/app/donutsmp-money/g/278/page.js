import GameShopPage from "../../../../components/eldorado/GameShopPage";
import { noIndexMetadata } from "@/lib/seo";
import { GAME_PAGES } from "../../../../components/eldorado/data/gamePagesData";

/* /donutsmp-money/g/278 — session 26 template instance of the capture-built shop page
   (see GameShopPage.js + gamePagesData.js for the data provenance: no
   user-pushed capture for this route; seller pool capture-verbatim,
   amounts follow official store tiers where public). */

export const metadata = noIndexMetadata({
  title: "ارز DonutSMP | شارژینو",
  description: "خرید ارز DonutSMP از شارژینو.",
  path: "/donutsmp-money/g/278",
});

export default function Page() {
  return <GameShopPage game={GAME_PAGES["donutsmp-money"]} />;
}
