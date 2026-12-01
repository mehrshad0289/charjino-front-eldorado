import GameShopPage from "../../../../components/eldorado/GameShopPage";
import { noIndexMetadata } from "@/lib/seo";
import { GAME_PAGES } from "../../../../components/eldorado/data/gamePagesData";

/* /steal-a-brainrot-brainrots/i/259 — session 26 template instance of the capture-built shop page
   (see GameShopPage.js + gamePagesData.js for the data provenance: no
   user-pushed capture for this route; seller pool capture-verbatim,
   amounts follow official store tiers where public). */

export const metadata = noIndexMetadata({
  title: "آیتم Steal a Brainrot | شارژینو",
  description: "خرید آیتم Steal a Brainrot از شارژینو.",
  path: "/steal-a-brainrot-brainrots/i/259",
});

export default function Page() {
  return <GameShopPage game={GAME_PAGES["steal-a-brainrot-brainrots"]} />;
}
