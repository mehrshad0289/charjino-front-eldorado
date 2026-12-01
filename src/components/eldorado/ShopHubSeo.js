const SAFETY = [
  {
    title: "با خیال راحت بخر",
    text: "بعد از پرداخت، پول نزد شارژینو می‌ماند. فروشنده تا وقتی تأیید کنی همه‌چیز درست است پولی نمی‌گیرد.",
  },
  {
    title: "آگهی را بررسی کن",
    text: "مشخصات همان صفحه را بخوان. چیزی که می‌خری باید با توضیح و عکس آگهی یکی باشد.",
  },
  {
    title: "اگر فرق داشت، پول برمی‌گردد",
    text: "اگر تحویل با آگهی یکی نبود، خبر بده تا سفارش بررسی شود.",
  },
];

const COPY = {
  accounts: {
    h1: (name) => `خرید اکانت ${name}`,
    intro: (name) =>
      `آگهی‌های اکانت ${name} را در شارژینو مقایسه کنید. هر پیشنهاد عنوان، عکس، مشخصات و قیمت دارد و تا تأیید ادمین در این صفحه دیده نمی‌شود. بعد از خرید، پول نزد شارژینو می‌ماند تا خودتان تحویل را تأیید کنید.`,
    listTitle: (name) => `اکانت‌های ${name}`,
    listBody: (name) =>
      `آگهی را با مشخصات همان بازی بسنجید: سطح، رنک و نوع دسترسی. عکسی که فروشنده گذاشته باید با توضیح آگهی یکی باشد. اگر دسترسی ایمیل در آگهی آمده، قبل از خرید همان ردیف را بخوانید.`,
    buyTitle: (name) => `خرید اکانت ${name}`,
    buyBody: (name) =>
      `آگهی را انتخاب کنید که با چیزی که می‌خواهید یکی است. قیمت را با بقیهٔ پیشنهادهای ${name} مقایسه کنید و فقط همان صفحه‌ای را بخرید که مشخصاتش را خوانده‌اید.`,
    howTitle: (name) => `روش خرید اکانت ${name}`,
    steps: (name) => [
      `آگهی‌های اکانت ${name} را ببین و همان را که می‌خواهی انتخاب کن.`,
      `مشخصات و قیمت همان آگهی را بخوان.`,
      `دکمهٔ خرید را بزن و پرداخت را انجام بده.`,
      `اگر تحویل فوری باشد مشخصات همان لحظه می‌آید؛ وگرنه فروشنده در مهلتی که روی آگهی نوشته تحویل می‌دهد.`,
      `وارد اکانت شو، با آگهی مقایسه کن و اطلاعات ورود را عوض کن.`,
      `وقتی مطمئن شدی سفارش را «دریافت شد» بزن.`,
      `اگر خواستی برای فروشنده نظر بگذار تا خریدار بعدی تصمیم راحت‌تری بگیرد.`,
    ],
    countSuffix: "آگهی فعال",
  },
  items: {
    h1: (name) => `خرید آیتم ${name}`,
    intro: (name) =>
      `آگهی‌های آیتم ${name} را در شارژینو مقایسه کنید. هر پیشنهاد عنوان، عکس، مشخصات و قیمت تومان دارد. بعد از خرید، پول نزد شارژینو می‌ماند تا تحویل را تأیید کنید.`,
    listTitle: (name) => `آیتم‌های ${name}`,
    listBody: () =>
      `آگهی را با مقدار، نوع آیتم و عکس فروشنده بسنجید. اگر فیلتر عددی یا توضیح اضافه دارد، همان ردیف را قبل از خرید بخوانید.`,
    buyTitle: (name) => `خرید آیتم ${name}`,
    buyBody: (name) =>
      `آگهی را انتخاب کنید که با چیزی که می‌خواهید یکی است. قیمت را با بقیهٔ پیشنهادهای ${name} مقایسه کنید و فقط همان صفحه را بخرید.`,
    howTitle: (name) => `روش خرید آیتم ${name}`,
    steps: (name) => [
      `آگهی‌های آیتم ${name} را ببین و همان را که می‌خواهی انتخاب کن.`,
      `مشخصات و قیمت همان آگهی را بخوان.`,
      `دکمهٔ خرید را بزن و پرداخت را انجام بده.`,
      `فروشنده در مهلت آگهی تحویل می‌دهد.`,
      `وقتی مطمئن شدی سفارش را «دریافت شد» بزن.`,
    ],
    countSuffix: "آگهی فعال",
  },
  currency: {
    h1: (name) => `خرید ارز ${name}`,
    intro: (name) =>
      `آگهی‌های ارز ${name} را در شارژینو مقایسه کنید. قیمت هر آگهی به تومان است و تا تأیید تحویل، پول نزد شارژینو می‌ماند.`,
    listTitle: (name) => `ارز ${name}`,
    listBody: () =>
      `مقدار، نرخ و روش تحویل را با توضیح آگهی بسنجید. اگر فروشنده محدودیتی نوشته، قبل از خرید همان متن را بخوانید.`,
    buyTitle: (name) => `خرید ارز ${name}`,
    buyBody: (name) =>
      `آگهی را انتخاب کنید که مقدار و قیمتش با نیاز شما یکی است. فقط همان صفحهٔ ${name} را بخرید که مشخصاتش را خوانده‌اید.`,
    howTitle: (name) => `روش خرید ارز ${name}`,
    steps: (name) => [
      `آگهی‌های ارز ${name} را ببین و مقدار مناسب را انتخاب کن.`,
      `قیمت تومان و توضیح تحویل را بخوان.`,
      `پرداخت را انجام بده.`,
      `بعد از تحویل، سفارش را تأیید کن.`,
    ],
    countSuffix: "آگهی ارز",
  },
  games: {
    h1: (name) => `خرید بازی ${name}`,
    intro: (name) =>
      `آگهی‌های بازی ${name} را در شارژینو مقایسه کنید. دیسک، کارتریج، اکانت و راک پیشنهاد فروشنده‌ها است. مشخصات و قیمت همان صفحه است.`,
    listTitle: (name) => `بازی‌های ${name}`,
    listBody: () =>
      `پلتفرم، وضعیت دیسک یا اکانت و عکس آگهی را با توضیح فروشنده بسنجید. اگر ریجن یا نسخه نوشته شده، قبل از خرید همان ردیف را بخوانید.`,
    buyTitle: (name) => `خرید بازی ${name}`,
    buyBody: (name) =>
      `آگهی را انتخاب کنید که با کنسول و نسخه‌ای که می‌خواهید یکی است. قیمت را با بقیهٔ پیشنهادهای ${name} مقایسه کنید.`,
    howTitle: (name) => `روش خرید بازی ${name}`,
    steps: (name) => [
      `آگهی‌های بازی ${name} را ببین و همان را که می‌خواهی انتخاب کن.`,
      `مشخصات، ریجن و قیمت را بخوان.`,
      `پرداخت را انجام بده.`,
      `بعد از تحویل، سفارش را تأیید کن.`,
    ],
    countSuffix: "آگهی فعال",
  },
};

export function shopHubFaqItems(kind = "accounts", gameName) {
  const name = gameName || "بازی";
  const copy = COPY[kind] || COPY.accounts;
  return [
    { q: copy.h1(name), a: copy.intro(name) },
    { q: copy.listTitle(name), a: copy.listBody(name) },
    { q: copy.buyTitle(name), a: copy.buyBody(name) },
    { q: copy.howTitle(name), a: copy.steps(name).join(" ") },
    {
      q: "پول شما چطور امن می‌ماند",
      a: SAFETY.map((item) => `${item.title}. ${item.text}`).join(" "),
    },
  ];
}

export default function ShopHubSeo({ kind = "accounts", gameName, countLabel, title, intro }) {
  const name = gameName || "بازی";
  const copy = COPY[kind] || COPY.accounts;
  const heading = title || copy.h1(name);
  const lead = intro || copy.intro(name);

  return (
    <div className="mb-16 mt-12 lg:mt-20">
      <section aria-label="امنیت پول">
        <h2 className="mb-6 text-center text-[24px] font-bold leading-[34px] lg:mb-8 lg:text-[30px] lg:leading-[40px]">
          پول شما چطور امن می‌ماند
        </h2>
        <ol className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
          {SAFETY.map((item, index) => (
            <li
              key={item.title}
              className="rounded-lg bg-white p-5 shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px,rgba(9,9,11,0.02)_0px_12px_8px_0px]"
            >
              <span className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-brand text-[16px] font-bold">
                {index + 1}
              </span>
              <h3 className="mb-2 text-[18px] font-bold leading-[26px] lg:text-[20px]">{item.title}</h3>
              <p className="text-[15px] leading-[24px] text-graytext lg:text-[16px] lg:leading-[26px]">{item.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12 lg:mt-16" aria-label="اعتماد خریدار">
        <h2 className="mb-6 text-center text-[22px] font-bold leading-[32px] lg:text-[30px] lg:leading-[40px]">
          مورد اعتماد خریداران
        </h2>
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
          {[
            "هویت فروشنده قبل از ثبت آگهی بررسی شده است.",
            "پول تا تأیید تحویل نزد شارژینو می‌ماند.",
            "اگر آگهی با چیزی که تحویل گرفته‌ای فرق داشت، پول برمی‌گردد.",
          ].map((line) => (
            <li
              key={line}
              className="rounded-lg bg-white px-4 py-5 text-[15px] leading-[24px] shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px,rgba(9,9,11,0.02)_0px_12px_8px_0px]"
            >
              {line}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 lg:mt-[96px]">
        <h1 className="mb-3 text-[24px] font-bold leading-[34px]">{heading}</h1>
        {countLabel ? (
          <p className="mb-4 inline-flex items-center rounded-lg bg-brand px-3 py-2 text-[14px] font-bold">
            {countLabel} {copy.countSuffix}
          </p>
        ) : null}
        <p className="mb-4 text-[16px] leading-[28px]">{lead}</p>
        <h2 className="mb-2 font-bold leading-[24px]">{copy.listTitle(name)}</h2>
        <p className="mb-4 text-[16px] leading-[28px]">{copy.listBody(name)}</p>
        <h2 className="mb-2 font-bold leading-[24px]">{copy.buyTitle(name)}</h2>
        <p className="mb-4 text-[16px] leading-[28px]">{copy.buyBody(name)}</p>
        <h2 className="mb-2 font-bold leading-[24px]">{copy.howTitle(name)}</h2>
        <ol className="list-decimal space-y-2 pe-1 ps-6 text-[16px] leading-[28px]">
          {copy.steps(name).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
    </div>
  );
}
