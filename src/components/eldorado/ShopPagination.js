import { toFaDigits } from "../../lib/fa-digits";
import { shopPageHref, shopPageWindow } from "../../lib/shop-pagination";

export default function ShopPagination({ path, page, totalPages, q = "", keep }) {
  const last = Math.max(1, Number(totalPages) || 1);
  const current = Math.min(Math.max(1, Number(page) || 1), last);
  if (last <= 1) return null;
  const query = { q, keep };
  const pages = shopPageWindow(current, last);
  return (
    <nav className="mx-auto mt-8 flex max-w-[1208px] flex-wrap items-center justify-center gap-2 px-4 md:px-6" aria-label="صفحه‌بندی">
      {current > 1 ? (
        <a
          href={shopPageHref(path, current - 1, query)}
          rel="prev"
          className="inline-flex min-h-[42px] items-center rounded-lg bg-white px-3 text-[14px] font-bold text-ink outline outline-[0.8px] outline-cardborder"
        >
          قبلی
        </a>
      ) : null}
      {pages.map((item, index) =>
        item === "…" ? (
          <span key={`gap-${index}`} className="px-1 text-graytext">
            …
          </span>
        ) : (
          <a
            key={item}
            href={shopPageHref(path, item, query)}
            aria-current={item === current ? "page" : undefined}
            className={`inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg px-3 text-[14px] font-bold ${
              item === current ? "bg-brand text-ink" : "bg-white text-ink outline outline-[0.8px] outline-cardborder"
            }`}
          >
            {toFaDigits(item)}
          </a>
        ),
      )}
      {current < last ? (
        <a
          href={shopPageHref(path, current + 1, query)}
          rel="next"
          className="inline-flex min-h-[42px] items-center rounded-lg bg-white px-3 text-[14px] font-bold text-ink outline outline-[0.8px] outline-cardborder"
        >
          بعدی
        </a>
      ) : null}
    </nav>
  );
}
