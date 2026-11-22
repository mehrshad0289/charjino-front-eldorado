/* /dashboard/loyalty — لی‌اوت از کپچر الدورادو
   طرح جاری: ui ux/loyalty/www_eldorado_gg_dashboard_loyalty_1440w_390w_default.make
   کپچر قبلی: ui ux/loyalty/www_eldorado_gg_dashboard_loyalty_1920w_390w_1536w_default.make
   پس‌زمینهٔ بنر ۲۳۰px از CDN الدورادو لوکال شده:
   /dashboard/loyalty/background-stroke.png
   دارایی‌ها لوکال‌اند. عدد امتیاز ساختگی نیست؛ همان صفر کپچر. */

const IMG = "/dashboard/loyalty";

export const LOYALTY_PAGE = {
  title: "باشگاه مشتریان",
  streak: {
    headerBg: `${IMG}/background-stroke.png`,
    headerBg2x: `${IMG}/background-stroke@2x.png`,
    headerBgWidth: 1028,
    headerBgHeight: 230,
    title: "سفارش پیاپی این ماه",
    items: [
      { image: `${IMG}/streak-1.svg`, label: null },
      { image: `${IMG}/streak-2.svg`, label: "۵۰۰+" },
      { image: `${IMG}/streak-3.svg`, label: "۵۰۰+" },
      { image: `${IMG}/streak-4.svg`, label: "۷۰۰+" },
    ],
    caption: "این ماه ۲ سفارش ثبت کنید تا ۵۰۰+ امتیاز بگیرید.",
    rankRow: { line: "رتبه برنز  ·  ۲٬۴۰۰ امتیاز تا نقره مانده" },
    progressPct: 0,
    howItWorks: "چطور کار می‌کند؟",
    howItWorksHref: "/support/articles/17741368-eldorado-loyalty-points",
  },
  points: {
    heading: "امتیاز موجود",
    coin: `${IMG}/coin.svg`,
    coinAlt: "سکهٔ باشگاه مشتریان",
    amount: "۰",
    hint: "حداقل ۱۰٬۰۰۰ امتیاز جمع کنید و اعتبار فروشگاه بگیرید.",
    tierCost: "۱۰٬۰۰۰ امتیاز",
    tierValue: "اعتبار فروشگاه",
    redeemLabel: "تبدیل",
  },
  achievements: {
    heading: "دستاوردهای انجام‌شده",
    counter: "۰ از ۱۷ انجام‌شده",
    cards: [
      {
        title: "منتقد",
        description: "برای فروشنده‌ها نظر بنویسید",
        image: `${IMG}/critic.svg`,
        coin: `${IMG}/critic-coin.svg`,
        reward: "۳۰۰+ امتیاز",
        progress: "۰ از ۱",
      },
      {
        title: "معامله‌گر حرفه‌ای",
        description: "۲ سفارش در شارژینو ثبت کنید",
        image: `${IMG}/trader.svg`,
        coin: `${IMG}/trader-coin.svg`,
        reward: "۴۰۰+ امتیاز",
        progress: "۰ از ۲",
      },
      {
        title: "کاوشگر",
        description: "اولین سفارش هر دسته را ثبت کنید",
        image: `${IMG}/explorer.svg`,
        coin: `${IMG}/explorer-coin.svg`,
        reward: "۴۰۰+ امتیاز",
        progress: "۰ از ۱",
      },
    ],
    unlockLabel: "برای باز شدن",
  },
  dedication: {
    heading: "پایبندی",
    description: "حداقل در ۲ دسته از هر بازی خرید کنید تا امتیاز بگیرید",
    backgroundImage: `${IMG}/dedication.png`,
    text: "اولین خرید را انجام دهید تا پیشرفت‌تان ثبت شود.",
    buttonLabel: "مرور فروشگاه",
    buttonHref: "/",
  },
};
