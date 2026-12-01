import GameShopPage from "../../../../components/eldorado/GameShopPage";
import { noIndexMetadata } from "@/lib/seo";
import { GAME_PAGES } from "../../../../components/eldorado/data/gamePagesData";

/* /arc-raiders-items/i/319 — session 26 template instance of the capture-built shop page
   (see GameShopPage.js + gamePagesData.js for the data provenance: no
   user-pushed capture for this route; seller pool capture-verbatim,
   amounts follow official store tiers where public). */

export const metadata = noIndexMetadata({
  title: "آیتم Arc Raiders | شارژینو",
  description: "خرید آیتم Arc Raiders از شارژینو.",
  path: "/arc-raiders-items/i/319",
});

export default function Page() {
  return <GameShopPage game={GAME_PAGES["arc-raiders-items"]} />;
}
