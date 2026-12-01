import GameShopPage from "../../../../components/eldorado/GameShopPage";
import { noIndexMetadata } from "@/lib/seo";
import { GAME_PAGES } from "../../../../components/eldorado/data/gamePagesData";

/* /aion-2-kinah/g/360 — session 26 template instance of the capture-built shop page
   (see GameShopPage.js + gamePagesData.js for the data provenance: no
   user-pushed capture for this route; seller pool capture-verbatim,
   amounts follow official store tiers where public). */

export const metadata = noIndexMetadata({
  title: "خرید Kinah Aion 2 | شارژینو",
  description: "خرید ارز Aion 2 از شارژینو.",
  path: "/aion-2-kinah/g/360",
});

export default function Page() {
  return <GameShopPage game={GAME_PAGES["aion-2-kinah"]} />;
}
