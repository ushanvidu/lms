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
  "mobileBar.label": { en: "Quick actions", si: "ඉක්මන් ක්‍රියා", ta: "விரைவுச் செயல்கள்" },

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
  "faq.eyebrow": { en: "FAQ", si: "නිතර අසන ප්‍රශ්න", ta: "அடிக்கடி கேட்கப்படும் கேள்விகள்" },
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
  "filter.showingOne": { en: "Showing 1 class", si: "පන්තියක් පෙන්වයි", ta: "1 வகுப்பு காட்டப்படுகிறது" },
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
  "result.year": { en: "Year", si: "වර්ෂය", ta: "ஆண்டு" },
  "result.rank": { en: "Rank", si: "ස්ථානය", ta: "நிலை" },
  "result.student": { en: "Student", si: "සිසුවා", ta: "மாணவர்" },
  "result.school": { en: "School", si: "පාසල", ta: "பாடசாலை" },
  "result.allYears": { en: "All years", si: "සියලු වසර", ta: "அனைத்து ஆண்டுகள்" },
  "testimonial.verified": { en: "Verified student", si: "තහවුරු කළ සිසුවෙක්", ta: "சரிபார்க்கப்பட்ட மாணவர்" },

  // site chrome
  "faq.open": { en: "Show answer", si: "පිළිතුර බලන්න", ta: "பதிலைக் காட்டு" },
  "footer.poweredBy": { en: "Powered by Tecla Laboratories", si: "Tecla Laboratories මගින් බලගැන්වේ", ta: "Tecla Laboratories வழங்கும் சேவை" },
  "footer.privacy": { en: "Privacy", si: "රහස්‍යතාව", ta: "தனியுரிமை" },
  "footer.rights": { en: "© {year} {name}. All rights reserved.", si: "© {year} {name}. සියලු හිමිකම් ඇවිරිණි.", ta: "© {year} {name}. அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை." },
  "demo.notice": {
    en: "Demo site: every person, result and contact detail here is fictional.",
    si: "ආදර්ශ වෙබ් අඩවියකි: මෙහි සියලු පුද්ගලයන්, ප්‍රතිඵල සහ සම්බන්ධතා තොරතුරු කල්පිතයි.",
    ta: "மாதிரி இணையதளம்: இங்குள்ள அனைத்து நபர்கள், பெறுபேறுகள் மற்றும் தொடர்பு விவரங்கள் கற்பனையானவை.",
  },
  "hero.nowEnrolling": { en: "Now enrolling", si: "දැන් ලියාපදිංචි විය හැක", ta: "இப்போது சேர்க்கை நடைபெறுகிறது" },
  // section titles and ledes (the h2 under each eyebrow; teachers usually rewrite these)
  "about.title": { en: "Meet {name}.", si: "{name} හඳුනා ගන්න.", ta: "{name} அவர்களைச் சந்தியுங்கள்." },
  "about.introVideo": { en: "Meet {name}", si: "{name} හඳුනා ගන්න", ta: "{name} அவர்களைச் சந்தியுங்கள்" },
  "classes.lede": {
    en: "Choose a batch, class type or mode to narrow the list.",
    si: "ලැයිස්තුව පටු කිරීමට කණ්ඩායම, පන්ති වර්ගය හෝ ක්‍රමය තෝරන්න.",
    ta: "பட்டியலைச் சுருக்க தொகுதி, வகுப்பு வகை அல்லது முறையைத் தேர்ந்தெடுக்கவும்.",
  },
  "results.title": { en: "Recent results.", si: "මෑත ප්‍රතිඵල.", ta: "சமீபத்திய பெறுபேறுகள்." },
  "results.lede": {
    en: "Results are published with each student's permission.",
    si: "ප්‍රතිඵල පළ කරන්නේ එක් එක් සිසුවාගේ අවසරය ඇතිවයි.",
    ta: "ஒவ்வொரு மாணவரின் அனுமதியுடன் பெறுபேறுகள் வெளியிடப்படுகின்றன.",
  },
  "results.more": { en: "More results", si: "තවත් ප්‍රතිඵල", ta: "மேலும் பெறுபேறுகள்" },
  "testimonials.title": { en: "In their own words.", si: "ඔවුන්ගේම වචනවලින්.", ta: "அவர்களின் சொந்த வார்த்தைகளில்." },
  "testimonials.moreOnGoogle": { en: "More reviews on Google", si: "Google හි තවත් සමාලෝචන", ta: "Google இல் மேலும் மதிப்புரைகள்" },
  "resources.title": { en: "Free notes and past papers.", si: "නොමිලේ සටහන් සහ පසුගිය ප්‍රශ්න පත්‍ර.", ta: "இலவசக் குறிப்புகளும் கடந்தகால வினாத்தாள்களும்." },
  "posts.title": { en: "Announcements.", si: "නිවේදන.", ta: "அறிவிப்புகள்." },
  "videos.title": { en: "Free lessons on video.", si: "වීඩියෝ මගින් නොමිලේ පාඩම්.", ta: "காணொளியில் இலவசப் பாடங்கள்." },
  "gallery.title": { en: "Inside the classroom.", si: "පන්ති කාමරය තුළ.", ta: "வகுப்பறையின் உள்ளே." },
  "locations.title": { en: "Where classes meet.", si: "පන්ති පැවැත්වෙන ස්ථාන.", ta: "வகுப்புகள் நடைபெறும் இடங்கள்." },
  "locations.online": { en: "Online", si: "මාර්ගගත", ta: "இணையவழி" },
  "locations.onlineBody": { en: "Live online, anywhere in Sri Lanka", si: "ශ්‍රී ලංකාවේ ඕනෑම තැනක සිට සජීවීව", ta: "இலங்கையின் எந்த இடத்திலிருந்தும் நேரலையில்" },
  "faq.title": { en: "Questions parents ask.", si: "දෙමාපියන් අසන ප්‍රශ්න.", ta: "பெற்றோர் கேட்கும் கேள்விகள்." },
  "faq.lede": {
    en: "Can't find your answer? Send a message and we'll reply on WhatsApp.",
    si: "ඔබේ පිළිතුර නැද්ද? පණිවිඩයක් එවන්න, අපි WhatsApp හරහා පිළිතුරු දෙන්නෙමු.",
    ta: "உங்கள் பதில் இல்லையா? செய்தி அனுப்புங்கள், WhatsApp இல் பதிலளிப்போம்.",
  },
  "faq.ask": { en: "Ask on WhatsApp", si: "WhatsApp හරහා අසන්න", ta: "WhatsApp இல் கேளுங்கள்" },
  "contact.title": { en: "Ready to join?", si: "එක්වීමට සූදානම්ද?", ta: "சேரத் தயாரா?" },
  "contact.lede": {
    en: "Message on WhatsApp for class times, fees and the next start date.",
    si: "පන්ති වේලාවන්, ගාස්තු සහ ඊළඟ ආරම්භක දිනය ගැන WhatsApp හරහා විමසන්න.",
    ta: "வகுப்பு நேரங்கள், கட்டணங்கள் மற்றும் அடுத்த ஆரம்பத் திகதிக்கு WhatsApp இல் செய்தி அனுப்புங்கள்.",
  },
  "contact.whatsapp": { en: "Message on WhatsApp", si: "WhatsApp පණිවිඩයක් යවන්න", ta: "WhatsApp இல் செய்தி அனுப்புங்கள்" },
  "contact.follow": { en: "Follow", si: "අනුගමනය කරන්න", ta: "பின்தொடருங்கள்" },
  "whatsapp.prefill": {
    en: "Hi, I'd like to know about your classes.",
    si: "ආයුබෝවන්, ඔබගේ පන්ති ගැන දැන ගැනීමට කැමතියි.",
    ta: "வணக்கம், உங்கள் வகுப்புகள் பற்றி அறிய விரும்புகிறேன்.",
  },

  // enquiry form
  "form.title": { en: "Send an enquiry", si: "විමසීමක් යවන්න", ta: "விசாரணை அனுப்புங்கள்" },
  "form.lede": { en: "We reply on WhatsApp or by phone.", si: "අපි WhatsApp හෝ දුරකථනයෙන් පිළිතුරු දෙන්නෙමු.", ta: "WhatsApp அல்லது தொலைபேசி மூலம் பதிலளிப்போம்." },
  "form.name": { en: "Your name", si: "ඔබේ නම", ta: "உங்கள் பெயர்" },
  "form.phone": { en: "Phone or WhatsApp", si: "දුරකථන හෝ WhatsApp අංකය", ta: "தொலைபேசி அல்லது WhatsApp" },
  "form.class": { en: "Class you're interested in", si: "ඔබ කැමති පන්තිය", ta: "நீங்கள் விரும்பும் வகுப்பு" },
  "form.classNotSure": { en: "Not sure yet", si: "තවම විශ්වාස නැත", ta: "இன்னும் உறுதியில்லை" },
  "form.message": { en: "Message", si: "පණිවිඩය", ta: "செய்தி" },
  "form.optional": { en: "(optional)", si: "(අත්‍යවශ්‍ය නොවේ)", ta: "(விருப்பத்திற்குரியது)" },
  "form.submit": { en: "Send enquiry", si: "විමසීම යවන්න", ta: "விசாரணையை அனுப்பு" },
  "form.sending": { en: "Sending…", si: "යවමින්…", ta: "அனுப்புகிறது…" },
  "form.privacy": {
    en: "Your details are only used to reply about classes.",
    si: "ඔබේ විස්තර භාවිත කරන්නේ පන්ති ගැන පිළිතුරු දීමට පමණි.",
    ta: "உங்கள் விவரங்கள் வகுப்புகள் பற்றிப் பதிலளிக்க மட்டுமே பயன்படுத்தப்படும்.",
  },
  "form.success": {
    en: "Thank you. We'll reply soon on WhatsApp or by phone.",
    si: "ස්තූතියි. අපි ඉක්මනින් WhatsApp හෝ දුරකථනයෙන් පිළිතුරු දෙන්නෙමු.",
    ta: "நன்றி. விரைவில் WhatsApp அல்லது தொலைபேசி மூலம் பதிலளிப்போம்.",
  },
  "form.error.name": { en: "Please enter your name.", si: "කරුණාකර ඔබේ නම ඇතුළත් කරන්න.", ta: "உங்கள் பெயரை உள்ளிடவும்." },
  "form.error.phone": {
    en: "Please enter a Sri Lankan phone number, e.g. 077 123 4567.",
    si: "කරුණාකර ශ්‍රී ලංකා දුරකථන අංකයක් ඇතුළත් කරන්න, උදා. 077 123 4567.",
    ta: "இலங்கைத் தொலைபேசி எண்ணை உள்ளிடவும், உ.ம். 077 123 4567.",
  },
  "form.error.message": { en: "Please keep the message under 1,000 characters.", si: "කරුණාකර පණිවිඩය අකුරු 1,000කට අඩු කරන්න.", ta: "செய்தியை 1,000 எழுத்துகளுக்குள் வைக்கவும்." },
  "form.error.rate": {
    en: "Too many messages. Please try again later, or message us on WhatsApp.",
    si: "පණිවිඩ වැඩියි. කරුණාකර පසුව උත්සාහ කරන්න, නැතහොත් WhatsApp හරහා පණිවිඩයක් එවන්න.",
    ta: "அதிகமான செய்திகள். பின்னர் முயற்சிக்கவும், அல்லது WhatsApp இல் செய்தி அனுப்புங்கள்.",
  },
  "form.error.server": {
    en: "Something went wrong. Please try again, or message us on WhatsApp.",
    si: "යම් දෝෂයක් සිදු විය. කරුණාකර නැවත උත්සාහ කරන්න, නැතහොත් WhatsApp හරහා පණිවිඩයක් එවන්න.",
    ta: "ஏதோ தவறு நடந்தது. மீண்டும் முயற்சிக்கவும், அல்லது WhatsApp இல் செய்தி அனுப்புங்கள்.",
  },
  "form.checking": { en: "Checking…", si: "පරීක්ෂා කරමින්…", ta: "சரிபார்க்கிறது…" },
  "form.error.verify": {
    en: "We couldn't check that you're a person. Please reload the page and try again, or message us on WhatsApp.",
    si: "ඔබ පුද්ගලයෙකු බව තහවුරු කළ නොහැකි විය. කරුණාකර පිටුව නැවත පූරණය කර උත්සාහ කරන්න, නැතහොත් WhatsApp හරහා පණිවිඩයක් එවන්න.",
    ta: "நீங்கள் ஒரு நபர் என்பதைச் சரிபார்க்க முடியவில்லை. பக்கத்தை மீண்டும் ஏற்றி முயற்சிக்கவும், அல்லது WhatsApp இல் செய்தி அனுப்புங்கள்.",
  },
  "form.privacyLink": { en: "Privacy notice", si: "රහස්‍යතා දැනුම්දීම", ta: "தனியுரிமை அறிவிப்பு" },
  "form.honeypot": { en: "Leave this field empty", si: "මෙම කොටුව හිස්ව තබන්න", ta: "இந்தப் புலத்தை காலியாக விடவும்" },

  // class browser + timetable + details
  "filter.none": { en: "No classes match these filters.", si: "මෙම පෙරහන්වලට ගැළපෙන පන්ති නැත.", ta: "இந்த வடிகட்டிகளுக்குப் பொருந்தும் வகுப்புகள் இல்லை." },
  "filter.reset": { en: "Show all classes", si: "සියලු පන්ති පෙන්වන්න", ta: "அனைத்து வகுப்புகளையும் காட்டு" },
  "filter.label": { en: "Filter classes", si: "පන්ති පෙරන්න", ta: "வகுப்புகளை வடிகட்டு" },
  "view.label": { en: "View", si: "දර්ශනය", ta: "காட்சி" },
  "timetable.caption": { en: "Weekly class timetable", si: "සතිපතා පන්ති කාලසටහන", ta: "வாராந்த வகுப்பு நேர அட்டவணை" },
  "timetable.time": { en: "Time", si: "වේලාව", ta: "நேரம்" },
  "timetable.morning": { en: "Morning", si: "උදෑසන", ta: "காலை" },
  "timetable.afternoon": { en: "Afternoon", si: "දහවල්", ta: "மதியம்" },
  "timetable.evening": { en: "Evening", si: "සවස", ta: "மாலை" },
  "class.details": { en: "Class details", si: "පන්තියේ විස්තර", ta: "வகுப்பு விவரங்கள்" },
  "class.schedule": { en: "Schedule", si: "කාලසටහන", ta: "நேர அட்டவணை" },
  "class.where": { en: "Where", si: "ස්ථානය", ta: "இடம்" },
  "class.startLabel": { en: "Start date", si: "ආරම්භක දිනය", ta: "ஆரம்பத் திகதி" },
  "class.seatsLabel": { en: "Seats", si: "ආසන", ta: "இடங்கள்" },
  "class.feeLabel": { en: "Fee", si: "ගාස්තුව", ta: "கட்டணம்" },
  "class.askWhatsapp": { en: "Ask about this class", si: "මෙම පන්තිය ගැන විමසන්න", ta: "இந்த வகுப்பு பற்றிக் கேளுங்கள்" },

  // resources, posts, videos
  "resource.type.PDF": { en: "PDF", si: "PDF", ta: "PDF" },
  "resource.type.IMAGE": { en: "Image", si: "රූපය", ta: "படம்" },
  "resource.type.DOC": { en: "Document", si: "ලේඛනය", ta: "ஆவணம்" },
  "resource.type.LINK": { en: "Link", si: "සබැඳිය", ta: "இணைப்பு" },
  "resource.type.OTHER": { en: "File", si: "ගොනුව", ta: "கோப்பு" },
  "resource.open": { en: "Open", si: "විවෘත කරන්න", ta: "திறக்கவும்" },
  "resource.request": { en: "Ask for it on WhatsApp", si: "WhatsApp හරහා ඉල්ලන්න", ta: "WhatsApp இல் கேளுங்கள்" },
  "resource.unlock": { en: "Get it free", si: "නොමිලේ ලබාගන්න", ta: "இலவசமாகப் பெறுங்கள்" },

  // download form for gated resources (Pro)
  "gate.title": { en: "Get this resource", si: "මෙම සම්පත ලබාගන්න", ta: "இந்த வளத்தைப் பெறுங்கள்" },
  "gate.lede": {
    en: "Leave your name and phone number and the download is yours straight away.",
    si: "ඔබේ නම සහ දුරකථන අංකය ලබා දුන් වහාම බාගත කළ හැක.",
    ta: "உங்கள் பெயரையும் தொலைபேசி எண்ணையும் தந்தவுடன் பதிவிறக்கலாம்.",
  },
  "gate.submit": { en: "Get the download", si: "බාගැනීම ලබාගන්න", ta: "பதிவிறக்கத்தைப் பெறுங்கள்" },
  "gate.ready": { en: "Thank you! Your download is ready.", si: "ස්තූතියි! ඔබේ බාගැනීම සූදානම්.", ta: "நன்றி! உங்கள் பதிவிறக்கம் தயார்." },
  "gate.privacy": {
    en: "We may contact you about classes. Your number is never shared.",
    si: "පන්ති ගැන අපි ඔබව සම්බන්ධ කර ගැනීමට ඉඩ ඇත. ඔබේ අංකය කිසිවිටෙක බෙදා නොගනිමු.",
    ta: "வகுப்புகள் பற்றி உங்களைத் தொடர்புகொள்ளலாம். உங்கள் எண் ஒருபோதும் பகிரப்படாது.",
  },
  "post.kind.NEWS": { en: "News", si: "පුවත්", ta: "செய்தி" },
  "post.kind.ARTICLE": { en: "Article", si: "ලිපිය", ta: "கட்டுரை" },
  "post.kind.ANNOUNCEMENT": { en: "Announcement", si: "නිවේදනය", ta: "அறிவிப்பு" },
  "video.play": { en: "Play video: {title}", si: "වීඩියෝව ධාවනය කරන්න: {title}", ta: "காணொளியை இயக்கு: {title}" },
  "nav.home": { en: "Home", si: "මුල් පිටුව", ta: "முகப்பு" },
  "nav.sections": { en: "Sections", si: "කොටස්", ta: "பகுதிகள்" },
  "nav.main": { en: "Main", si: "ප්‍රධාන", ta: "முதன்மை" },

  // the site's own 404 page
  "notFound.eyebrow": { en: "Page not found", si: "පිටුව හමු නොවීය", ta: "பக்கம் கிடைக்கவில்லை" },
  "notFound.title": { en: "We couldn't find that page.", si: "ඔබ සොයන පිටුව හමු නොවීය.", ta: "நீங்கள் தேடும் பக்கம் கிடைக்கவில்லை." },
  "notFound.body": {
    en: "The link may be old or mistyped. Classes, timetable and contact details are on the home page.",
    si: "සබැඳිය පැරණි හෝ වැරදි විය හැක. පන්ති, කාලසටහන සහ සම්බන්ධතා විස්තර මුල් පිටුවේ ඇත.",
    ta: "இணைப்பு பழையதாகவோ தவறாகவோ இருக்கலாம். வகுப்புகள், நேர அட்டவணை மற்றும் தொடர்பு விவரங்கள் முகப்புப் பக்கத்தில் உள்ளன.",
  },
  "notFound.home": { en: "Go to the home page", si: "මුල් පිටුවට යන්න", ta: "முகப்புப் பக்கத்திற்குச் செல்லவும்" },

  // search results and share previews (lib/seo). {subject} {level} {town} {name} are filled in;
  // a teacher's own SEO title/description (dashboard) replaces the home templates entirely.
  "seo.title.home": { en: "{subject} {level} Classes in {town} | {name}", si: "{town} {subject} {level} පන්ති | {name}", ta: "{town} இல் {subject} {level} வகுப்புகள் | {name}" },
  "seo.title.homeNoTown": { en: "{subject} {level} Classes | {name}", si: "{subject} {level} පන්ති | {name}", ta: "{subject} {level} வகுப்புகள் | {name}" },
  "seo.description.home": {
    en: "{subject} {level} classes in {town} with {name}. Timetable, fees, results and free resources. Enquire on WhatsApp.",
    si: "{town} {subject} {level} පන්ති, {name} සමඟ. කාලසටහන, ගාස්තු, ප්‍රතිඵල සහ නොමිලේ සම්පත්. WhatsApp හරහා විමසන්න.",
    ta: "{town} இல் {name} உடன் {subject} {level} வகுப்புகள். நேர அட்டவணை, கட்டணம், பெறுபேறுகள், இலவச வளங்கள். WhatsApp இல் தொடர்பு கொள்ளுங்கள்.",
  },
  "seo.title.class": { en: "{subject} {batch} ({type}) | {name}", si: "{subject} {batch} ({type}) | {name}", ta: "{subject} {batch} ({type}) | {name}" },
  "seo.description.class": {
    en: "{subject} {batch}, {type}, {mode}. Schedule: {schedule}. Enquire or enrol with {name}.",
    si: "{subject} {batch}, {type}, {mode}. කාලසටහන: {schedule}. {name} සමඟ විමසන්න හෝ ලියාපදිංචි වන්න.",
    ta: "{subject} {batch}, {type}, {mode}. நேர அட்டவணை: {schedule}. {name} உடன் தொடர்பு கொள்ளுங்கள் அல்லது சேருங்கள்.",
  },
  "seo.title.page": { en: "{title} | {name}", si: "{title} | {name}", ta: "{title} | {name}" },
  "seo.courseDescription": { en: "{subject} {batch}: {type} class, {mode}.", si: "{subject} {batch}: {type} පන්තිය, {mode}.", ta: "{subject} {batch}: {type} வகுப்பு, {mode}." },
  "seo.firstClass": { en: "{subject} {batch}: first class", si: "{subject} {batch}: පළමු පන්තිය", ta: "{subject} {batch}: முதல் வகுப்பு" },
  "seo.home": { en: "Home", si: "මුල් පිටුව", ta: "முகப்பு" },

  // exam levels (SiteSettings.levels); unknown codes are shown as typed
  "level.GRADE_1_5": { en: "Primary", si: "ප්‍රාථමික", ta: "ஆரம்பப் பிரிவு" },
  "level.GRADE_4": { en: "Grade 4", si: "4 ශ්‍රේණිය", ta: "தரம் 4" },
  "level.GRADE_5": { en: "Grade 5 Scholarship", si: "5 ශ්‍රේණිය ශිෂ්‍යත්ව", ta: "தரம் 5 புலமைப்பரிசில்" },
  "level.GRADE_6_9": { en: "Grade 6–9", si: "6–9 ශ්‍රේණි", ta: "தரம் 6–9" },
  "level.OL": { en: "O/L", si: "සාමාන්‍ය පෙළ", ta: "சாதாரண தரம்" },
  "level.AL": { en: "A/L", si: "උසස් පෙළ", ta: "உயர் தரம்" },
  "level.LONDON_OL": { en: "London O/L", si: "ලන්ඩන් සාමාන්‍ය පෙළ", ta: "லண்டன் சாதாரண தரம்" },
  "level.LONDON_AL": { en: "London A/L", si: "ලන්ඩන් උසස් පෙළ", ta: "லண்டன் உயர் தரம்" },
  "level.UNIVERSITY": { en: "University", si: "විශ්වවිද්‍යාල", ta: "பல்கலைக்கழகம்" },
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
