/* Contact Us (/contact-us) page data. Layout follows the contact capture.
   Icomoon glyphs decode empty — card icons and accordion chevrons are inline
   SVGs. */

export const CONTACT_BANNER = {
  src: "/static-pages/v2/about-us-banner-desktop.png",
  mobileSrc: "/static-pages/v2/about-us-banner-mobile.png",
  alt: "Contact Us Page Banner Image",
};

export const CONTACT_PAGE = {
  title: "چطور می‌توانیم کمک کنیم؟",
  body: "پشتیبانی شارژینو تیکت‌های سفارش، پرداخت و حساب را بررسی می‌کند. می‌توانی عکس هم پیوست کنی.",
  cards: [
    {
      icon: "chat",
      iconBg: "bg-contactblue",
      title: "ارسال تیکت",
      text: "در داشبورد موضوع را بنویس، توضیح بده و اگر لازم است عکس پیوست کن.",
      action: { label: "ارسال تیکت", ariaLabel: "ارسال تیکت", href: "/dashboard/tickets/new", dark: true },
    },
    {
      icon: "list",
      iconBg: "bg-badgebg",
      title: "تیکت‌های من",
      text: "گفتگو با پشتیبانی مثل چت است. فهرست تیکت‌ها در داشبورد است.",
      action: { label: "تیکت‌های من", ariaLabel: "تیکت‌های من", href: "/dashboard/tickets", dark: false },
    },
    {
      icon: "articles",
      iconBg: "bg-guarantee",
      title: "جستجوی مقاله‌ها",
      text: "جواب گارانتی اکانت، قوانین فروشنده و بازگشت وجه را در مرکز راهنما ببین.",
      action: { label: "جستجوی مقاله‌ها", ariaLabel: "جستجوی مقاله‌ها", href: "/support", dark: false },
    },
  ],
  ticket: {
    heading: "تیکت جدید",
    subject: "موضوع",
    category: "موضوع کلی",
    orderNumber: "شماره سفارش (اختیاری)",
    body: "توضیح",
    photos: "پیوست عکس",
    photosHint: "حداکثر پنج تصویر، هر کدام تا ۳ مگابایت. JPG، PNG یا WEBP.",
    submit: "ثبت تیکت",
    loginTitle: "برای ارسال تیکت وارد شو",
    loginText: "ورود با پیامک است. بعد از ورود به همین صفحه برمی‌گردی.",
    login: "ورود",
    mine: "تیکت‌های من",
    emptyTitle: "هنوز تیکتی نیست",
    empty: "تیکت جدید بفرست. گفتگو با پشتیبانی همین‌جا مثل چت باز می‌شود.",
    emptyPreview: "بدون پیام",
    emptyThread: "هنوز پیامی نیست.",
    pick: "یک تیکت را از فهرست انتخاب کن.",
    reply: "ارسال",
    replyPlaceholder: "پیام…",
    send: "ارسال",
    youPrefix: "شما: ",
    closed: "این تیکت بسته شده است.",
    back: "بازگشت به لیست تیکت‌ها",
    you: "تو",
    staff: "پشتیبانی شارژینو",
  },
  categories: [
    { id: "order", label: "سفارش" },
    { id: "payment", label: "پرداخت" },
    { id: "delivery", label: "تحویل" },
    { id: "account", label: "حساب" },
    { id: "other", label: "سایر" },
  ],
  statuses: {
    open: "باز",
    answered: "پاسخ‌داده‌شده",
    closed: "بسته‌شده",
  },
};
