import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/actions/auth.actions";
import { loadSellerPublicReviews, loadSellerStats } from "@/lib/store-engine";
import { toFaDigits } from "@/lib/fa-digits";
import DashboardPageHeader from "../../../components/eldorado/DashboardPageHeader";
import DashboardFeedbackStats from "../../../components/eldorado/DashboardFeedbackStats";
import DashboardFeedbackList from "../../../components/eldorado/DashboardFeedbackList";
import EmptyState from "../../../components/eldorado/EmptyState";
import { DASHBOARD_FEEDBACK_PAGE } from "../../../components/eldorado/data/dashboardData";

export const instant = false;

export const metadata = {
  title: "نظرات — شارژینو",
  description: "نظرات واقعی خریداران روی آگهی‌های فروش شما در شارژینو.",
};

function parseSentiment(value) {
  const sentiment = String(value || "").toLowerCase();
  return sentiment === "positive" || sentiment === "negative" ? sentiment : "";
}

function parsePage(value) {
  const page = Number.parseInt(String(value || "1"), 10);
  return Number.isFinite(page) && page > 1 ? page : 1;
}

function feedbackScore(positive, negative) {
  const denom = positive + negative;
  if (denom <= 0) return `${toFaDigits(0)}٪`;
  return `${toFaDigits(Math.round((positive / denom) * 100))}٪`;
}

function metaTotal(feed) {
  return Number(feed?.meta?.total) || 0;
}

export default async function DashboardFeedbackPage({ searchParams }) {
  await connection();
  const query = searchParams ? await searchParams : {};
  const sentiment = parseSentiment(query.sentiment);
  const page = parsePage(query.page);
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard/feedback");

  const stats = await loadSellerStats(user.id);
  const emptyFeed = { items: [], meta: { page: 1, perPage: 20, total: 0, totalPages: 1 } };
  const [feed, positiveFeed, negativeFeed] =
    Number(stats.rating_count) > 0
      ? await Promise.all([
          loadSellerPublicReviews(user.id, { sentiment, page, perPage: 20 }),
          loadSellerPublicReviews(user.id, { sentiment: "positive", perPage: 1 }),
          loadSellerPublicReviews(user.id, { sentiment: "negative", perPage: 1 }),
        ])
      : [emptyFeed, emptyFeed, emptyFeed];

  const positive = metaTotal(positiveFeed);
  const negative = metaTotal(negativeFeed);
  const items = Array.isArray(feed.items) ? feed.items : [];
  const { icon, title, stats: statDefs, filters, emptyState } = DASHBOARD_FEEDBACK_PAGE;
  const liveStats = statDefs.map((stat) => {
    const values = {
      completed: toFaDigits(stats.completed_orders || 0),
      positive: toFaDigits(positive),
      negative: toFaDigits(negative),
      score: feedbackScore(positive, negative),
    };
    return { ...stat, value: values[stat.id] ?? toFaDigits(0) };
  });

  return (
    <>
      <DashboardPageHeader icon={icon} title={title} />
      <div className="relative mt-8 w-full px-6 pb-[50px]">
        <DashboardFeedbackStats stats={liveStats} filters={filters} sentiment={sentiment} />
        {items.length === 0 ? (
          <EmptyState image={emptyState.image} imageAlt={emptyState.imageAlt} title={emptyState.title} text={emptyState.text} />
        ) : (
          <DashboardFeedbackList items={items} meta={feed.meta} sentiment={sentiment} />
        )}
      </div>
    </>
  );
}
