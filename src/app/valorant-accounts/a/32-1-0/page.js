import GameShopPage from "../../../../components/eldorado/GameShopPage";
import { noIndexMetadata } from "@/lib/seo";
import { GAME_PAGES } from "../../../../components/eldorado/data/gamePagesData";

/* /valorant-accounts/a/32-1-0 — session 26 template instance of the capture-built shop page
   (see GameShopPage.js + gamePagesData.js for the data provenance: no
   user-pushed capture for this route; seller pool capture-verbatim,
   amounts follow official store tiers where public). */

export const metadata = noIndexMetadata({
  title: "خرید اکانت Valorant | شارژینو",
  description: "خرید اکانت ولورانت از فروشنده‌های تأییدشده در شارژینو.",
  path: "/valorant-accounts/a/32-1-0",
});

export default function Page() {
  return <GameShopPage game={GAME_PAGES["valorant-accounts"]} />;
}
