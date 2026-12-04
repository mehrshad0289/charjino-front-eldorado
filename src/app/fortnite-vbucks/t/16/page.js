import GameShopPage from "../../../../components/eldorado/GameShopPage";
import { noIndexMetadata } from "@/lib/seo";
import { GAME_PAGES } from "../../../../components/eldorado/data/gamePagesData";

/* /fortnite-vbucks/t/16 — session 26 template instance of the capture-built shop page
   (see GameShopPage.js + gamePagesData.js for the data provenance: no
   user-pushed capture for this route; seller pool capture-verbatim,
   amounts follow official store tiers where public). */

export const metadata = noIndexMetadata({
  title: "خرید ویباکس فورتنایت | شارژینو",
  description: "خرید ویباکس فورتنایت از شارژینو با پرداخت تومانی.",
  path: "/fortnite-vbucks/t/16",
});

export default function Page() {
  return <GameShopPage game={GAME_PAGES["fortnite-vbucks"]} />;
}
