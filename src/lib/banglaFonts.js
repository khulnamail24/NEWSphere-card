/**
 * Unified Bengali Font Registry for NEWSphere Photo Card Studio.
 * Combines 10 verified Google Fonts Bengali families (CORS-safe for Canvas PNG export),
 * 4 popular Bangladeshi newsroom system fonts, and SutonnyMJ (ANSI/Bijoy).
 */

export const BANGLA_FONTS = [
  {
    id: "Hind Siliguri",
    label: "Hind Siliguri — মডার্ন নিউজ (ডিফল্ট)",
    cssFamily: '"Hind Siliguri", "Noto Sans Bengali", sans-serif',
    headlineWeight: 600,
    subWeight: 500,
    dateWeight: 600,
    urlWeight: 500,
    isGoogle: true,
    isAnsi: false,
  },
  {
    id: "Noto Sans Bengali",
    label: "Noto Sans Bengali — ক্লিন হেডলাইন",
    cssFamily: '"Noto Sans Bengali", "Hind Siliguri", sans-serif',
    headlineWeight: 600,
    subWeight: 500,
    dateWeight: 600,
    urlWeight: 500,
    isGoogle: true,
    isAnsi: false,
  },
  {
    id: "Noto Serif Bengali",
    label: "Noto Serif Bengali — ক্লাসিক সংবাদপত্র",
    cssFamily: '"Noto Serif Bengali", "Tiro Bangla", serif',
    headlineWeight: 600,
    subWeight: 500,
    dateWeight: 600,
    urlWeight: 500,
    isGoogle: true,
    isAnsi: false,
  },
  {
    id: "Anek Bangla",
    label: "Anek Bangla — নিউজ হেডলাইন",
    cssFamily: '"Anek Bangla", "Hind Siliguri", sans-serif',
    headlineWeight: 600,
    subWeight: 500,
    dateWeight: 600,
    urlWeight: 500,
    isGoogle: true,
    isAnsi: false,
  },
  {
    id: "Baloo Da 2",
    label: "Baloo Da 2 — ডিসপ্লে বাংলা",
    cssFamily: '"Baloo Da 2", "Hind Siliguri", sans-serif',
    headlineWeight: 600,
    subWeight: 500,
    dateWeight: 600,
    urlWeight: 500,
    isGoogle: true,
    isAnsi: false,
  },
  {
    id: "Alkatra",
    label: "Alkatra — স্টাইলিশ ক্যালিগ্রাফি",
    cssFamily: '"Alkatra", "Noto Serif Bengali", serif',
    headlineWeight: 600,
    subWeight: 500,
    dateWeight: 600,
    urlWeight: 500,
    isGoogle: true,
    isAnsi: false,
  },
  {
    id: "Tiro Bangla",
    label: "Tiro Bangla — সম্পাদকীয় সেরিফ",
    cssFamily: '"Tiro Bangla", "Noto Serif Bengali", serif',
    headlineWeight: 400,
    subWeight: 400,
    dateWeight: 400,
    urlWeight: 400,
    isGoogle: true,
    isAnsi: false,
  },
  {
    id: "Mina",
    label: "Mina — জিওমেট্রিক বাংলা",
    cssFamily: '"Mina", "Hind Siliguri", sans-serif',
    headlineWeight: 600,
    subWeight: 500,
    dateWeight: 600,
    urlWeight: 400,
    isGoogle: true,
    isAnsi: false,
  },
  {
    id: "Atma",
    label: "Atma — আকর্ষণীয় ডিসপ্লে",
    cssFamily: '"Atma", "Baloo Da 2", cursive',
    headlineWeight: 600,
    subWeight: 500,
    dateWeight: 600,
    urlWeight: 500,
    isGoogle: true,
    isAnsi: false,
  },
  {
    id: "Galada",
    label: "Galada — ক্যালিগ্রাফিক স্ক্রিপ্ট",
    cssFamily: '"Galada", "Noto Serif Bengali", cursive',
    headlineWeight: 400,
    subWeight: 400,
    dateWeight: 400,
    urlWeight: 400,
    isGoogle: true,
    isAnsi: false,
  },
  {
    id: "SolaimanLipi",
    label: "SolaimanLipi — সোলাইমান লিপি (পিসি ফন্ট)",
    cssFamily: '"SolaimanLipi", "Noto Serif Bengali", serif',
    headlineWeight: 600,
    subWeight: 500,
    dateWeight: 600,
    urlWeight: 400,
    isGoogle: false,
    isAnsi: false,
  },
  {
    id: "Kalpurush",
    label: "Kalpurush — কালপুরুষ (পিসি ফন্ট)",
    cssFamily: '"Kalpurush", "Noto Serif Bengali", serif',
    headlineWeight: 600,
    subWeight: 500,
    dateWeight: 600,
    urlWeight: 400,
    isGoogle: false,
    isAnsi: false,
  },
  {
    id: "Nikosh",
    label: "Nikosh — নিকষ (পিসি ফন্ট)",
    cssFamily: '"Nikosh", "Noto Serif Bengali", serif',
    headlineWeight: 600,
    subWeight: 500,
    dateWeight: 600,
    urlWeight: 400,
    isGoogle: false,
    isAnsi: false,
  },
  {
    id: "Siyam Rupali",
    label: "Siyam Rupali — সিয়াম রূপালী (পিসি ফন্ট)",
    cssFamily: '"Siyam Rupali", "Hind Siliguri", sans-serif',
    headlineWeight: 600,
    subWeight: 500,
    dateWeight: 600,
    urlWeight: 400,
    isGoogle: false,
    isAnsi: false,
  },
  {
    id: "SutonnyMJ",
    label: "SutonnyMJ (ANSI / বিজয়)",
    cssFamily: '"SutonnyMJ", "Noto Serif Bengali", sans-serif',
    headlineWeight: 600,
    subWeight: 500,
    dateWeight: 600,
    urlWeight: 400,
    isGoogle: false,
    isAnsi: true,
  },
];

export const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?" +
  [
    "family=Alkatra:wght@400;500;600;700",
    "family=Anek+Bangla:wght@300;400;500;600;700",
    "family=Atma:wght@400;500;600;700",
    "family=Baloo+Da+2:wght@400;500;600;700",
    "family=Galada",
    "family=Hind+Siliguri:wght@300;400;500;600;700",
    "family=Mina:wght@400;700",
    "family=Noto+Sans+Bengali:wght@300;400;500;600;700",
    "family=Noto+Serif+Bengali:wght@300;400;500;600;700",
    "family=Tiro+Bangla:ital@0;1",
    "display=swap",
  ].join("&");

const FONT_MAP = new Map(BANGLA_FONTS.map((f) => [f.id, f]));

export function getFontSpec(fontKey) {
  return FONT_MAP.get(fontKey) || FONT_MAP.get("Hind Siliguri");
}

/**
 * Force browser to download & activate the exact Bengali unicode-range subset
 * before HTML5 Canvas draws with it.
 */
export async function ensureCanvasFontLoaded(fontKey, weight) {
  if (typeof document === "undefined" || !document.fonts || !document.fonts.load) {
    return;
  }
  const spec = getFontSpec(fontKey);
  if (!spec || spec.isAnsi) return;
  const w = weight || spec.headlineWeight || 600;
  const sample = "নিউজস্ফিয়ার আগামী দিনে ১৩ ডিসেম্বর, ২০২৬ জানুয়ারি ফেব্রুয়ারি সেপ্টেম্বর ০১২৩৪৫৬৭৮৯";
  try {
    await Promise.all([
      document.fonts.load(`${w} 54px "${spec.id}"`, sample),
      document.fonts.load(`600 44px "${spec.id}"`, sample),
      document.fonts.load(`500 38px "${spec.id}"`, sample),
      document.fonts.load(`400 32px "${spec.id}"`, sample),
    ]);
  } catch {
    // ignore load error and fall back gracefully
  }
}
