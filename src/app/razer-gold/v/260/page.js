import GameShopPage from "../../../../components/eldorado/GameShopPage";
import { noIndexMetadata } from "@/lib/seo";
import { GAME_PAGES } from "../../../../components/eldorado/data/gamePagesData";

/* /razer-gold/v/260 — session 26 template instance of the capture-built shop page
   (see GameShopPage.js + gamePagesData.js for the data provenance: no
   user-pushed capture for this route; seller pool capture-verbatim,
   amounts follow official store tiers where public). */

export const metadata = noIndexMetadata({
  title: "خرید Razer Gold | شارژینو",
  description: "خرید ریزر گلد از شارژینو با پرداخت تومانی.",
  path: "/razer-gold/v/260",
});

export default function Page() {
  return <GameShopPage game={GAME_PAGES["razer-gold"]} />;
}
