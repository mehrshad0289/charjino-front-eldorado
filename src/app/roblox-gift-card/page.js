import GameShopPage from "../../components/eldorado/GameShopPage";
import { noIndexMetadata } from "@/lib/seo";
import { GAME_PAGES } from "../../components/eldorado/data/gamePagesData";

/* /roblox-gift-card — session 26 template instance of the capture-built shop page
   (see GameShopPage.js + gamePagesData.js for the data provenance: no
   user-pushed capture for this route; seller pool capture-verbatim,
   amounts follow official store tiers where public). */

export const metadata = noIndexMetadata({
  title: "گیفت کارت روبلاکس | شارژینو",
  description: "خرید گیفت کارت روبلاکس از شارژینو با پرداخت تومانی.",
  path: "/roblox-gift-card",
});

export default function Page() {
  return <GameShopPage game={GAME_PAGES["roblox-gift-card"]} />;
}
