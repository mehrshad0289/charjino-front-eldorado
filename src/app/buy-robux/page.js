import GameShopPage from "../../components/eldorado/GameShopPage";
import { noIndexMetadata } from "@/lib/seo";
import { GAME_PAGES } from "../../components/eldorado/data/gamePagesData";

/* /buy-robux — session 26 template instance of the capture-built shop page
   (see GameShopPage.js + gamePagesData.js for the data provenance: no
   user-pushed capture for this route; seller pool capture-verbatim,
   amounts follow official store tiers where public). */

export const metadata = noIndexMetadata({
  title: "خرید روباکس | شارژینو",
  description: "خرید روباکس روبلاکس از شارژینو با پرداخت تومانی.",
  path: "/buy-robux",
});

export default function Page() {
  return <GameShopPage game={GAME_PAGES["buy-robux"]} />;
}
