import Link from "next/link";
import { toFaDigits } from "@/lib/fa-digits";
import { formatOrderDate } from "@/lib/order";

const CARD_SHADOW = "shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px,_rgba(9,9,11,0.02)_0px_12px_8px_0px]";

function feedbackPageHref(sentiment, page) {
  const params = new URLSearchParams();
  if (sentiment) params.set("sentiment", sentiment);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/dashboard/feedback?${qs}` : "/dashboard/feedback";
}

function Stars({ rating }) {
  const filled = Math.min(5, Math.max(0, Number(rating) || 0));
  return (
    <div className="flex items-center gap-0.5" aria-label={`${toFaDigits(filled)} از ۵`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          width="16"
          height="16"
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={star <= filled ? "text-brand" : "text-[rgb(217,217,217)]"}
        >
          <path
            fill="currentColor"
            d="M12 3.4 14.4 8.7l5.8.6-4.4 3.9 1.3 5.7L12 16.2 6.9 18.9l1.3-5.7L3.8 9.3l5.8-.6L12 3.4Z"
          />
        </svg>
      ))}
    </div>
  );
}

export default function DashboardFeedbackList({ items, meta, sentiment = "" }) {
  const page = Number(meta?.page) || 1;
  const totalPages = Number(meta?.totalPages) || 1;

  return (
    <div className="flex flex-col gap-3 pt-8">
      {items.map((review, index) => (
        <article key={`${review.at}-${index}`} className={`rounded-lg bg-white px-5 py-4 ${CARD_SHADOW}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-[14px] font-bold">{review.buyer}</strong>
            <div className="flex flex-wrap items-center gap-2">
              <Stars rating={review.rating} />
              <span className="text-[13px] text-graytext">{formatOrderDate(review.at)}</span>
            </div>
          </div>
          {review.listing_title ? (
            <p className="mt-1 text-[13px] text-graytext" dir="auto">
              {review.listing_title}
            </p>
          ) : null}
          {review.tag_label ? (
            <p className="mt-2 text-[13px] font-bold text-[rgb(71,131,255)]">{review.tag_label}</p>
          ) : null}
          {review.body ? <p className="mt-2 whitespace-pre-wrap text-[14px] leading-[22px]">{review.body}</p> : null}
        </article>
      ))}
      {totalPages > 1 ? (
        <nav className="flex items-center justify-center gap-4 pt-2 text-[14px] font-bold" aria-label="صفحه‌بندی نظرات">
          {page > 1 ? (
            <Link href={feedbackPageHref(sentiment, page - 1)} className="text-[rgb(71,131,255)]">
              قبلی
            </Link>
          ) : null}
          <span className="text-graytext">
            {toFaDigits(page)} / {toFaDigits(totalPages)}
          </span>
          {page < totalPages ? (
            <Link href={feedbackPageHref(sentiment, page + 1)} className="text-[rgb(71,131,255)]">
              بعدی
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
