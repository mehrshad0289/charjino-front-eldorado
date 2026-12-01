import GameShopPage from "../../../../components/eldorado/GameShopPage";
import { noIndexMetadata } from "@/lib/seo";
import { GAME_PAGES } from "../../../../components/eldorado/data/gamePagesData";

/* /mm2-shop/i/204-2-0 — session 26 template instance of the capture-built shop page
   (see GameShopPage.js + gamePagesData.js for the data provenance: no
   user-pushed capture for this route; seller pool capture-verbatim,
   amounts follow official store tiers where public). */

export const metadata = noIndexMetadata({
  title: "فروشگاه Murder Mystery 2 | شارژینو",
  description: "خرید آیتم Murder Mystery 2 از شارژینو.",
  path: "/mm2-shop/i/204-2-0",
});

export default function Page() {
  return <GameShopPage game={GAME_PAGES["mm2-shop"]} />;
}
