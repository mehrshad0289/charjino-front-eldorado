import GameShopPage from "../../components/eldorado/GameShopPage";
import { noIndexMetadata } from "@/lib/seo";
import { GAME_PAGES } from "../../components/eldorado/data/gamePagesData";

/* /roblox-accounts-for-sale — session 26 template instance of the capture-built shop page
   (see GameShopPage.js + gamePagesData.js for the data provenance: no
   user-pushed capture for this route; seller pool capture-verbatim,
   amounts follow official store tiers where public). */

export const metadata = noIndexMetadata({
  title: "خرید اکانت روبلاکس | شارژینو",
  description: "خرید اکانت روبلاکس از فروشنده‌های تأییدشده در شارژینو.",
  path: "/roblox-accounts-for-sale",
});

export default function Page() {
  return <GameShopPage game={GAME_PAGES["roblox-accounts-for-sale"]} />;
}
