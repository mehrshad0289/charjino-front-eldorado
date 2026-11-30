import { FA, SHOP_ACCOUNTS_HREF } from "./faCopy";
import { giftShopHref, normalizeGiftPlatform } from "../../../lib/gift-card-shop";

export const GIFT_SHOP_CHROME = {
  selectRegion: "انتخاب ریجن",
  regionPlaceholder: "ریجن",
  selectAmount: "انتخاب مبلغ",
  amount: "مبلغ",
  noAmount: "مبلغی انتخاب نشده",
  gameRegion: "ریجن بازی",
  yourRegion: "ریجن شما:",
  value: "ارزش",
  from: "از",
  regionAmount: "مبلغ ریجن",
  usdValue: "ارزش دلاری",
  usdApproxNote: "تقریبی است و با نرخ روز به‌روز می‌شود",
  purchasePrice: "قیمت خرید",
  viewMore: "نمایش بیشتر",
  viewLess: "نمایش کمتر",
  giftCard: "گیفت کارت",
  region: "ریجن",
  deliveryTime: "زمان تحویل",
  instant: "فوری",
  warranty: "گارانتی",
  warrantyValue: "۴ روز رایگان",
  deliveryInstructions: "راهنمای تحویل",
  deliveryInstructionsBody:
    "بعد از خرید، کد گیفت کارت را فوری یا در بازهٔ تضمینی تحویل می‌گیرید. کد را در فروشگاه یا اپ رسمی پلتفرم ردیم کنید.",
  buyNow: "خرید",
  moneyBack: "ضمانت بازگشت وجه",
  moneyBackNote: "خرید محافظت‌شده",
  fastCheckout: "پرداخت سریع",
  liveSupport: "پشتیبانی شبانه‌روزی",
  liveSupportNote: "همیشه پاسخگو هستیم",
  faqTitle: "پرسش‌های پرتکرار",
  trustTitle: "چرا به شارژینو اعتماد کنید؟",
  trustSubtitle: "از انتخاب تا تحویل، خریدتان تحت نظارت و امن است",
  trustRows: [
    "فروشنده‌های حرفه‌ای تأییدشده",
    "تحویل سریع",
    "پشتیبانی شبانه‌روزی",
    "پرداخت امن و فوری",
    "حفاظت خریدار و گارانتی",
    "تنوع بالای پیشنهادها",
  ],
  fromLast: "از آخرین",
  ordersWord: "سفارش",
  processTitle: "خرید ساده و سریع",
  processSteps: [
    {
      title: "۱. پیشنهاد را انتخاب کنید",
      text: "از فروشنده‌ای با امتیاز بالا بخرید.",
    },
    {
      title: "۲. پرداخت را کامل کنید",
      text: "روش پرداخت مناسب را انتخاب کنید.",
    },
    {
      title: "۳. سفارش آماده است",
      text: "سفارش را بردارید و بازی را شروع کنید.",
    },
  ],
};

export const GAME_KEY_SHOP_CHROME = {
  selectAmount: "انتخاب بسته",
  offerTitle: "کلید بازی",
  steamGiftTitle: "گیفت استیم",
  deliveryInstructions: GIFT_SHOP_CHROME.deliveryInstructions,
  deliveryInstructionsBody:
    "بعد از خرید، کلید را فوری تحویل می‌گیرید. کد را در استیم یا لانچر رسمی بازی فعال کنید.",
  steamGiftDeliveryBody:
    "بعد از خرید، گیفت را فوری تحویل می‌گیرید. لینک یا کد را در استیم باز کنید.",
  faqTitle: GIFT_SHOP_CHROME.faqTitle,
  trustTitle: GIFT_SHOP_CHROME.trustTitle,
  trustSubtitle: GIFT_SHOP_CHROME.trustSubtitle,
  trustRows: GIFT_SHOP_CHROME.trustRows,
  processTitle: GIFT_SHOP_CHROME.processTitle,
  processSteps: [
    {
      title: "۱. بسته را انتخاب کنید",
      text: "نسخه و ریجن را از کارت‌ها بردارید.",
    },
    {
      title: "۲. پرداخت را کامل کنید",
      text: "روش پرداخت مناسب را انتخاب کنید.",
    },
    {
      title: "۳. کلید آماده است",
      text: "کد را از سفارش بردارید و بازی را فعال کنید.",
    },
  ],
};

export function catalogKeyShopFaq(name, kind = "gamekey") {
  const game = name || FA.games;
  const item = kind === "steam-gift" ? `گیفت استیم ${game}` : `کلید ${game}`;
  return [
    {
      q: `چطور ${item} را فعال کنم؟`,
      steps: [
        "بسته را از همین صفحه انتخاب کنید",
        "پرداخت را کامل کنید",
        "کد را از سفارش بردارید",
        "کد را در استیم یا لانچر رسمی بازی وارد کنید",
      ],
      intro: "روند ساده است:",
      after: "اگر مشکلی پیش آمد، با پشتیبانی تماس بگیرید و شماره سفارش را بگویید.",
    },
    {
      q: "ریجن بسته مهم است؟",
      paragraphs: [
        "بله. ریجن بسته را با حساب استیم یا لانچر خود یکی کنید. ریجن هر بسته روی همین صفحه مشخص است.",
      ],
    },
    {
      q: "تحویل چطور است؟",
      paragraphs: [
        "تحویل دیجیتال است. بعد از تأیید پرداخت، کد روی سفارش شما قرار می‌گیرد.",
      ],
    },
    {
      q: "اگر سفارش مشکل داشت چه کنم؟",
      paragraphs: [
        "با پشتیبانی تماس بگیرید و شماره سفارش را بگویید تا وضعیت تحویل بررسی شود.",
      ],
    },
  ];
}

export function catalogKeyShopSeo(name, kind = "gamekey") {
  const game = name || FA.games;
  const noun = kind === "steam-gift" ? "گیفت استیم" : "کلید";
  return {
    title: `خرید ${noun} ${game}`,
    blocks: [
      {
        p: `خرید ${noun} ${game} با تومان از شارژینو. بسته را از همین صفحه انتخاب کنید؛ بعد از پرداخت، کد روی سفارش شما قرار می‌گیرد.`,
      },
      { h2: `${noun} ${game}` },
      {
        p: `ریجن بسته را با حساب خود یکی کنید. قیمت‌ها تومان و از کاتالوگ همین صفحه است.`,
      },
      { h2: `روش خرید ${noun} ${game}` },
      {
        list: [
          "در همین صفحه بسته و ریجن را انتخاب کنید",
          "جزئیات پیشنهاد را بخوانید تا همان چیزی را بخرید که می‌خواهید",
          "دکمهٔ خرید را بزنید و پرداخت را کامل کنید",
          "پس از تأیید پرداخت، کد روی سفارش شماست",
          "اگر راهنمایی لازم داشتید، از همان صفحه با پشتیبانی حرف بزنید",
        ],
      },
    ],
  };
}

export const GIFT_SHOP_TABS = [
  { key: "Accounts", label: FA.accounts, href: SHOP_ACCOUNTS_HREF },
  { key: "Game Pass", label: FA.gamePass, href: "/xbox-game-pass" },
  { key: "Gift cards", label: FA.giftCards, href: "/gift-card/xbox" },
];

/* Clone-page defaults only (`/xbox-game-pass`, banner fallback). Live `/gift-card/{platform}` reads published hub tabs from the API. */

export function giftShopBannerTabs(platform, shopHref) {
  const id = normalizeGiftPlatform(platform);
  const giftHref = shopHref || giftShopHref(id === "playstation" ? "playstation" : id);
  if (id === "playstation") {
    return [
      { key: "Accounts", label: FA.accounts, href: SHOP_ACCOUNTS_HREF },
      { key: "Subscription", label: FA.subscription, href: "/playstation-plus" },
      { key: "Gift cards", label: FA.giftCards, href: giftHref || "/gift-card/playstation" },
    ];
  }
  if (id === "xbox") {
    return [
      { key: "Accounts", label: FA.accounts, href: SHOP_ACCOUNTS_HREF },
      { key: "Game Pass", label: FA.gamePass, href: "/xbox-game-pass" },
      { key: "Gift cards", label: FA.giftCards, href: giftHref || "/gift-card/xbox" },
    ];
  }
  return [
    { key: "Accounts", label: FA.accounts, href: SHOP_ACCOUNTS_HREF },
    { key: "Gift cards", label: FA.giftCards, href: giftHref },
  ];
}

export function playstationHubTabs() {
  return giftShopBannerTabs("playstation", "/gift-card/playstation");
}

export function telegramShopFaq() {
  return [
    {
      q: "یوزرنیم را چطور وارد کنم؟",
      paragraphs: ["همان شناسه عمومی تلگرام، بدون فاصله و معمولاً بدون @."],
    },
    {
      q: "رمز تلگرام می‌خواهید؟",
      paragraphs: ["خیر. ورود به حساب شما از مسیر شارژینو انجام نمی‌شود."],
    },
    {
      q: "تحویل چطور است؟",
      paragraphs: ["تحویل دیجیتال است و پس از تأیید پرداخت روی همان یوزرنیم انجام می‌شود."],
    },
  ];
}

export function telegramShopSeo(name, description) {
  const brand = name || "تلگرام";
  const paragraphs = String(description || "")
    .split(/\n+/)
    .map((row) => row.replace(/\*\*/g, "").trim())
    .filter(Boolean);
  const blocks = paragraphs.length
    ? paragraphs.map((p) => ({ p }))
    : [
        {
          p: `${brand} برای تلگرام است و با تومان از شارژینو خریده می‌شود. معمولاً فقط یوزرنیم عمومی لازم است؛ رمز تلگرام گرفته نمی‌شود.`,
        },
      ];
  return { title: `خرید ${brand}`, blocks };
}

export function giftShopFaq(name) {
  const brand = name || FA.giftCards;
  return [
    {
      q: `چطور گیفت کارت ${brand} را ردیم کنم؟`,
      steps: [
        "با روشی که راحت‌ترید وارد حساب پلتفرم شوید",
        "به بخش وارد کردن کد بروید",
        "کد را وارد کنید",
        "موجودی معمولاً بلافاصله یا با کمی تأخیر اضافه می‌شود.",
      ],
      intro: "روند ساده است:",
      after: "اگر مشکلی پیش آمد، با پشتیبانی تماس بگیرید یا همین مراحل را دوباره انجام دهید.",
    },
    {
      q: `آیا می‌شود گیفت کارت ${brand} را برای اشتراک پلتفرم استفاده کرد؟`,
      paragraphs: [
        "بله، بستگی به نوع کارت دارد. بعضی کارت‌ها کیف پول را شارژ می‌کنند و با آن می‌شود اشتراک خرید؛ بعضی مستقیماً مدت اشتراک می‌دهند.",
      ],
    },
    {
      q: `چطور گیفت کارت ${brand} را برای دوست بفرستم؟`,
      paragraphs: [
        "بعد از پرداخت، کد را از سفارش بردارید و هر وقت خواستید برای دوست‌تان بفرستید.",
      ],
    },
    {
      q: `چطور بدون ردیم، موجودی گیفت کارت ${brand} را ببینم؟`,
      paragraphs: [
        "در صفحهٔ رسمی ردیم، کد را وارد کنید؛ سیستم نشان می‌دهد کارت برای چیست و آیا قبلاً استفاده شده یا نه.",
      ],
    },
    {
      q: `گیفت کارت ${brand} را برای چه می‌شود استفاده کرد؟`,
      paragraphs: [
        `گیفت کارت ${brand} اعتبار فروشگاه همان پلتفرم است: بازی، DLC، ارز داخل بازی یا اشتراک.`,
      ],
    },
    {
      q: `اعتبار گیفت کارت ${brand} تا کی است؟`,
      paragraphs: [
        "معمولاً تاریخ انقضا ندارد. کارت‌های پروموشن ممکن است مهلت داشته باشند.",
      ],
    },
  ];
}

export function psPlusFaq() {
  return [
    {
      q: "شارژینو چیست؟",
      paragraphs: [
        "شارژینو فروشگاه خرید گیفت کارت، اشتراک، شارژ بازی و خدمات مرتبط است. پلی‌استیشن پلاس را از کاتالوگ همین صفحه انتخاب می‌کنید و بعد از پرداخت، کد روی سفارش شما قرار می‌گیرد.",
      ],
    },
    {
      q: "خرید اشتراک از شارژینو امن است؟",
      paragraphs: [
        "پرداخت در مسیر فروشگاه انجام می‌شود و پشتیبانی در دسترس است. ریجن اشتراک را با حساب پلی‌استیشن خود یکی کنید.",
      ],
    },
    {
      q: "چطور پلی‌استیشن پلاس بخرم؟",
      paragraphs: [
        "ریجن را انتخاب کنید، مدت و سطح اشتراک را از کاتالوگ بردارید، پرداخت را کامل کنید و کد را از سفارش بگیرید.",
      ],
    },
    {
      q: "اگر سفارش مشکل داشت چه کنم؟",
      paragraphs: [
        "با پشتیبانی تماس بگیرید و شماره سفارش را بگویید تا وضعیت تحویل بررسی شود.",
      ],
    },
  ];
}

export function psPlusSeo() {
  return {
    title: "خرید پلی‌استیشن پلاس",
    blocks: [
      {
        p: "اگر روی کنسول بازی می‌کنید، اشتراک پرمیوم یکی از بهترین هدیه‌ها به خودتان است. با خرید پلی‌استیشن پلاس از شارژینو به کتابخانه‌ای از بازی‌های قدیم و جدید دسترسی دارید؛ لازم نیست هر عنوان را جدا بخرید. بازی داستانی تک‌نفره یا دنیای چندنفره، با یک اشتراک انتخاب گسترده‌تری دارید.",
      },
      { h2: "پلی‌استیشن پلاس ارزان‌تر" },
      {
        p: "عضویت چند سطح دارد: اسنشیال برای پایه کار، و سطوح بالاتر با امکانات بیشتر مثل کاتالوگ بازی‌های کلاسیک و فرصت امتحان عنوان‌های تازه. از همین صفحه سطحی را بردارید که به کارتان می‌آید.",
      },
      { h2: "قیمت پلی‌استیشن پلاس" },
      {
        p: "با یک اشتراک می‌توانید ژانرهای مختلف را بدون خرید جداگانه بازی کنید. سطح اشتراک را از کاتالوگ همین صفحه انتخاب کنید؛ قیمت‌ها تومان و از کاتالوگ است.",
      },
      { h2: "روش خرید پلی‌استیشن پلاس" },
      { p: "برای خرید پلی‌استیشن پلاس این مسیر را بروید:" },
      {
        list: [
          "از همین صفحه ریجن و سطح اشتراک را از کاتالوگ انتخاب کنید",
          "جزئیات پیشنهاد را بخوانید تا همان چیزی را بخرید که می‌خواهید، از جمله محدودیت ریجن",
          "دکمهٔ خرید را بزنید و پرداخت را کامل کنید",
          "پس از تأیید پرداخت، کد روی سفارش شماست",
          "اگر راهنمایی لازم داشتید، از همان صفحه با پشتیبانی حرف بزنید",
        ],
      },
      { p: "کد را ردیم کنید و از اشتراک استفاده کنید. اگر مشکلی بود، پشتیبانی در دسترس است." },
    ],
  };
}

export const TOPUP_SHOP_CHROME = {
  amount: "مقدار",
  searchPack: "جستجوی بسته",
  server: "سرور",
  gameDevice: "گیم دیوایس",
  deliveryTime: GIFT_SHOP_CHROME.deliveryTime,
  instant: GIFT_SHOP_CHROME.instant,
  deliveryInstructions: GIFT_SHOP_CHROME.deliveryInstructions,
  deliveryInstructionsBody:
    "بعد از پرداخت، شارژینو حساب بازی را شارژ می‌کند. اگر فیلدی در کارت خرید آمد، همان را پر کنید.",
  deliveryInstructionsWithId:
    "اطلاعات خواسته‌شده را در همین کارت وارد کنید. بعد از پرداخت، شارژینو حساب را شارژ می‌کند.",
  idAckLabel: "نسخه و شناسه درست است",
  idAckRequired: "نسخه و شناسه را تأیید کن.",
  deliveryInstructionsSteps: [
    "دیوایس و مقدار شارژ را انتخاب کنید.",
    "اگر فیلد حساب یا شناسه آمد، همان را وارد کنید.",
    "پرداخت را کامل کنید؛ شارژینو سفارش را انجام می‌دهد.",
  ],
  buyNow: GIFT_SHOP_CHROME.buyNow,
  total: "جمع",
  moneyBack: GIFT_SHOP_CHROME.moneyBack,
  moneyBackNote: GIFT_SHOP_CHROME.moneyBackNote,
  fastCheckout: GIFT_SHOP_CHROME.fastCheckout,
  liveSupport: GIFT_SHOP_CHROME.liveSupport,
  liveSupportNote: GIFT_SHOP_CHROME.liveSupportNote,
  disclaimer:
    "",
  faqTitle: GIFT_SHOP_CHROME.faqTitle,
  trustTitle: GIFT_SHOP_CHROME.trustTitle,
  trustSubtitle: "از انتخاب بسته تا شارژ حساب، خرید تحت نظارت شارژینو است",
  trustRows: [
    "شارژ مستقیم توسط شارژینو",
    "تحویل سریع",
    "پشتیبانی شبانه‌روزی",
    "پرداخت امن و فوری",
    "حفاظت خریدار",
    "بسته‌های متنوع شارژ",
  ],
  processTitle: GIFT_SHOP_CHROME.processTitle,
  processSteps: [
    {
      title: "۱. بسته را انتخاب کنید",
      text: "مقدار شارژ را از کارت‌ها بردارید.",
    },
    {
      title: "۲. پرداخت را کامل کنید",
      text: "اگر لازم باشد اطلاعات حساب یا شناسه را وارد می‌کنید و پرداخت می‌کنید.",
    },
    {
      title: "۳. حساب شارژ می‌شود",
      text: "شارژینو سفارش را انجام می‌دهد؛ فروشندهٔ ثالث در کار نیست.",
    },
  ],
};

export function topupShopFaq(name) {
  const game = name || FA.topUps;
  return [
    {
      q: `چطور ${game} را شارژ کنم؟`,
      steps: [
        "بستهٔ موردنظر را از کارت‌ها انتخاب کنید",
        "اگر فیلد حساب یا شناسه خواسته شد، همان را وارد کنید",
        "پرداخت را کامل کنید",
        "شارژینو حساب بازی را شارژ می‌کند",
      ],
      intro: "روند ساده است:",
      after: "اگر مشکلی پیش آمد، با پشتیبانی تماس بگیرید و شماره سفارش را بگویید.",
    },
    {
      q: "آیا باید ریجن یا گیم دیوایس انتخاب کنم؟",
      paragraphs: [
        "برای بازی‌هایی مثل پابجی که ریجن ندارند، همین صفحه بدون انتخاب ریجن کار می‌کند. اگر بازی چند دستگاه دارد (مثلاً اف‌سی روی پی‌سی، ایکس‌باکس یا پلی‌استیشن)، گیم دیوایس را از چیپ‌ها برمی‌دارید تا بسته درست شارژ شود.",
      ],
    },
    {
      q: "شارژ را چه کسی انجام می‌دهد؟",
      paragraphs: [
        "شارژینو خودش سفارش را انجام می‌دهد؛ چه از کاتالوگ تأمین‌کننده باشد و چه با اطلاعاتی که شما وارد می‌کنید. فروشندهٔ شخص ثالث در این دسته نیست.",
      ],
    },
    {
      q: "اگر سفارش مشکل داشت چه کنم؟",
      paragraphs: [
        "با پشتیبانی تماس بگیرید و شماره سفارش را بگویید تا وضعیت شارژ بررسی شود.",
      ],
    },
  ];
}

export function topupShopSeo(name) {
  const game = name || FA.topUps;
  return {
    title: `خرید شارژ ${game}`,
    blocks: [
      {
        p: `خرید شارژ ${game} با تومان از شارژینو. بسته را از همین صفحه انتخاب کنید؛ بعد از پرداخت، شارژینو حساب بازی را شارژ می‌کند.`,
      },
      { h2: `شارژ ${game}` },
      {
        p: `برای این دسته فروشندهٔ ثالث وجود ندارد. بسته‌ها از کاتالوگ شارژینو است و اگر شناسهٔ بازیکن لازم باشد، در کارت خرید وارد می‌شود.`,
      },
      { h2: `روش خرید شارژ ${game}` },
      {
        list: [
          "مقدار شارژ را از کارت‌ها انتخاب کنید",
          "اگر بازی چند سرور دارد، سرور را مشخص کنید",
          "در صورت نیاز شناسهٔ بازیکن را وارد کنید",
          "دکمهٔ خرید را بزنید و پرداخت را کامل کنید",
          "پس از تأیید پرداخت، شارژینو سفارش را انجام می‌دهد",
        ],
      },
    ],
  };
}

export function giftShopSeo(name) {
  const brand = name || FA.giftCards;
  return {
    title: `خرید گیفت کارت ${brand}`,
    blocks: [
      {
        p: `خرید گیفت کارت ${brand} با تومان از شارژینو. با این کد دیجیتال می‌توانید بازی، DLC، ارز داخل بازی و اشتراک بخرید. بعد از پرداخت، کد روی سفارش شما قرار می‌گیرد.`,
      },
      { h2: `گیفت کارت ${brand} برای فروش` },
      {
        p: `کارت‌ها ریجن‌محور هستند؛ ریجن کارت را با حساب‌تان یکی کنید. از همین صفحه ریجن و مبلغ را از کاتالوگ انتخاب کنید.`,
      },
      { h2: `خرید گیفت کارت ${brand}` },
      {
        p: `مبلغ را از کاتالوگ انتخاب کنید، پرداخت را کامل کنید و کد را از سفارش بردارید.`,
      },
      { h2: `روش خرید گیفت کارت ${brand}` },
      {
        p: `خرید گیفت کارت ${brand} در شارژینو این‌طور است:`,
      },
      {
        list: [
          "در همین صفحه ریجن و مبلغ گیفت کارت را انتخاب کنید",
          "جزئیات پیشنهاد را بخوانید تا همان چیزی را بخرید که می‌خواهید",
          "دکمهٔ خرید را بزنید و پرداخت را کامل کنید",
          "پس از تأیید پرداخت، کد روی سفارش شماست",
          "اگر راهنمایی لازم داشتید، از همان صفحه با پشتیبانی حرف بزنید",
        ],
      },
      {
        p: "کد را ردیم کنید و از خرید استفاده کنید. اگر مشکلی بود، پشتیبانی در دسترس است.",
      },
    ],
  };
}
