/* Help center index — Charjino copy. Layout matches support.eldorado.gg.
   Article bodies: helpArticles.js via helpContent.js. */

export const HELP_IMG = {
  hero: "/support/hero.png",
  logo: "/image/brand/logo-fa-dark.png",
  logoFooter: "/image/brand/logo-fa-dark.png",
  gettingStarted: "/support/icon-getting-started.png",
  buying: "/support/icon-buying.png",
  selling: "/support/icon-selling.png",
  refunds: "/support/icon-refunds.png",
  account: "/support/icon-account.png",
  gameGuides: "/support/icon-game-guides.png",
};

export const HELP_COPY = {
  homeAria: "خانهٔ مرکز راهنما",
  explore: "کاوش شارژینو",
  contact: "تماس با ما",
  language: "فارسی",
  search: "جستجو",
  searchArticles: "جستجوی مقاله‌ها...",
  howCanWeHelp: "چطور می‌توانیم کمک کنیم؟",
  mostViewed: "پربازدیدترین مقاله‌ها",
  collections: "مجموعه‌ها",
  stillNeed: "هنوز کمک لازم داری؟",
  stillDesc: "تیکت بفرست. گفتگو در داشبورد، بخش تیکت‌ها است.",
  allCollections: "همهٔ مجموعه‌ها",
  articlesCount: (n) => `${Number(n).toLocaleString("fa-IR")} مقاله`,
};

function A(slug, title, summary = "") {
  return { slug, href: `/support/articles/${slug}`, title, summary };
}

export const HELP_COLLECTIONS = [
  {
    slug: "getting-started",
    title: "شروع کار",
    summary: "شارژینو چطور کار می‌کند و قدم‌های اول",
    icon: HELP_IMG.gettingStarted,
    articles: [
      A("17098994-good-to-know-before-you-buy", "قبل از خرید خوب است بدانی", "از انتخاب فروشنده تا تأیید تحویل چه می‌شود و اگر ایراد داشت چه کار کنی."),
      A("8409007-start-selling", "شروع فروش", "احراز هویت، ثبت شبا، آگهی و دریافت پول در شارژینو."),
      A("8409001-why-do-i-need-to-verify-my-id-to-sell", "چرا برای فروش باید هویت را تأیید کنم؟", "قبل از آگهی، هویت فروشنده بررسی می‌شود."),
      A("16768820-does-eldorado-have-a-mobile-app", "آیا شارژینو اپ موبایل دارد؟", "اپ جدا نداریم؛ از مرورگر سایت را باز کن."),
      A("17716762-how-do-i-stay-safe-when-buying-online", "موقع خرید آنلاین چطور امن بمانم؟", "پرداخت فقط داخل سایت، گفتگو فقط در سفارش، تأیید قبل از دریافت."),
      A("17741368-eldorado-loyalty-points", "باشگاه مشتریان شارژینو", "امتیاز، رتبه، دستاورد و تبدیل امتیاز به اعتبار فروشگاه."),
      A("18225681-chat-on-your-order-page", "گفتگو در صفحهٔ سفارش", "پیام خریدار و فروشنده فقط داخل همان سفارش است."),
    ],
  },
  {
    slug: "buying",
    title: "خرید",
    summary: "چطور بخری، با زیبال بپردازی و سفارشت را بگیری",
    icon: HELP_IMG.buying,
    children: [
      {
        slug: "buying-and-receiving-orders",
        title: "خرید و دریافت سفارش",
        summary: "انتخاب آگهی، خرید و دریافت سفارش",
        icon: HELP_IMG.buying,
        articles: [
          A("9766170-how-to-find-the-perfect-offer-for-you", "چطور بهترین آگهی را پیدا کنی؟", "فروشنده‌ها آگهی می‌گذارند؛ قیمت و تحویل فرق دارد."),
          A("8408993-receive-your-order", "دریافت سفارش", "سفارش را در داشبورد پیدا کن، تحویل را چک کن، بعد تأیید کن."),
          A("8408990-buy-an-account", "خرید اکانت", "آگهی را انتخاب کن، با زیبال بپرداز، مشخصات ورود را از سفارش بگیر."),
          A("8408991-receive-your-account-details", "دریافت مشخصات اکانت", "مشخصات ورود فقط از صفحهٔ همان سفارش نشان داده می‌شود."),
          A("change-game-email", "تعویض ایمیل اکانت بازی", "ایمیل متصل به خود بازی را عوض کن؛ ورود شارژینو با پیامک است."),
          A("8408992-buy-in-game-currency-or-items", "خرید ارز یا آیتم داخل بازی", "بازی و آگهی را انتخاب کن، مشخصات تحویل را بگذار، بعد بپرداز."),
          A("8408995-currency-and-item-delivery-methods", "روش‌های تحویل ارز و آیتم", "تحویل طبق همان آگهی است؛ اگر دیر شد در گفتگوی سفارش بنویس."),
          A("8408989-buy-a-boosting-service", "خرید بوستینگ", "درخواست بوست را ثبت کن، آگهی را انتخاب کن، بعد از خرید پیگیری کن."),
          A("15520026-buy-a-roblox-adopt-me-automated-delivery-item", "خرید آیتم Adopt Me", "از فروشگاه روبلاکس شارژینو سفارش بده؛ تحویل طبق آگهی است."),
          A("16640869-buy-a-roblox-grow-a-garden-2-automated-delivery-item", "خرید آیتم Grow a Garden 2", "از فروشگاه روبلاکس شارژینو سفارش بده؛ تحویل طبق آگهی است."),
          A("16886046-buy-a-roblox-murder-mystery-2-automated-delivery-item", "خرید آیتم Murder Mystery 2", "از فروشگاه روبلاکس شارژینو سفارش بده؛ تحویل طبق آگهی است."),
          A("9819048-issues-with-your-order", "مشکل در سفارش؟", "در گفتگوی سفارش بنویس؛ اگر حل نشد اختلاف یا تیکت باز کن."),
          A("17333640-buy-a-roblox-steal-a-brainrot-automated-delivery-item", "خرید آیتم Steal a Brainrot", "از فروشگاه روبلاکس شارژینو سفارش بده؛ تحویل طبق آگهی است."),
        ],
      },
      {
        slug: "payments",
        title: "پرداخت",
        summary: "درگاه زیبال، تومان، و اگر پرداخت شکست",
        icon: HELP_IMG.buying,
        articles: [
          A("8409019-payment-methods", "روش‌های پرداخت", "قیمت تومان است. پرداخت فقط از درگاه زیبال همان سفارش."),
          A("8409021-prepaid-and-gift-card-payments", "پرداخت خارج از درگاه", "کارت‌به‌کارت و لینک ناشناس خرید شارژینو نیست."),
          A("8409017-declined-card-troubleshooting", "اگر پرداخت در درگاه رد شد", "خطای زیبال، موجودی کارت، و سفارش ساخته‌نشده."),
          A("8409018-buyer-verification", "ورود و احراز خریدار", "ورود خریدار با پیامک است؛ احراز هویت برای فروش لازم است."),
          A("8409022-my-local-currency-type-is-not-listed", "قیمت و ارز", "همهٔ قیمت‌ها تومان است؛ ارز دیگر در تسویه نداریم."),
        ],
      },
    ],
  },
  {
    slug: "selling",
    title: "فروش",
    summary: "احراز، قوانین، آگهی و برداشت به شبا",
    icon: HELP_IMG.selling,
    children: [
      {
        slug: "seller-verification",
        title: "احراز فروشنده",
        summary: "سطح احراز، مدارک و شبا",
        icon: HELP_IMG.selling,
        articles: [
          A("9896838-seller-verification-guide", "راهنمای احراز فروشنده", "از فروشنده شو تا تأیید سطح ۲ و ثبت شبا."),
          A("11928248-additional-verification-for-restricted-seller-categories", "احراز اضافه برای دسته‌های محدود", "بعضی دسته‌ها ممکن است بررسی بیشتر بخواهند."),
          A("16860239-supported-documents-for-verification", "مدارک قابل قبول برای احراز", "کارت ملی یا شناسنامهٔ عکس‌دار، خوانا و مال خودت."),
          A("11315779-which-countries-are-eligible-to-sell-on-eldorado", "چه کسانی می‌توانند در شارژینو بفروشند؟", "فروش با احراز ایرانی و شبا برای تسویه ریالی."),
        ],
      },
      {
        slug: "rules-and-guidelines",
        title: "قوانین و راهنما",
        summary: "قوانین فروشنده و راهنمای آگهی به‌ازای دسته",
        icon: HELP_IMG.selling,
        articles: [
          A("8408997-seller-rules", "قوانین فروشنده", "قبل از ثبت آگهی قوانین فروش شارژینو را بخوان."),
          A("8408996-account-seller-rules", "قوانین فروشندهٔ اکانت", "دسترسی کامل، مشخصات درست، بدون بازیابی بعد از فروش."),
          A("13859407-account-seller-guidelines", "راهنمای فروشندهٔ اکانت", "آگهی دقیق، تحویل در سفارش، کمک برای تعویض ایمیل بازی."),
          A("11703747-gift-card-seller-guidelines", "راهنمای فروشندهٔ گیفت‌کارت", "کد باید نو، معتبر و مطابق ریجن آگهی باشد."),
          A("12032614-top-up-and-subscription-seller-guidelines", "راهنمای فروشندهٔ شارژ و اشتراک", "شناسهٔ خریدار را دقیق بگیر؛ شارژ اشتباه معمولاً برنمی‌گردد."),
          A("13859389-item-seller-guidelines", "راهنمای فروشندهٔ آیتم", "تحویل طبق روش آگهی؛ مدرک تحویل را نگه دار."),
          A("13917635-boosting-seller-guidelines", "راهنمای فروشندهٔ بوستینگ", "به اکانت آسیب نزن؛ ورود را عوض نکن مگر خریدار بخواهد."),
          A("13917846-currency-seller-guidelines", "راهنمای فروشندهٔ ارز", "مقدار و سرور باید با آگهی یکی باشد."),
          A("10183840-duplicate-offers", "آگهی تکراری", "یک کالا را چند بار با همان مشخصات نگذار."),
          A("11130882-keyword-rules-faq", "سوال‌های قوانین عنوان آگهی", "عنوان باید کالا را توصیف کند؛ کلمهٔ گمراه‌کننده نگذار."),
        ],
      },
      {
        slug: "selling-and-managing-offers",
        title: "فروش و مدیریت آگهی",
        summary: "ساخت آگهی، تحویل در سفارش، اعلان داشبورد",
        icon: HELP_IMG.selling,
        articles: [
          A("8409008-sell-an-account", "فروش اکانت", "بعد از احراز، آگهی بساز، در سفارش تحویل بده، پول به کیف برود."),
          A("8409009-how-to-deliver-account-information-to-a-buyer", "چطور مشخصات اکانت را به خریدار برسانی", "فقط داخل همان سفارش بفرست؛ بیرون از سایت نفرست."),
          A("8409010-sell-boosting-services", "فروش بوستینگ", "آگهی بوست را از داشبورد بگذار و در گفتگوی سفارش هماهنگ کن."),
          A("8409012-how-the-seller-api-works", "مدیریت آگهی از داشبورد", "API عمومی فروشنده نداریم؛ آگهی از داشبورد مدیریت می‌شود."),
          A("8409013-get-notified-about-new-messages-or-orders", "اعلان پیام یا سفارش جدید", "زنگولهٔ داشبورد؛ ایمیل نمی‌فرستیم."),
        ],
      },
      {
        slug: "automated-delivery",
        title: "تحویل خودکار",
        summary: "وقتی روی آگهی تحویل خودکار نوشته شده",
        icon: HELP_IMG.selling,
        articles: [
          A("8408987-set-up-a-roblox-account-for-automated-delivery", "تحویل خودکار روبلاکس", "اگر آگهی تحویل خودکار دارد، تنظیمات اکانت بازی خریدار باید درست باشد."),
        ],
      },
      {
        slug: "ranking-system-and-user-feedback",
        title: "رتبه‌بندی و نظر کاربر",
        summary: "نظر بعد از سفارش و دیده شدن آگهی",
        icon: HELP_IMG.selling,
        articles: [
          A("8409002-accounts-offer-ranking-system", "دیده شدن آگهی اکانت", "آگهی کامل، قیمت و نظرهای واقعی روی دیده شدن اثر دارد."),
          A("8409003-top-ups-and-currency-offer-ranking-system", "دیده شدن آگهی شارژ و ارز", "موجودی و قیمت روی ترتیب اثر دارد."),
          A("8409005-items-offer-ranking-system", "دیده شدن آگهی آیتم", "مشخصات کامل و تحویل به‌موقع مهم است."),
          A("8409004-user-feedback", "نظر کاربر", "بعد از تکمیل سفارش می‌توانی نظر بگذاری؛ نظر ساختگی ممنوع است."),
        ],
      },
      {
        slug: "fees-and-withdrawals",
        title: "کارمزد و برداشت",
        summary: "کارمزد فروش، کیف پول و شبا",
        icon: HELP_IMG.selling,
        articles: [
          A("8409025-seller-fees", "کارمزد فروشنده", "کارمزد از سهم فروش کم می‌شود؛ عدد قابل برداشت در کیف پول است."),
          A("8409026-seller-withdrawal-methods-and-fees", "برداشت فروشنده به شبا", "بعد از تأیید خریدار سهم به کیف می‌رود؛ برداشت به شبا جداست."),
        ],
      },
    ],
  },
  {
    slug: "refunds-and-protection",
    title: "بازگشت وجه و حفاظت",
    summary: "نگهداری پول، اختلاف، و بازگشت وجه",
    icon: HELP_IMG.refunds,
    articles: [
      A("8409020-refund-and-return-policy", "سیاست بازگشت وجه و مرجوعی", "پول تا تأیید نزد شارژینو است؛ اختلاف از سفارش یا تیکت."),
      A("8409016-order-dispute-how-does-it-work", "اختلاف سفارش چطور کار می‌کند؟", "اول گفتگوی سفارش؛ اگر حل نشد اختلاف باز کن."),
      A("8408994-tradeshield-protection-for-buyers", "حفاظت خریدار", "پرداخت تا تأیید تحویل نزد شارژینو می‌ماند."),
      A("8409006-tradeshield-protection-for-sellers", "حفاظت فروشنده", "چرا سهم فروش تا تأیید خریدار آزاد نمی‌شود."),
      A("extended-account-warranty", "گارانتی اکانت", "مهلت بررسی سه‌روزه و پوشش تا تأیید دریافت."),
      A("account-order-dispute-process", "فرایند اختلاف سفارش اکانت", "اگر اکانت با آگهی یکی نیست یا فروشنده برش می‌گرداند."),
      A("green-shield-icon", "نشان احراز کنار نام فروشنده", "فروشنده هویت را تأیید کرده است."),
      A("dispute-proof", "چه مدرکی برای اختلاف بفرستم؟", "اسکرین یا ویدیو را در همان سفارش بگذار، نه بیرون از سایت."),
    ],
  },
  {
    slug: "eldorado-account",
    title: "حساب شارژینو",
    summary: "پیامک، نام نمایشی، احراز و حذف حساب",
    icon: HELP_IMG.account,
    articles: [
      A("8409014-account-deletion", "حذف حساب", "سفارش باز و آگهی فعال را ببند، بعد از پشتیبانی بخواه."),
      A("8409015-account-suspension", "تعلیق حساب", "موقع تعلیق چه می‌توانی بکنی و چطور موجودی را پیگیری کنی."),
      A("8409011-changing-username", "تغییر نام نمایشی", "نام نمایشی را از تنظیمات حساب عوض کن."),
      A("8508919-changing-email", "ایمیل حساب شارژینو", "ورود با پیامک است؛ ایمیل و رمز نداریم."),
      A("8408986-two-factor-authentication-2fa", "امنیت ورود", "ورود با شماره و کد پیامکی؛ گوگل‌آتانتیکیتور نداریم."),
      A("8409023-personal-data", "دادهٔ شخصی", "می‌توانی خروجی یا حذف داده را از پشتیبانی بخواهی."),
    ],
  },
  {
    slug: "game-guides",
    title: "راهنمای بازی‌ها",
    summary: "نکته‌های بازی برای تحویل درست",
    icon: HELP_IMG.gameGuides,
    articles: [
      A("8408985-roblox-automated-delivery-requirements", "شرایط تحویل روبلاکس", "قبل از سفارش تنظیمات اکانت روبلاکس را چک کن."),
      A("8408984-how-to-find-your-steam-trade-url", "چطور Steam Trade URL را پیدا کنی", "با این لینک فروشنده حتی اگر دوست استیم نباشید آیتم می‌فرستد."),
      A("roblox-creating-a-game-pass", "ساخت Game Pass در روبلاکس", "برای دریافت بعضی خریدهای روبلاکس ممکن است Game Pass لازم باشد."),
      A("gta-5-legacy-vs-enhanced-edition", "GTA 5: Legacy و Enhanced", "کدام نسخه روی کدام پلتفرم کار می‌کند."),
    ],
  },
];

export const HELP_MOST_VIEWED = [
  A("8409020-refund-and-return-policy", "سیاست بازگشت وجه و مرجوعی"),
  A("8409016-order-dispute-how-does-it-work", "اختلاف سفارش چطور کار می‌کند؟"),
  A("8408994-tradeshield-protection-for-buyers", "حفاظت خریدار"),
  A("8409006-tradeshield-protection-for-sellers", "حفاظت فروشنده"),
  A("8409026-seller-withdrawal-methods-and-fees", "برداشت فروشنده به شبا"),
];

export const HELP_HOME_COLLECTIONS = HELP_COLLECTIONS.map((c) => ({
  slug: c.slug,
  href: `/support/collections/${c.slug}`,
  title: c.title,
  summary: c.summary,
  icon: c.icon,
}));

export function flattenCollections(list = HELP_COLLECTIONS) {
  const out = [];
  for (const c of list) {
    out.push(c);
    if (c.children) out.push(...flattenCollections(c.children));
  }
  return out;
}

export function getCollection(slug) {
  return flattenCollections().find((c) => c.slug === slug) || null;
}

export function getParentCollection(slug) {
  return HELP_COLLECTIONS.find((c) => c.children?.some((ch) => ch.slug === slug)) || null;
}

export function helpNav() {
  return HELP_COLLECTIONS.map((c) => ({
    label: c.title,
    href: `/support/collections/${c.slug}`,
    icon: c.icon,
    children: c.children
      ? c.children.map((ch) => ({
          label: ch.title,
          href: `/support/collections/${ch.slug}`,
          articles: (ch.articles || []).map((a) => ({ label: a.title, href: a.href, slug: a.slug })),
        }))
      : (c.articles || []).map((a) => ({ label: a.title, href: a.href, slug: a.slug })),
  }));
}

export function listCollectionSlugs() {
  return flattenCollections().map((c) => c.slug);
}

export function listArticleSlugs() {
  const slugs = [];
  for (const col of flattenCollections()) {
    for (const a of col.articles || []) slugs.push(a.slug);
  }
  return slugs;
}

export const HELP_NAV = helpNav();
