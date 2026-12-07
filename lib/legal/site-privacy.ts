import type { Locale } from "@/lib/i18n/locales";

/**
 * Privacy notice shown on every teacher site at /privacy (and linked from the footer and both
 * forms). The teacher is the one who decides how enquiries are used; Tecla Laboratories hosts the
 * site and stores the data on their behalf. It describes what the code actually does: the two
 * forms, cookie-free page counts, hashed IPs for rate limits (cleared daily by the maintenance
 * job), Cloudflare Turnstile, YouTube loading on click, results shown only with consent.
 *
 * Not overridable from the dashboard (unlike lib/i18n/copy.ts). {teacher} is filled in at render.
 * The English text needs a legal review before launch; Sinhala and Tamil are drafts for the D20
 * native-speaker review.
 */

export const SITE_PRIVACY_UPDATED = "2026-12-07";

export type PrivacySection = { heading: string; body: string };
export type PrivacyNotice = { title: string; lede: string; updated: string; contact: string; sections: PrivacySection[] };

const NOTICE: Record<Locale, PrivacyNotice> = {
  en: {
    title: "Privacy notice",
    lede: "How this website uses the details you share.",
    updated: "Last updated",
    contact: "Contact {teacher}",
    sections: [
      {
        heading: "Who we are",
        body: "This website belongs to {teacher}, who decides how your details are used. It is hosted by Tecla Laboratories, which stores the details for {teacher} and does not use them for anything else.",
      },
      {
        heading: "What we collect",
        body: "When you send an enquiry or ask for a download, we receive your name and phone number and, if you add them, the class you chose and your message. That is all the forms collect.",
      },
      {
        heading: "Why",
        body: "Only to reply to you about classes and resources. Your number is never sold or shared for advertising.",
      },
      {
        heading: "Visits to this website",
        body: "We count page visits without cookies and we don't store your IP address. To stop spam, a scrambled (hashed) form of your IP address is kept for up to a day, and the forms may use Cloudflare Turnstile, which checks your browser for signs of automated use. YouTube videos load only when you press play.",
      },
      {
        heading: "Students' results and photos",
        body: "Results, photos and comments are shown only with the student's agreement, and a parent's or guardian's when the student is under 18. To have one removed, contact {teacher}.",
      },
      {
        heading: "How long we keep details, and your choices",
        body: "Enquiries are kept while {teacher} needs them to arrange classes. You can ask {teacher} at any time to show you, correct or delete your details.",
      },
    ],
  },
  si: {
    title: "රහස්‍යතා දැනුම්දීම",
    lede: "ඔබ ලබා දෙන විස්තර මෙම වෙබ් අඩවිය භාවිත කරන ආකාරය.",
    updated: "අවසන් වරට යාවත්කාලීන කළේ",
    contact: "{teacher} අමතන්න",
    sections: [
      {
        heading: "අප කවුද",
        body: "මෙම වෙබ් අඩවිය {teacher} සතුය. ඔබේ විස්තර භාවිත කරන ආකාරය තීරණය කරන්නේ {teacher} විසිනි. අඩවිය Tecla Laboratories මගින් සත්කාරකත්වය සපයන අතර, එය {teacher} වෙනුවෙන් පමණක් මෙම විස්තර ගබඩා කරයි; වෙනත් කිසිදු කාර්යයක් සඳහා භාවිත නොකරයි.",
      },
      {
        heading: "අප එකතු කරන දේ",
        body: "ඔබ විමසීමක් යවන විට හෝ බාගැනීමක් ඉල්ලන විට, ඔබේ නම, දුරකථන අංකය සහ ඔබ එක් කළහොත් ඔබ තෝරාගත් පන්තිය සහ ඔබේ පණිවිඩය අපට ලැබේ. පෝරම මගින් එකතු කරන්නේ ඒවා පමණි.",
      },
      {
        heading: "හේතුව",
        body: "පන්ති සහ සම්පත් ගැන ඔබට පිළිතුරු දීමට පමණි. ඔබේ අංකය කිසිවිටෙක විකුණනු හෝ දැන්වීම් සඳහා බෙදා ගනු නොලැබේ.",
      },
      {
        heading: "මෙම වෙබ් අඩවියට පිවිසීම්",
        body: "අපි කුකීස් නොමැතිව පිටු පිවිසීම් ගණන් කරන අතර ඔබේ IP ලිපිනය ගබඩා නොකරමු. ස්පෑම් වැළැක්වීමට ඔබේ IP ලිපිනයේ කේතනය කළ (hash) ආකාරයක් දිනකට නොවැඩි කාලයක් තබා ගනු ලැබේ. පෝරම සඳහා Cloudflare Turnstile භාවිත විය හැකි අතර, එය ස්වයංක්‍රීය භාවිතයේ සලකුණු සඳහා ඔබේ බ්‍රවුසරය පරීක්ෂා කරයි. YouTube වීඩියෝ පූරණය වන්නේ ඔබ play එබූ විට පමණි.",
      },
      {
        heading: "සිසුන්ගේ ප්‍රතිඵල සහ ඡායාරූප",
        body: "ප්‍රතිඵල, ඡායාරූප සහ අදහස් පෙන්වන්නේ සිසුවාගේ එකඟතාවය ඇතිව පමණි. සිසුවා වයස අවුරුදු 18ට අඩු නම් දෙමාපියෙකුගේ හෝ භාරකරුවෙකුගේ එකඟතාවයද අවශ්‍යය. එකක් ඉවත් කිරීමට {teacher} අමතන්න.",
      },
      {
        heading: "විස්තර තබා ගන්නා කාලය සහ ඔබේ තේරීම්",
        body: "පන්ති සංවිධානය කිරීමට {teacher}ට අවශ්‍ය තාක් කල් විමසීම් තබා ගනු ලැබේ. ඔබේ විස්තර බැලීමට, නිවැරදි කිරීමට හෝ මකා දැමීමට ඕනෑම වේලාවක {teacher}ගෙන් ඉල්ලිය හැක.",
      },
    ],
  },
  ta: {
    title: "தனியுரிமை அறிவிப்பு",
    lede: "நீங்கள் பகிரும் விவரங்களை இந்த இணையதளம் எவ்வாறு பயன்படுத்துகிறது.",
    updated: "கடைசியாகப் புதுப்பிக்கப்பட்டது",
    contact: "{teacher} அவர்களைத் தொடர்புகொள்ளுங்கள்",
    sections: [
      {
        heading: "நாங்கள் யார்",
        body: "இந்த இணையதளம் {teacher} அவர்களுக்குச் சொந்தமானது; உங்கள் விவரங்கள் எவ்வாறு பயன்படுத்தப்படும் என்பதை அவரே தீர்மானிக்கிறார். இதை Tecla Laboratories வழங்குகிறது; அது {teacher} அவர்களுக்காக மட்டுமே இந்த விவரங்களைச் சேமிக்கிறது, வேறு எதற்கும் பயன்படுத்துவதில்லை.",
      },
      {
        heading: "நாங்கள் சேகரிப்பவை",
        body: "நீங்கள் விசாரணை அனுப்பும்போது அல்லது பதிவிறக்கம் கேட்கும்போது, உங்கள் பெயர், தொலைபேசி எண், நீங்கள் சேர்த்தால் நீங்கள் தேர்ந்தெடுத்த வகுப்பு மற்றும் உங்கள் செய்தி எங்களுக்குக் கிடைக்கும். படிவங்கள் சேகரிப்பது இவை மட்டுமே.",
      },
      {
        heading: "ஏன்",
        body: "வகுப்புகள் மற்றும் வளங்கள் பற்றி உங்களுக்குப் பதிலளிக்க மட்டுமே. உங்கள் எண் ஒருபோதும் விற்கப்படாது, விளம்பரத்திற்காகப் பகிரப்படாது.",
      },
      {
        heading: "இந்த இணையதளத்திற்கான வருகைகள்",
        body: "குக்கீகள் இல்லாமல் பக்க வருகைகளை எண்ணுகிறோம்; உங்கள் IP முகவரியைச் சேமிப்பதில்லை. ஸ்பேமைத் தடுக்க, உங்கள் IP முகவரியின் குறியாக்கப்பட்ட (hash) வடிவம் அதிகபட்சம் ஒரு நாள் வைக்கப்படும். படிவங்கள் Cloudflare Turnstile ஐப் பயன்படுத்தலாம்; அது தானியங்கிப் பயன்பாட்டின் அறிகுறிகளுக்காக உங்கள் உலாவியைச் சரிபார்க்கும். YouTube காணொளிகள் நீங்கள் play அழுத்தும்போது மட்டுமே ஏற்றப்படும்.",
      },
      {
        heading: "மாணவர்களின் பெறுபேறுகளும் புகைப்படங்களும்",
        body: "பெறுபேறுகள், புகைப்படங்கள், கருத்துகள் மாணவரின் சம்மதத்துடன் மட்டுமே காட்டப்படும். மாணவர் 18 வயதுக்குக் குறைவானவராயின் பெற்றோர் அல்லது பாதுகாவலரின் சம்மதமும் தேவை. ஒன்றை நீக்க {teacher} அவர்களைத் தொடர்புகொள்ளுங்கள்.",
      },
      {
        heading: "விவரங்கள் வைக்கப்படும் காலமும் உங்கள் தெரிவுகளும்",
        body: "வகுப்புகளை ஏற்பாடு செய்ய {teacher} அவர்களுக்குத் தேவைப்படும் வரை விசாரணைகள் வைக்கப்படும். உங்கள் விவரங்களைப் பார்க்க, திருத்த அல்லது நீக்க எப்போது வேண்டுமானாலும் {teacher} அவர்களிடம் கேட்கலாம்.",
      },
    ],
  },
};

export function sitePrivacyNotice(locale: Locale, teacher: string): PrivacyNotice {
  const fill = (text: string) => text.replaceAll("{teacher}", teacher);
  const n = NOTICE[locale];
  return { ...n, contact: fill(n.contact), sections: n.sections.map((s) => ({ heading: s.heading, body: fill(s.body) })) };
}
