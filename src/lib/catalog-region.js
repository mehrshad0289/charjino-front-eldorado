const LABELS = {
  global: "جهانی",
  worldwide: "جهانی",
  ww: "جهانی",
  cis: "سی‌آی‌اس",
  ru: "روسیه",
  russia: "روسیه",
  us: "آمریکا",
  usa: "آمریکا",
  na: "آمریکای شمالی",
  "north america": "آمریکای شمالی",
  "united states": "آمریکا",
  ir: "ایران",
  iran: "ایران",
  kz: "قزاقستان",
  uk: "انگلیس",
  gb: "انگلیس",
  "united kingdom": "انگلیس",
  eu: "اروپا",
  europe: "اروپا",
  tr: "ترکیه",
  turkey: "ترکیه",
  try: "ترکیه",
  de: "آلمان",
  germany: "آلمان",
  fr: "فرانسه",
  it: "ایتالیا",
  es: "اسپانیا",
  ae: "امارات",
  uae: "امارات",
  sa: "عربستان",
  ksa: "عربستان",
  kw: "کویت",
  qa: "قطر",
  bh: "بحرین",
  om: "عمان",
  in: "هند",
  india: "هند",
  br: "برزیل",
  ar: "آرژانتین",
  cl: "شیلی",
  mx: "مکزیک",
  ca: "کانادا",
  canada: "کانادا",
  au: "استرالیا",
  nz: "نیوزیلند",
  jp: "ژاپن",
  kr: "کره",
  tw: "تایوان",
  hk: "هنگ‌کنگ",
  sg: "سنگاپور",
  my: "مالزی",
  th: "تایلند",
  vn: "ویتنام",
  ph: "فیلیپین",
  id: "اندونزی",
  pl: "لهستان",
  nl: "هلند",
  se: "سوئد",
  no: "نروژ",
  dk: "دانمارک",
  fi: "فنلاند",
  at: "اتریش",
  ch: "سوئیس",
  be: "بلژیک",
  ie: "ایرلند",
  pt: "پرتغال",
  gr: "یونان",
  cz: "چک",
  ro: "رومانی",
  hu: "مجارستان",
  ua: "اوکراین",
  kh: "کامبوج",
  cambodia: "کامبوج",
  bd: "بنگلادش",
  mo: "ماکائو",
  by: "بلاروس",
  cn: "چین",
  latam: "آمریکای لاتین",
  mena: "خاورمیانه",
  sea: "آسیای جنوب‌شرقی",
};

const HUB_FA_NAMES = {
  "wild-rift": "وایلد ریفت",
  "pubg-mobile": "پابجی موبایل",
  pubg: "پابجی",
  "free-fire": "فری فایر",
  "mobile-legends": "موبایل لجندز",
  steam: "استیم",
  itunes: "آیتونز",
  "google-play": "گوگل پلی",
  roblox: "روبلاکس",
  playstation: "پلی‌استیشن",
  "playstation-plus": "پلی‌استیشن پلاس",
  xbox: "ایکس‌باکس",
  "xbox-game-pass": "گیم پس",
  nintendo: "نینتندو",
  valorant: "ولورانت",
  discord: "دیسکورد",
  netflix: "نتفلیکس",
  fortnite: "فورتنایت",
  telegram: "تلگرام",
  "telegram-stars": "ستاره تلگرام",
  "telegram-premium": "پرمیوم تلگرام",
  amazon: "آمازون",
  "razer-gold": "ریزر گلد",
  "league-of-legends": "لیگ لجندز",
  "cod-mobile": "کالاف دیوتی",
  "genshin-impact": "گنشین",
};

export function catalogRegionLabel(value) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return "";
  if (/[\u0600-\u06FF]/.test(raw)) return raw;
  return LABELS[raw.toLowerCase()] ?? raw;
}

export function preferFaTitle(record) {
  const rec = record && typeof record === "object" ? record : {};
  const fa = typeof rec.title === "string" ? rec.title.trim() : "";
  const en = typeof rec.titleEn === "string" ? rec.titleEn.trim() : typeof rec.nameEn === "string" ? rec.nameEn.trim() : "";
  if (/[\u0600-\u06FF]/.test(fa)) return fa;
  if (/[\u0600-\u06FF]/.test(en)) return en;
  return fa || en;
}

function asHubString(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function hubFamilyKey(hubKey) {
  let id = asHubString(hubKey).toLowerCase();
  if (id.startsWith("giftcard-")) id = id.slice("giftcard-".length);
  if (!id) return "";
  const match = id.match(/^(.+)-([a-z]{2})$/);
  if (match && LABELS[match[2]]) return match[1];
  return id;
}

export function shortHubGameName(raw, hubKey = "") {
  const family = hubFamilyKey(hubKey);
  const blob = `${asHubString(raw)} ${asHubString(hubKey)} ${family}`;
  if (/wild[\s_-]*rift|وایلد[\s\u200c]*ریفت/i.test(blob)) return "وایلد ریفت";
  if (HUB_FA_NAMES[family]) return HUB_FA_NAMES[family];
  let title = asHubString(raw);
  if (!title) return "";
  title = title.replace(/\s*\([^)]*\)\s*$/g, "");
  title = title.replace(/\b(wc|gift\s*cards?|giftcard|top-?ups?)\b/gi, " ");
  title = title.replace(/گیفت[\s\u200c]*کارت/g, " ");
  title = title.replace(/شارژ(?:[\s\u200c]+(?:بازی|اکانت))?/g, " ");
  title = title.replace(/وایلد[\s\u200c]*کور/g, " ");
  title = title.replace(/\s+(ریجن|region)\s+\S+$/i, "");
  const words = title.replace(/\s+/g, " ").trim().split(/\s+/).filter(Boolean);
  if (words.length && LABELS[words[words.length - 1].toLowerCase()]) words.pop();
  while (words.length > 2 && /^(wc|id|us|vn|th|my|ph|sg|kh|ae|uk|eu)$/i.test(words[words.length - 1])) {
    words.pop();
  }
  if (words.length > 2 && family && family.split("-").length <= 2) {
    return words.slice(0, 2).join(" ");
  }
  return words.join(" ");
}

export function searchHubTitle({ title, titleEn, nameEn, hubKey, region } = {}) {
  const raw = preferFaTitle({ title, titleEn: titleEn || nameEn }) || asHubString(titleEn) || asHubString(nameEn);
  const hub = shortHubGameName(raw, hubKey);
  const regionFa = catalogRegionLabel(region);
  if (regionFa && hub && !hub.includes(regionFa)) return `${hub} ${regionFa}`;
  return hub || raw;
}
