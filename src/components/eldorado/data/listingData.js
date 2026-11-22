export const LISTING_COPY = {
  title: "آگهی‌ها",
  newOffer: "ثبت آگهی اکانت",
  editOffer: "ویرایش آگهی",
  emptyTitle: "هنوز آگهی نداری",
  emptyText: "بعد از احراز و شبا، آگهی اکانت را با عکس بساز و منتشر کن.",
  blockedTitle: "فروش هنوز باز نیست",
  gateIntroCta: "شروع احراز هویت",
  gateContinueCta: "ادامه احراز / شبا",
  reviewNote: "آگهی بعد از ارسال در صف ادمین می‌ماند. تا تأیید ادمین روی پلتفرم دیده نمی‌شود.",
  liveNote: "آگهی بعد از ارسال در صف ادمین می‌ماند. تا تأیید ادمین روی پلتفرم دیده نمی‌شود.",
  photos: "عکس‌های بازی",
  photosHint: "یک عکس پروفایل لازم است. بقیه اختیاری‌اند، مگر ادمین پیوست یک ویژگی را برای این بازی اجباری کرده باشد.",
  video: "فیلم بازی",
  videoHint: "اختیاری. فیلم mp4 یا webm، حداکثر ۲۵ مگابایت.",
  place: "ارسال برای بررسی",
  mediaMissing: "برای انتشار، عکس پروفایل بازی لازم است.",
  gameStep: "بازی",
  detailsStep: "مشخصات اکانت",
  priceStep: "قیمت",
  reviewStep: "بازبینی",
  pickGame: "بازی را انتخاب کن",
  searchGame: "جستجوی بازی",
  customGame: "بازی در فهرست نیست — نامش را بنویس",
  customGameHint: "بازی جدید تا تأیید سیاست بازی در ادمین منتشر نمی‌شود.",
  accountTitle: "عنوان آگهی",
  description: "توضیحات",
  descriptionHint: "رمز، ایمیل، شماره و لینک خارجی ننویس. تحویل فقط داخل سفارش است.",
  price: "قیمت (تومان)",
  publisher: "ناشر",
  next: "ادامه",
  back: "بازگشت",
  saveDraft: "ذخیره پیش‌نویس",
  submit: "ارسال برای بررسی",
  pause: "توقف",
  resume: "ازسرگیری",
  edit: "ویرایش",
  listingCta: "ثبت آگهی",
};

export const ITEM_LISTING_COPY = {
  title: "آگهی‌های آیتم",
  newOffer: "ثبت آگهی آیتم",
  emptyTitle: "هنوز آگهی آیتم نداری",
  emptyText: "بازی را از بازارچه انتخاب کن. فقط بازی‌هایی اینجاست که ادمین تأمین فروشنده و روش تحویلشان را تأیید کرده.",
  gameHint: "اگر اسم فیزر و سیدر فرق داشته باشد، ادمین همان بازی بازارچه را وصل کرده. اینجا همان بازی را انتخاب می‌کنی.",
  recommended: "پیشنهادی",
  noGames: "هنوز بازی‌ای برای آگهی آیتم باز نشده. ادمین باید تأمین فروشنده و روش تحویل را روی بازی بازارچه تأیید کند.",
  type: "نوع آیتم",
  delivery: "روش تحویل",
  stock: "موجودی",
  min: "حداقل خرید",
  unitPrice: "قیمت هر عدد (تومان)",
  photosHint: "یک عکس پروفایل لازم است. بقیه اختیاری‌اند.",
};

export const CURRENCY_LISTING_COPY = {
  title: "آگهی‌های ارز",
  newOffer: "ثبت آگهی ارز",
  emptyTitle: "هنوز آگهی ارز نداری",
  emptyText: "بازی را از بازارچه انتخاب کن، عکس کاور بگذار و نرخ را برای بررسی بفرست.",
  gameHint: "نرخ را برای یک واحد نمایش می‌نویسی. خریدار همان واحد را ضربدر تعداد می‌کند.",
  noGames: "هنوز بازی‌ای برای آگهی ارز باز نشده. ادمین باید واحد و حداقل یک روش تحویل را روی بازی بازارچه ذخیره کند.",
  detailsHint: "رمز، ایمیل، شماره و لینک خارجی ننویس. تحویل فقط داخل سفارش است.",
  photosHint: "یک عکس کاور لازم است تا کارت آگهی در فروشگاه خالی نماند. بقیه اختیاری‌اند.",
  mediaMissing: "برای انتشار، عکس کاور لازم است.",
  unit: "واحد قیمت",
  rate: "قیمت هر ۱ واحد",
  stock: "چقدر می‌فروشی",
  min: "کمترین سفارش",
  minutes: "زمان تحویل تضمینی (دقیقه)",
  minutesHint: "از ۵ دقیقه تا ۱۴۴۰ دقیقه (۲۴ ساعت). اگر در این مدت تحویل ندهی، سفارش برمی‌گردد.",
  region: "ریجن یا سرور",
  delivery: "روش تحویل",
  instructions: "دستور تحویل",
  rwtFallback:
    "اگر خود بازی این ارز را به‌خاطر خرید و فروش حذف کند، شارژینو بعد از تأیید تحویل آن را برنمی‌گرداند. اگر فروشنده در زمان تضمینی تحویل ندهد، سفارش برمی‌گردد.",
};

export function currencyUnitName(unit) {
  const value = typeof unit === "string" ? unit.trim() : "";
  return value || "واحد";
}

export function currencyRateLabel(unit) {
  return `قیمت هر ۱ ${currencyUnitName(unit)}`;
}

export function currencyPriceStepHint(unit) {
  const name = currencyUnitName(unit);
  return `عدد را با «${name}» بنویس، نه دانه. اگر ۱۰ ${name} داری، ۱۰ بگذار. خریدار همان عدد را در قیمت ضرب می‌کند.`;
}

export function currencyStockHint(unit) {
  const name = currencyUnitName(unit);
  return `چند ${name} آماده‌ای بفروشی؟ مثال: ۵۰ یعنی ۵۰ ${name}.`;
}

export function currencyMinHint(unit) {
  const name = currencyUnitName(unit);
  return `خریدار کمتر از این ${name} نمی‌تواند بخرد. معمولاً ۱ کافی است.`;
}

export const GAME_LISTING_COPY = {
  title: "آگهی بازی",
  newOffer: "ثبت آگهی بازی",
  emptyTitle: "هنوز آگهی بازی نداری",
  emptyText: "دیسک، کارتریج، اکانت یا راک را با عکس بساز و برای بررسی بفرست.",
  gameHint: "پلتفرم و اسم بازی را مشخص کن. نوع و مدل کنسول در مشخصات می‌آید.",
  platform: "پلتفرم",
  gameName: "اسم بازی",
  format: "نوع",
  model: "کنسول",
  condition: "وضعیت",
  region: "ریجن",
  edition: "نسخه",
  dlc: "کد الحاقیه",
  shipping: "ارسال",
  photosHint: "یک عکس پروفایل لازم است. بقیه اختیاری‌اند.",
};

export const LISTING_STEPS = [
  { id: "game", label: LISTING_COPY.gameStep },
  { id: "details", label: LISTING_COPY.detailsStep },
  { id: "price", label: LISTING_COPY.priceStep },
  { id: "review", label: LISTING_COPY.reviewStep },
];
