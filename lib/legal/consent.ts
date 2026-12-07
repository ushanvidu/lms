import type { Locale } from "@/lib/i18n/locales";

/**
 * Student-photo and result consent (phase 8). Two uses:
 *  - CONSENT_CHECKBOX: what the teacher confirms in the Results/Testimonials editors;
 *  - renderConsentForm(): a printable form (en/si/ta) the teacher gives to the student and a
 *    parent or guardian, served by /sites/{id}/results/consent-form.
 * The platform never shows a student photo without `consentGiven` (lib/content/publish.ts), and
 * the date the teacher confirmed it is kept (Result.consentRecordedAt).
 * English needs a legal review before launch; Sinhala and Tamil are drafts for the D20 review.
 */

export { CONSENT_CHECKBOX } from "@/lib/legal/consent-labels";

type ConsentText = {
  lang: string;
  title: string;
  intro: string;
  agree: string;
  items: string[];
  notes: string[];
  student: string;
  guardian: string;
  name: string;
  signature: string;
  date: string;
  exam: string;
  print: string;
};

const TEXT: Record<Locale, ConsentText> = {
  en: {
    lang: "English",
    title: "Consent to show a student's result and photo",
    intro: "{teacher} would like to show your exam result on their class website, {site}. Please read this, tick what you agree to, and sign.",
    agree: "I agree that the following may be shown on the website:",
    items: ["My name, school and exam result.", "My photo, next to my result.", "A short comment from me about the classes."],
    notes: [
      "Anyone on the internet can see the website, and search engines such as Google may list it.",
      "Agreeing is optional and does not affect the student's classes in any way.",
      "You can withdraw this consent at any time by telling {teacher}. The result, photo and comment will then be removed from the website.",
      "If the student is under 18, a parent or guardian must also sign.",
    ],
    student: "Student",
    guardian: "Parent or guardian (if the student is under 18)",
    name: "Name",
    signature: "Signature",
    date: "Date",
    exam: "Exam and year",
    print: "Print",
  },
  si: {
    lang: "සිංහල",
    title: "සිසුවෙකුගේ ප්‍රතිඵලය සහ ඡායාරූපය පෙන්වීමට එකඟතාවය",
    intro: "{teacher} ඔබේ විභාග ප්‍රතිඵලය තම පන්ති වෙබ් අඩවියේ ({site}) පෙන්වීමට කැමැත්තෙන් සිටී. කරුණාකර මෙය කියවා, ඔබ එකඟ වන දේ සලකුණු කර අත්සන් කරන්න.",
    agree: "පහත දෑ වෙබ් අඩවියේ පෙන්වීමට මම එකඟ වෙමි:",
    items: ["මගේ නම, පාසල සහ විභාග ප්‍රතිඵලය.", "මගේ ප්‍රතිඵලය අසල මගේ ඡායාරූපය.", "පන්ති ගැන මගේ කෙටි අදහසක්."],
    notes: [
      "අන්තර්ජාලයේ ඕනෑම අයෙකුට වෙබ් අඩවිය දැකිය හැකි අතර, Google වැනි සෙවුම් යන්ත්‍ර එය ලැයිස්තුගත කළ හැක.",
      "එකඟ වීම ඔබේ කැමැත්ත මතය; එය සිසුවාගේ පන්තිවලට කිසිසේත් බලපාන්නේ නැත.",
      "{teacher}ට දැනුම් දීමෙන් ඕනෑම වේලාවක මෙම එකඟතාවය ඉල්ලා අස්කර ගත හැක. එවිට ප්‍රතිඵලය, ඡායාරූපය සහ අදහස වෙබ් අඩවියෙන් ඉවත් කෙරේ.",
      "සිසුවා වයස අවුරුදු 18ට අඩු නම්, දෙමාපියෙකු හෝ භාරකරුවෙකුද අත්සන් කළ යුතුය.",
    ],
    student: "සිසුවා",
    guardian: "දෙමාපියා හෝ භාරකරු (සිසුවා වයස අවුරුදු 18ට අඩු නම්)",
    name: "නම",
    signature: "අත්සන",
    date: "දිනය",
    exam: "විභාගය සහ වර්ෂය",
    print: "මුද්‍රණය කරන්න",
  },
  ta: {
    lang: "தமிழ்",
    title: "மாணவரின் பெறுபேற்றையும் புகைப்படத்தையும் காட்டுவதற்கான சம்மதம்",
    intro: "{teacher} அவர்கள் உங்கள் பரீட்சைப் பெறுபேற்றைத் தமது வகுப்பு இணையதளத்தில் ({site}) காட்ட விரும்புகிறார். தயவுசெய்து இதை வாசித்து, நீங்கள் சம்மதிப்பவற்றைக் குறித்து, கையொப்பமிடுங்கள்.",
    agree: "பின்வருவன இணையதளத்தில் காட்டப்படுவதற்கு நான் சம்மதிக்கிறேன்:",
    items: ["எனது பெயர், பாடசாலை மற்றும் பரீட்சைப் பெறுபேறு.", "எனது பெறுபேற்றுக்கு அருகில் எனது புகைப்படம்.", "வகுப்புகள் பற்றிய எனது சிறு கருத்து."],
    notes: [
      "இணையத்தில் எவரும் இந்த இணையதளத்தைப் பார்க்கலாம்; Google போன்ற தேடுபொறிகள் இதைப் பட்டியலிடலாம்.",
      "சம்மதிப்பது உங்கள் விருப்பம்; இது மாணவரின் வகுப்புகளை எவ்விதத்திலும் பாதிக்காது.",
      "{teacher} அவர்களிடம் தெரிவிப்பதன் மூலம் எப்போது வேண்டுமானாலும் இந்தச் சம்மதத்தை மீளப்பெறலாம். அப்போது பெறுபேறு, புகைப்படம், கருத்து ஆகியவை இணையதளத்திலிருந்து நீக்கப்படும்.",
      "மாணவர் 18 வயதுக்குக் குறைவானவராயின், பெற்றோர் அல்லது பாதுகாவலரும் கையொப்பமிட வேண்டும்.",
    ],
    student: "மாணவர்",
    guardian: "பெற்றோர் அல்லது பாதுகாவலர் (மாணவர் 18 வயதுக்குக் குறைவானவராயின்)",
    name: "பெயர்",
    signature: "கையொப்பம்",
    date: "திகதி",
    exam: "பரீட்சையும் ஆண்டும்",
    print: "அச்சிடு",
  },
};

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

/** A standalone, printable HTML page (system fonts: phones and PCs ship Sinhala and Tamil faces). */
export function renderConsentForm({ locale, teacher, site, languageHref }: { locale: Locale; teacher: string; site: string; languageHref: (l: Locale) => string }): string {
  const t = TEXT[locale];
  const fill = (s: string) => escapeHtml(s).replaceAll("{teacher}", escapeHtml(teacher)).replaceAll("{site}", escapeHtml(site));
  const signBlock = (who: string, extra = "") =>
    `<fieldset><legend>${escapeHtml(who)}</legend>${[t.name, t.signature, t.date].map((l) => `<p class="line"><span>${escapeHtml(l)}</span></p>`).join("")}${extra}</fieldset>`;
  const languages = (Object.keys(TEXT) as Locale[])
    .map((l) => (l === locale ? `<strong>${escapeHtml(TEXT[l].lang)}</strong>` : `<a href="${escapeHtml(languageHref(l))}" lang="${l}">${escapeHtml(TEXT[l].lang)}</a>`))
    .join(" · ");
  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${escapeHtml(t.title)}</title>
<style>
  body { margin: 0 auto; max-width: 44rem; padding: 32px 24px; color: #111; background: #fff;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Sinhala", "Iskoola Pota", "Noto Sans Tamil", "Latha", sans-serif;
    line-height: ${locale === "en" ? 1.5 : 1.8}; }
  h1 { font-size: 1.4rem; margin: 0 0 12px; }
  ul.items { list-style: none; padding: 0; }
  ul.items li { margin: 8px 0; }
  ul.items li::before { content: "☐"; margin-right: 10px; font-size: 1.2em; }
  fieldset { border: 1px solid #999; border-radius: 6px; margin: 20px 0; padding: 8px 16px 16px; }
  legend { font-weight: 600; padding: 0 6px; }
  .line { display: flex; gap: 12px; align-items: flex-end; margin: 18px 0 0; }
  .line span { min-width: 8rem; }
  .line::after { content: ""; flex: 1; border-bottom: 1px solid #333; }
  nav { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 24px; font-size: .9rem; }
  button { font: inherit; padding: 6px 14px; }
  @media print { nav { display: none; } body { padding: 0; } }
</style>
</head>
<body>
<nav><span>${languages}</span><button type="button" onclick="window.print()">${escapeHtml(t.print)}</button></nav>
<h1>${escapeHtml(t.title)}</h1>
<p>${fill(t.intro)}</p>
<p><strong>${escapeHtml(t.agree)}</strong></p>
<ul class="items">${t.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>
<ul>${t.notes.map((n) => `<li>${fill(n)}</li>`).join("")}</ul>
${signBlock(t.student, `<p class="line"><span>${escapeHtml(t.exam)}</span></p>`)}
${signBlock(t.guardian)}
</body>
</html>`;
}
