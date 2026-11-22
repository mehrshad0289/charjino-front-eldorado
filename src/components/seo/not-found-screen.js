import Link from "next/link";
import CategoryNav from "../eldorado/CategoryNav";
import ChatBubble from "../eldorado/ChatBubble";
import Footer from "../eldorado/Footer";
import ShopNoResults from "../eldorado/ShopNoResults";
import { SHOP_ACCOUNTS_HREF } from "../eldorado/data/faCopy";

export default function NotFoundScreen({
  title = "صفحه پیدا نشد",
  text = "این مسیر در شارژینو وجود ندارد. از خانه یا فروشگاه ادامه بده.",
}) {
  return (
    <>
      <CategoryNav />
      <main className="isolate">
        <div className="mx-auto flex min-h-[50vh] max-w-[682px] flex-col items-center justify-center px-4 py-24 text-center">
          <h1 className="sr-only">{title}</h1>
          <ShopNoResults title={title} text={text} />
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex h-[42px] min-w-[70px] items-center justify-center rounded-lg bg-brand px-4 text-sm font-bold text-ink hover:bg-brand-deep"
            >
              خانه
            </Link>
            <Link
              href={SHOP_ACCOUNTS_HREF}
              className="inline-flex h-[42px] min-w-[70px] items-center justify-center rounded-lg border-2 border-ink px-4 text-sm font-bold text-ink"
            >
              فروشگاه
            </Link>
          </div>
        </div>
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
