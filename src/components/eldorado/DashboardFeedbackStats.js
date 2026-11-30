import Link from "next/link";

/* Feedback stats grid + filter row from the session-17 capture. RTL uses
   logical borders (border-s) so columns stay mirrored under html dir=rtl. */

const ICONS = {
  completed: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="rgb(106,102,123)" strokeWidth="1.7" />
      <path d="M8 12.2 10.6 15 16 9.5" stroke="rgb(106,102,123)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  positive: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7 10.5v9H4.5a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1H7Zm0 0 4-6.5a2 2 0 0 1 2 2v3.5h5.2a1.5 1.5 0 0 1 1.5 1.7l-1 6.5a1.5 1.5 0 0 1-1.5 1.3H7"
        stroke="rgb(33,150,83)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  negative: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M17 13.5v-9h2.5a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H17Zm0 0-4 6.5a2 2 0 0 1-2-2v-3.5H5.8a1.5 1.5 0 0 1-1.5-1.7l1-6.5A1.5 1.5 0 0 1 6.8 5H17"
        stroke="rgb(232,27,22)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  score: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.4 14.4 8.7l5.8.6-4.4 3.9 1.3 5.7L12 16.2 6.9 18.9l1.3-5.7L3.8 9.3l5.8-.6L12 3.4Z"
        fill="rgb(255,201,80)"
        stroke="rgb(255,201,80)"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
    </svg>
  ),
};

const CHEVRON = (
  <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path d="m2.5 4.5 3.5 3 3.5-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function feedbackHref(sentiment) {
  if (!sentiment) return "/dashboard/feedback";
  return `/dashboard/feedback?sentiment=${encodeURIComponent(sentiment)}`;
}

function statCellClass(index) {
  const mobile = index % 2 === 1 ? "border-s" : "";
  const desktop = index > 0 ? "min-[601px]:border-s" : "";
  return `flex min-h-[72px] items-center gap-3 px-7 py-5 ${mobile} ${desktop}`.trim();
}

export default function DashboardFeedbackStats({ stats, filters, sentiment = "" }) {
  return (
    <div>
      <div className="grid grid-cols-2 overflow-hidden rounded-[4px] bg-white min-[601px]:grid-cols-4">
        {stats.map((stat, index) => (
          <div key={stat.id || stat.icon} className={statCellClass(index)}>
            <div className="grid size-[18px] shrink-0 place-items-center">{ICONS[stat.icon]}</div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase leading-[14px] tracking-[0.4px] text-[rgb(106,102,123)]">
                {(stat.lines || []).map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </div>
              <div className="pt-1 text-[20px] font-bold leading-[24px]">{stat.value}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-[10px] pt-6">
        {filters.map((filter) => {
          const active = (sentiment || "") === (filter.id || "");
          return (
            <Link
              key={filter.id || "all"}
              href={feedbackHref(filter.id)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-5 text-[14px] font-bold leading-[16.8px] ${
                active ? "bg-ink text-white" : "bg-badgebg text-[rgb(106,102,123)]"
              }`}
            >
              {filter.label}
              {filter.chevron ? <span className="grid size-3.5 place-items-center">{CHEVRON}</span> : null}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
