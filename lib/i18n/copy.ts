import type { Locale } from "@/lib/i18n/locales";

/**
 * Built-in words on teacher sites: buttons, section headings, labels, badges.
 *
 * Teachers can replace ANY of these per site and per language from the dashboard
 * (SiteSettings.copyOverrides = { [key]: { en?, si?, ta? } }), e.g. "Enrol" -> "Register now",
 * or a Sinhala heading of their own. Placeholders in {braces} are filled in at render time;
 * an override may drop a placeholder but may not invent one (lib/validation/copy.ts).
 *
 * Sinhala strings follow the Claude Design boards where they exist. Sinhala and Tamil strings
 * should be reviewed by native speakers before launch.
 */
export const COPY = {
  // header + navigation
  "nav.about": { en: "About", si: "හැඳින්වීම", ta: "அறிமுகம்" },
  "nav.classes": { en: "Classes", si: "පන්ති", ta: "வகுப்புகள்" },
  "nav.results": { en: "Results", si: "ප්‍රතිඵල", ta: "பெறுபேறுகள்" },
  "nav.resources": { en: "Resources", si: "සම්පත්", ta: "வளங்கள்" },
  "nav.posts": { en: "News", si: "පුවත්", ta: "செய்திகள்" },
  "nav.faq": { en: "FAQ", si: "ප්‍රශ්න", ta: "கேள்விகள்" },
  "nav.contact": { en: "Contact", si: "සම්බන්ධ වන්න", ta: "தொடர்பு" },
  "nav.menu": { en: "Menu", si: "මෙනුව", ta: "மெனு" },
  "nav.skipToContent": { en: "Skip to content", si: "අන්තර්ගතයට යන්න", ta: "உள்ளடக்கத்திற்குச் செல்லவும்" },
  "header.lmsLogin": { en: "Login to LMS", si: "LMS වෙත පිවිසෙන්න", ta: "LMS உள்நுழைவு" },
  "lang.label": { en: "Language", si: "භාෂාව", ta: "மொழி" },

  // calls to action
  "cta.enrol": { en: "Enrol", si: "ලියාපදිංචි වන්න", ta: "சேருங்கள்" },
  "cta.enrolBatch": { en: "Enrol for {batch}", si: "{batch} සඳහා ලියාපදිංචි වන්න", ta: "{batch} இற்குச் சேருங்கள்" },
  "cta.enrolClass": { en: "Enrol in this class", si: "මෙම පන්තියට ලියාපදිංචි වන්න", ta: "இந்த வகுப்பில் சேருங்கள்" },
  "cta.whatsapp": { en: "Chat on WhatsApp", si: "WhatsApp හරහා කතා කරන්න", ta: "WhatsApp இல் பேசுங்கள்" },
  "cta.call": { en: "Call", si: "අමතන්න", ta: "அழையுங்கள்" },
  "cta.email": { en: "Email", si: "ඊමේල්", ta: "மின்னஞ்சல்" },
  "cta.directions": { en: "Get directions", si: "මාර්ගය බලන්න", ta: "வழியைப் பார்க்கவும்" },
  "cta.readMore": { en: "Read more", si: "තව කියවන්න", ta: "மேலும் படிக்க" },
  "cta.download": { en: "Download", si: "බාගන්න", ta: "பதிவிறக்கவும்" },
  "cta.watch": { en: "Watch video", si: "වීඩියෝව නරඹන්න", ta: "காணொளியைப் பார்க்கவும்" },
  "cta.leaveReview": { en: "Leave a Google review", si: "Google සමාලෝචනයක් දෙන්න", ta: "Google மதிப்புரை எழுதுங்கள்" },
  "mobileBar.whatsapp": { en: "WhatsApp", si: "WhatsApp", ta: "WhatsApp" },
  "mobileBar.call": { en: "Call", si: "අමතන්න", ta: "அழைக்க" },
  "mobileBar.enrol": { en: "Enrol", si: "ලියාපදිංචිය", ta: "சேர" },

  // section headings (eyebrow + title)
  "about.eyebrow": { en: "About the teacher", si: "ගුරුවරයා ගැන", ta: "ஆசிரியர் பற்றி" },
  "classes.eyebrow": { en: "Classes & timetable", si: "පන්ති සහ කාලසටහන", ta: "வகுப்புகள் மற்றும் நேர அட்டவணை" },
  "classes.title": { en: "Find the right class.", si: "ඔබට ගැළපෙන පන්තිය සොයන්න.", ta: "உங்களுக்கு ஏற்ற வகுப்பைக் கண்டறியுங்கள்." },
  "results.eyebrow": { en: "Results wall", si: "ප්‍රතිඵල", ta: "பெறுபேறுகள்" },
  "testimonials.eyebrow": { en: "What students say", si: "සිසුන් පවසන දේ", ta: "மாணவர்கள் கூறுவது" },
  "resources.eyebrow": { en: "Free resources", si: "නොමිලේ සම්පත්", ta: "இலவச வளங்கள்" },
  "posts.eyebrow": { en: "Latest news", si: "නවතම පුවත්", ta: "சமீபத்திய செய்திகள்" },
  "videos.eyebrow": { en: "Videos", si: "වීඩියෝ", ta: "காணொளிகள்" },
  "gallery.eyebrow": { en: "Gallery", si: "ඡායාරූප", ta: "படங்கள்" },
  "locations.eyebrow": { en: "Where to find us", si: "අප සොයා ගන්න", ta: "எங்களைக் கண்டறிய" },
  "faq.eyebrow": { en: "Questions parents ask", si: "දෙමාපියන් අසන ප්‍රශ්න", ta: "பெற்றோர் கேட்கும் கேள்விகள்" },
  "contact.eyebrow": { en: "Get in touch", si: "සම්බන්ධ වන්න", ta: "தொடர்பு கொள்ளுங்கள்" },

  // classes
  "class.seatsLeft": { en: "{count} seats left", si: "ආසන {count}ක් ඉතිරියි", ta: "{count} இடங்கள் உள்ளன" },
  "class.fewSeatsLeft": { en: "Only {count} seats left", si: "ආසන {count}ක් පමණක් ඉතිරියි", ta: "{count} இடங்கள் மட்டுமே உள்ளன" },
  "class.full": { en: "Class full", si: "පන්තිය පිරී ඇත", ta: "வகுப்பு நிரம்பியது" },
  "class.fee": { en: "LKR {amount}", si: "රු. {amount}", ta: "ரூ. {amount}" },
  "class.perMonth": { en: "/ month", si: "/ මසකට", ta: "/ மாதம்" },
  "class.starts": { en: "Starts {date}", si: "{date} ආරම්භ වේ", ta: "{date} ஆரம்பம்" },
  "class.syllabus.LOCAL": { en: "Local syllabus", si: "දේශීය විෂය නිර්දේශය", ta: "உள்நாட்டுப் பாடத்திட்டம்" },
  "class.syllabus.CAMBRIDGE": { en: "Cambridge", si: "කේම්බ්‍රිජ්", ta: "கேம்பிரிட்ஜ்" },
  "class.syllabus.EDEXCEL": { en: "Edexcel", si: "එඩෙක්සෙල්", ta: "எடெக்சல்" },
  "class.syllabus.OTHER": { en: "Other syllabus", si: "වෙනත් විෂය නිර්දේශය", ta: "பிற பாடத்திட்டம்" },
  "class.medium.SI": { en: "Sinhala medium", si: "සිංහල මාධ්‍යය", ta: "சிங்கள மொழிமூலம்" },
  "class.medium.EN": { en: "English medium", si: "ඉංග්‍රීසි මාධ්‍යය", ta: "ஆங்கில மொழிமூலம்" },
  "class.medium.TA": { en: "Tamil medium", si: "දෙමළ මාධ්‍යය", ta: "தமிழ் மொழிமூலம்" },
  "class.type.THEORY": { en: "Theory", si: "න්‍යාය", ta: "கோட்பாடு" },
  "class.type.REVISION": { en: "Revision", si: "පුනරීක්ෂණ", ta: "மீட்டல்" },
  "class.type.PAPER": { en: "Paper class", si: "ප්‍රශ්න පත්‍ර පන්තිය", ta: "வினாத்தாள் வகுப்பு" },
  "class.type.INDIVIDUAL": { en: "Individual", si: "පුද්ගලික", ta: "தனிப்பட்ட" },
  "class.mode.PHYSICAL": { en: "Physical", si: "පන්ති ශාලාව", ta: "நேரடி" },
  "class.mode.ONLINE": { en: "Online", si: "මාර්ගගත", ta: "இணையவழி" },
  "class.mode.HYBRID": { en: "Hall + online", si: "ශාලාව සහ මාර්ගගත", ta: "நேரடி + இணையவழி" },
  "filter.batch": { en: "Batch", si: "කණ්ඩායම", ta: "தொகுதி" },
  "filter.type": { en: "Type", si: "වර්ගය", ta: "வகை" },
  "filter.mode": { en: "Mode", si: "ක්‍රමය", ta: "முறை" },
  "filter.all": { en: "All", si: "සියල්ල", ta: "அனைத்தும்" },
  "filter.showing": { en: "Showing {count} classes", si: "පන්ති {count}ක් පෙන්වයි", ta: "{count} வகுப்புகள் காட்டப்படுகின்றன" },
  "view.cards": { en: "Cards", si: "කාඩ්පත්", ta: "அட்டைகள்" },
  "view.timetable": { en: "Weekly timetable", si: "සතිපතා කාලසටහන", ta: "வாராந்த நேர அட்டவணை" },

  // days (plural form for "every Saturday")
  "day.0": { en: "Sundays", si: "ඉරිදා", ta: "ஞாயிறு" },
  "day.1": { en: "Mondays", si: "සඳුදා", ta: "திங்கள்" },
  "day.2": { en: "Tuesdays", si: "අඟහරුවාදා", ta: "செவ்வாய்" },
  "day.3": { en: "Wednesdays", si: "බදාදා", ta: "புதன்" },
  "day.4": { en: "Thursdays", si: "බ්‍රහස්පතින්දා", ta: "வியாழன்" },
  "day.5": { en: "Fridays", si: "සිකුරාදා", ta: "வெள்ளி" },
  "day.6": { en: "Saturdays", si: "සෙනසුරාදා", ta: "சனி" },
  "dayShort.0": { en: "Sun", si: "ඉරි", ta: "ஞாயி" },
  "dayShort.1": { en: "Mon", si: "සඳු", ta: "திங்" },
  "dayShort.2": { en: "Tue", si: "අඟ", ta: "செவ்" },
  "dayShort.3": { en: "Wed", si: "බදා", ta: "புத" },
  "dayShort.4": { en: "Thu", si: "බ්‍රහ", ta: "வியா" },
  "dayShort.5": { en: "Fri", si: "සිකු", ta: "வெள்" },
  "dayShort.6": { en: "Sat", si: "සෙන", ta: "சனி" },
  "time.am": { en: "{time} am", si: "පෙ.ව. {time}", ta: "மு.ப. {time}" },
  "time.pm": { en: "{time} pm", si: "ප.ව. {time}", ta: "பி.ப. {time}" },

  // results + testimonials
  "result.islandRank": { en: "Island rank", si: "දිවයින් ස්ථානය", ta: "அகில இலங்கை நிலை" },
  "result.districtRank": { en: "District rank", si: "දිස්ත්‍රික් ස්ථානය", ta: "மாவட்ட நிலை" },
  "result.zScore": { en: "Z-score", si: "Z අගය", ta: "Z புள்ளி" },
  "result.grade": { en: "Grade", si: "ශ්‍රේණිය", ta: "தரம்" },
  "result.marks": { en: "Marks", si: "ලකුණු", ta: "புள்ளிகள்" },
  "result.verified": { en: "Verified by teacher", si: "ගුරුවරයා තහවුරු කළා", ta: "ஆசிரியரால் சரிபார்க்கப்பட்டது" },
  "result.allYears": { en: "All years", si: "සියලු වසර", ta: "அனைத்து ஆண்டுகள்" },
  "testimonial.verified": { en: "Verified student", si: "තහවුරු කළ සිසුවෙක්", ta: "சரிபார்க்கப்பட்ட மாணவர்" },

  // site chrome
  "faq.open": { en: "Show answer", si: "පිළිතුර බලන්න", ta: "பதிலைக் காட்டு" },
  "footer.poweredBy": { en: "Powered by Aries Technologies", si: "Aries Technologies මගින් බලගැන්වේ", ta: "Aries Technologies வழங்கும் சேவை" },
  "footer.rights": { en: "© {year} {name}. All rights reserved.", si: "© {year} {name}. සියලු හිමිකම් ඇවිරිණි.", ta: "© {year} {name}. அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை." },
  "demo.notice": {
    en: "Demo site: every person, result and contact detail here is fictional.",
    si: "ආදර්ශ වෙබ් අඩවියකි: මෙහි සියලු පුද්ගලයන්, ප්‍රතිඵල සහ සම්බන්ධතා තොරතුරු කල්පිතයි.",
    ta: "மாதிரி இணையதளம்: இங்குள்ள அனைத்து நபர்கள், பெறுபேறுகள் மற்றும் தொடர்பு விவரங்கள் கற்பனையானவை.",
  },
  "hero.nowEnrolling": { en: "Now enrolling", si: "දැන් ලියාපදිංචි විය හැක", ta: "இப்போது சேர்க்கை நடைபெறுகிறது" },
} as const satisfies Record<string, Record<Locale, string>>;

export type CopyKey = keyof typeof COPY;
export const COPY_KEYS = Object.keys(COPY) as CopyKey[];

export type CopyOverrides = Partial<Record<CopyKey, Partial<Record<Locale, string>>>>;

export type CopyVars = Record<string, string | number>;

const PLACEHOLDER = /\{(\w+)\}/g;

export function placeholdersOf(text: string): string[] {
  return [...text.matchAll(PLACEHOLDER)].map((m) => m[1]);
}

function fill(text: string, vars?: CopyVars): string {
  if (!vars) return text;
  return text.replace(PLACEHOLDER, (whole, name: string) => (name in vars ? String(vars[name]) : whole));
}

/**
 * Resolve copy for one page: the teacher's override for this page's language, otherwise the
 * built-in text in that language. An override is any text the teacher types, in any script:
 * e.g. an English heading on the Sinhala page is just the "si" override written in English.
 */
export function createCopy(locale: Locale, overrides: CopyOverrides = {}) {
  return function t(key: CopyKey, vars?: CopyVars): string {
    return fill(overrides[key]?.[locale] ?? COPY[key][locale], vars);
  };
}

export type Translate = ReturnType<typeof createCopy>;
