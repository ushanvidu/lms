/**
 * ⚠️  FICTIONAL DEMO DATA — every teacher, student, school, result, testimonial, phone number
 * and email below is invented for development and demos. Sites created from it carry
 * `isDemo = true`, and the public site shows a "demo site" notice (phase 3).
 * Never copy these values into production content.
 *
 * Phone numbers use the +94 70 000 0xxx range and emails use example.com (reserved for examples).
 */
import type {
  ClassMode,
  ClassStatus,
  ClassType,
  Locale,
  Medium,
  PostKind,
  RankType,
  ResourceType,
  SitePlan,
  SiteStatus,
  Syllabus,
  ThemePreset,
} from "@/lib/generated/prisma/enums";
import type { Localized, ScheduleSlot } from "@/lib/validation/common";

export type DemoUser = { email: string; name: string; phone?: string; role?: "user" | "admin" };

export type DemoSite = {
  slug: string;
  plan: SitePlan;
  status: SiteStatus;
  owner: DemoUser;
  editors: DemoUser[];
  settings: {
    themePreset: ThemePreset;
    defaultLocale: Locale;
    enabledLocales: Locale[];
    whatsapp: string;
    phone: string;
    email?: string;
    socialLinks: { network: "facebook" | "youtube" | "tiktok"; url: string }[];
    town: Localized;
    district: string;
    subjects: Localized[];
    levels: string[];
  };
  profile: {
    name: Localized;
    headline: Localized;
    bio: Localized;
    qualifications: Localized[];
    methodPoints: { title: Localized; body: Localized }[];
    heroBadge: Localized;
    stats: { value: number; suffix?: string; label: Localized }[];
  };
  venues: { key: string; name: Localized; address: Localized; town: string; mapUrl?: string }[];
  classes: {
    slug: string;
    subject: Localized;
    gradeOrBatch: Localized;
    description?: Localized;
    syllabus: Syllabus;
    medium: Medium;
    type: ClassType;
    mode: ClassMode;
    venueKey?: string;
    schedule: ScheduleSlot[];
    startDate?: string; // ISO date, Asia/Colombo
    feeLkr: number;
    seatsTotal: number;
    seatsLeft: number;
    lmsClassId: string;
    status: ClassStatus;
  }[];
  results: {
    year: number;
    exam: Localized;
    studentName: string;
    school?: string;
    rankType?: RankType;
    rank?: number;
    grade?: string;
    zScore?: string;
    verified: boolean;
  }[];
  testimonials: { name: string; batch?: string; result?: string; quote: Localized }[];
  faqs: { question: Localized; answer: Localized }[];
  posts: {
    slug: string;
    kind: PostKind;
    title: Localized;
    excerpt?: Localized;
    body: Partial<Record<Locale, string[]>>; // paragraphs per locale -> Tiptap doc
    publishedAt: string;
  }[];
  resources: { slug: string; title: Localized; description?: Localized; type: ResourceType; url: string }[];
};

const PAST_PAPERS_URL = "https://www.doenets.lk/pastpapers";

// --------------------------------------------------------------------------------------------
// Demo A — A/L Combined Mathematics, Nugegoda. English + Sinhala. Matches the Claude Design
// "Tuition Master Portfolio — Theme A Scholar" boards (design/claude-design/).
// --------------------------------------------------------------------------------------------
const kavindu: DemoSite = {
  slug: "kavindu-maths",
  plan: "PRO",
  status: "ACTIVE",
  owner: { email: "kavindu.demo@example.com", name: "Kavindu Jayasinghe (demo)", phone: "+94700000101" },
  editors: [{ email: "kavindu.assistant.demo@example.com", name: "Class assistant (demo)" }],
  settings: {
    themePreset: "SCHOLAR",
    defaultLocale: "en",
    enabledLocales: ["en", "si"],
    whatsapp: "+94700000101",
    phone: "+94700000101",
    email: "kavindu.demo@example.com",
    socialLinks: [
      { network: "youtube", url: "https://www.youtube.com/@example" },
      { network: "facebook", url: "https://www.facebook.com/example" },
    ],
    town: { en: "Nugegoda", si: "නුගේගොඩ" },
    district: "Colombo",
    subjects: [{ en: "Combined Mathematics", si: "සංයුක්ත ගණිතය" }],
    levels: ["AL"],
  },
  profile: {
    name: { en: "Kavindu Jayasinghe", si: "කවිඳු ජයසිංහ" },
    headline: {
      en: "A/L Combined Mathematics, mastered step by step.",
      si: "උසස් පෙළ සංයුක්ත ගණිතය, පියවරෙන් පියවර ප්‍රගුණ කරමු.",
    },
    bio: {
      en: "Kavindu graduated from the Faculty of Engineering, University of Ruhuna, and has taught A/L Combined Mathematics for 12 years. More than 9,000 students have learned with him in Nugegoda, Gampaha and online across the island.",
      si: "කවිඳු රුහුණ විශ්වවිද්‍යාලයේ ඉංජිනේරු පීඨයේ උපාධිධාරියෙකි. වසර 12ක් තිස්සේ උසස් පෙළ සංයුක්ත ගණිතය උගන්වන ඔහුගෙන් නුගේගොඩ, ගම්පහ සහ මාර්ගගතව දිවයින පුරා සිසුන් 9,000කට වැඩි පිරිසක් ඉගෙන ගෙන ඇත.",
    },
    qualifications: [
      { en: "BSc Eng (Hons), Faculty of Engineering, University of Ruhuna", si: "BSc Eng (Hons), ඉංජිනේරු පීඨය, රුහුණ විශ්වවිද්‍යාලය" },
      { en: "12 years teaching", si: "වසර 12ක ඉගැන්වීම් අත්දැකීම" },
      { en: "Sinhala & English medium", si: "සිංහල සහ ඉංග්‍රීසි මාධ්‍ය" },
    ],
    methodPoints: [
      {
        title: { en: "Concept first", si: "සංකල්පය මුලින්" },
        body: {
          en: "Every topic starts with why a method works, so students can handle questions they have never seen.",
          si: "ක්‍රමයක් ක්‍රියා කරන්නේ ඇයිදැයි තේරුම් ගැනීමෙන් සෑම පාඩමක්ම ආරම්භ වන නිසා, මින් පෙර නොදුටු ප්‍රශ්නවලටද සිසුන්ට මුහුණ දිය හැක.",
        },
      },
      {
        title: { en: "Exam-pattern practice", si: "විභාග රටාවට පුහුණුව" },
        body: {
          en: "Weekly papers set to the A/L structure, timed and marked, so the exam hall feels familiar.",
          si: "උසස් පෙළ ව්‍යුහයට සකස් කළ සතිපතා ප්‍රශ්න පත්‍ර, කාලය මැන ලකුණු කරන නිසා විභාග ශාලාව හුරුපුරුදු වේ.",
        },
      },
      {
        title: { en: "Feedback you can see", si: "පෙනෙන ප්‍රතිපෝෂණ" },
        body: {
          en: "Marked scripts and monthly progress reports in the LMS, for students and their parents.",
          si: "LMS හරහා සිසුන්ට සහ දෙමාපියන්ට ලකුණු කළ පිළිතුරු පත්‍ර සහ මාසික ප්‍රගති වාර්තා.",
        },
      },
    ],
    heroBadge: { en: "Now enrolling · 2027 and 2026 A/L", si: "දැන් ලියාපදිංචි විය හැක · 2027 සහ 2026 උ/පෙ" },
    stats: [
      { value: 12, label: { en: "years teaching", si: "ඉගැන්වීම් වසර" } },
      { value: 9000, suffix: "+", label: { en: "students taught", si: "ඉගෙනගත් සිසුන්" } },
      { value: 1400, suffix: "+", label: { en: "A passes", si: "A සාමාර්ථ" } },
      { value: 31, label: { en: "island rankers", si: "දිවයින් ස්ථාන ලාභීන්" } },
    ],
  },
  venues: [
    {
      key: "nugegoda",
      name: { en: "Nugegoda hall", si: "නුගේගොඩ ශාලාව" },
      address: { en: "High Level Road, Nugegoda", si: "හයිලෙවල් පාර, නුගේගොඩ" },
      town: "Nugegoda",
      mapUrl: "https://maps.google.com/?q=Nugegoda",
    },
    {
      key: "gampaha",
      name: { en: "Gampaha hall", si: "ගම්පහ ශාලාව" },
      address: { en: "Colombo Road, Gampaha", si: "කොළඹ පාර, ගම්පහ" },
      town: "Gampaha",
      mapUrl: "https://maps.google.com/?q=Gampaha",
    },
  ],
  classes: [
    {
      slug: "2027-al-theory-nugegoda",
      subject: { en: "Combined Mathematics", si: "සංයුක්ත ගණිතය" },
      gradeOrBatch: { en: "2027 A/L", si: "2027 උ/පෙ" },
      syllabus: "LOCAL",
      medium: "SI",
      type: "THEORY",
      mode: "PHYSICAL",
      venueKey: "nugegoda",
      schedule: [{ day: 6, start: "08:00", end: "12:00" }],
      startDate: "2027-01-09",
      feeLkr: 3500,
      seatsTotal: 120,
      seatsLeft: 24,
      lmsClassId: "demo-kj-2027-theory-nugegoda",
      status: "OPEN",
    },
    {
      slug: "2027-al-theory-gampaha",
      subject: { en: "Combined Mathematics", si: "සංයුක්ත ගණිතය" },
      gradeOrBatch: { en: "2027 A/L", si: "2027 උ/පෙ" },
      syllabus: "LOCAL",
      medium: "SI",
      type: "THEORY",
      mode: "PHYSICAL",
      venueKey: "gampaha",
      schedule: [{ day: 0, start: "08:00", end: "12:00" }],
      startDate: "2027-01-10",
      feeLkr: 3000,
      seatsTotal: 100,
      seatsLeft: 31,
      lmsClassId: "demo-kj-2027-theory-gampaha",
      status: "OPEN",
    },
    {
      slug: "2027-al-theory-online-english",
      subject: { en: "Combined Mathematics", si: "සංයුක්ත ගණිතය" },
      gradeOrBatch: { en: "2027 A/L", si: "2027 උ/පෙ" },
      description: { en: "Live on Zoom · recordings in LMS", si: "Zoom සජීවී · LMS හි පටිගත කිරීම්" },
      syllabus: "LOCAL",
      medium: "EN",
      type: "THEORY",
      mode: "ONLINE",
      schedule: [{ day: 3, start: "18:30", end: "21:30" }],
      startDate: "2027-01-13",
      feeLkr: 3000,
      seatsTotal: 150,
      seatsLeft: 48,
      lmsClassId: "demo-kj-2027-theory-online",
      status: "OPEN",
    },
    {
      slug: "2026-al-revision-nugegoda",
      subject: { en: "Combined Mathematics", si: "සංයුක්ත ගණිතය" },
      gradeOrBatch: { en: "2026 A/L", si: "2026 උ/පෙ" },
      syllabus: "LOCAL",
      medium: "SI",
      type: "REVISION",
      mode: "PHYSICAL",
      venueKey: "nugegoda",
      schedule: [{ day: 6, start: "13:30", end: "17:30" }],
      feeLkr: 4000,
      seatsTotal: 120,
      seatsLeft: 6,
      lmsClassId: "demo-kj-2026-revision-nugegoda",
      status: "OPEN",
    },
    {
      slug: "2026-al-revision-online",
      subject: { en: "Combined Mathematics", si: "සංයුක්ත ගණිතය" },
      gradeOrBatch: { en: "2026 A/L", si: "2026 උ/පෙ" },
      description: { en: "Live on Zoom · recordings in LMS", si: "Zoom සජීවී · LMS හි පටිගත කිරීම්" },
      syllabus: "LOCAL",
      medium: "SI",
      type: "REVISION",
      mode: "ONLINE",
      schedule: [{ day: 2, start: "18:30", end: "21:30" }],
      feeLkr: 3500,
      seatsTotal: 150,
      seatsLeft: 52,
      lmsClassId: "demo-kj-2026-revision-online",
      status: "OPEN",
    },
    {
      slug: "2026-al-paper-gampaha",
      subject: { en: "Combined Mathematics", si: "සංයුක්ත ගණිතය" },
      gradeOrBatch: { en: "2026 A/L", si: "2026 උ/පෙ" },
      syllabus: "LOCAL",
      medium: "SI",
      type: "PAPER",
      mode: "PHYSICAL",
      venueKey: "gampaha",
      schedule: [{ day: 0, start: "13:30", end: "17:00" }],
      feeLkr: 2500,
      seatsTotal: 80,
      seatsLeft: 18,
      lmsClassId: "demo-kj-2026-paper-gampaha",
      status: "OPEN",
    },
  ],
  results: [
    { year: 2025, exam: { en: "G.C.E. A/L", si: "අ.පො.ස. උ/පෙ" }, studentName: "Sanduni Perera", school: "Lakeview College, Colombo", rankType: "ISLAND", rank: 1, grade: "A", zScore: "3.2147", verified: true },
    { year: 2025, exam: { en: "G.C.E. A/L", si: "අ.පො.ස. උ/පෙ" }, studentName: "Kaveesha Wijeratne", school: "St. Aidan's College, Nugegoda", rankType: "ISLAND", rank: 4, grade: "A", zScore: "3.0912", verified: true },
    { year: 2025, exam: { en: "G.C.E. A/L", si: "අ.පො.ස. උ/පෙ" }, studentName: "Tharindu Bandara", school: "Green Hill Vidyalaya, Gampaha", rankType: "DISTRICT", rank: 1, grade: "A", zScore: "2.9876", verified: true },
    { year: 2024, exam: { en: "G.C.E. A/L", si: "අ.පො.ස. උ/පෙ" }, studentName: "Ishara Fernando", school: "Palm Grove Girls' School, Colombo", rankType: "ISLAND", rank: 12, grade: "A", zScore: "2.8431", verified: true },
    { year: 2023, exam: { en: "G.C.E. A/L", si: "අ.පො.ස. උ/පෙ" }, studentName: "Ravindu Silva", school: "Riverside Central College, Kelaniya", rankType: "DISTRICT", rank: 3, grade: "A", zScore: "2.7710", verified: false },
  ],
  testimonials: [
    {
      name: "Nethmi R.",
      batch: "2025 A/L",
      result: "3A · Z 2.84",
      quote: { en: "I was scared of mechanics until his concept classes. The weekly papers made the real exam feel like just another Saturday." },
    },
    {
      name: "Parent of a 2024 student",
      batch: "2024 A/L",
      quote: {
        en: "The monthly reports in the LMS told us exactly where our son was struggling, long before the exam.",
        si: "LMS හි මාසික වාර්තා නිසා විභාගයට බොහෝ කලින්ම අපේ පුතාට අපහසු තැන් අපිට දැනගන්න පුළුවන් වුණා.",
      },
    },
    {
      name: "Dilshan K.",
      batch: "2025 A/L",
      result: "A · Combined Maths",
      quote: { en: "The English-medium online class fitted around school, and every recording was there when I needed to revise." },
    },
  ],
  faqs: [
    {
      question: { en: "How do I enrol in a class?", si: "පන්තියකට ලියාපදිංචි වන්නේ කෙසේද?" },
      answer: {
        en: "Tap “Enrol” on the class you want. You will be taken to the LMS to register and pay. Message us on WhatsApp if you need help.",
        si: "ඔබට අවශ්‍ය පන්තියේ “ලියාපදිංචි වන්න” ඔබන්න. ලියාපදිංචි වීමට සහ ගෙවීමට LMS වෙත යොමු වේ. උදව් අවශ්‍ය නම් WhatsApp හරහා පණිවිඩයක් එවන්න.",
      },
    },
    {
      question: { en: "Are online classes recorded?", si: "මාර්ගගත පන්ති පටිගත කර තිබේද?" },
      answer: {
        en: "Yes. Every online class is recorded and available in the LMS for 14 days.",
        si: "ඔව්. සෑම මාර්ගගත පන්තියක්ම පටිගත කර LMS හි දින 14ක් නැරඹිය හැක.",
      },
    },
    {
      question: { en: "Can I join in the middle of the year?", si: "වසර මැද සිට පන්තියට එක්විය හැකිද?" },
      answer: {
        en: "Yes. Recordings of the earlier lessons are in the LMS so you can catch up.",
        si: "ඔව්. පෙර පාඩම්වල පටිගත කිරීම් LMS හි ඇති නිසා ඔබට ඉක්මනින් ඉදිරියට යා හැක.",
      },
    },
  ],
  posts: [
    {
      slug: "2027-al-theory-batch-starts",
      kind: "ANNOUNCEMENT",
      title: { en: "2027 A/L theory batch starts on 9 January", si: "2027 උ/පෙ න්‍යාය කණ්ඩායම ජනවාරි 9 ආරම්භ වේ" },
      excerpt: { en: "Classes in Nugegoda, Gampaha and online. Seats are limited in every hall." },
      body: {
        en: [
          "The 2027 A/L Combined Mathematics theory batch starts on Saturday 9 January in Nugegoda, Sunday 10 January in Gampaha and Wednesday 13 January online.",
          "Seats are limited in both halls. Enrol through the LMS to keep your place.",
        ],
        si: [
          "2027 උසස් පෙළ සංයුක්ත ගණිතය න්‍යාය කණ්ඩායම ජනවාරි 9 සෙනසුරාදා නුගේගොඩ, ජනවාරි 10 ඉරිදා ගම්පහ සහ ජනවාරි 13 බදාදා මාර්ගගතව ආරම්භ වේ.",
          "ශාලා දෙකෙහිම ආසන සීමිතයි. ඔබේ ආසනය වෙන් කර ගැනීමට LMS හරහා ලියාපදිංචි වන්න.",
        ],
      },
      publishedAt: "2026-11-25T09:00:00+05:30",
    },
    {
      slug: "using-past-papers-in-the-last-100-days",
      kind: "ARTICLE",
      title: { en: "How to use past papers in the last 100 days" },
      excerpt: { en: "Timed papers, honest marking, and a mistakes notebook." },
      body: {
        en: [
          "In the last 100 days, do one full paper a week under exam timing, then mark it honestly against the official scheme.",
          "Keep a mistakes notebook. Every wrong answer goes in with the reason, and you re-do those questions a week later.",
        ],
      },
      publishedAt: "2026-10-30T09:00:00+05:30",
    },
  ],
  resources: [
    {
      slug: "al-combined-maths-past-papers",
      title: { en: "A/L Combined Maths past papers", si: "උ/පෙ සංයුක්ත ගණිතය පසුගිය ප්‍රශ්න පත්‍ර" },
      description: { en: "Official past papers from the Department of Examinations." },
      type: "LINK",
      url: PAST_PAPERS_URL,
    },
  ],
};

// --------------------------------------------------------------------------------------------
// Demo B — Grade 5 scholarship, Kandy. Sinhala only (served at "/" in Sinhala).
// --------------------------------------------------------------------------------------------
const scholarshipExam: Localized = { si: "5 ශ්‍රේණිය ශිෂ්‍යත්ව විභාගය" };

const dilani: DemoSite = {
  slug: "dilani-scholarship",
  plan: "BASIC",
  status: "ACTIVE",
  owner: { email: "dilani.demo@example.com", name: "Dilani Senanayake (demo)", phone: "+94700000202" },
  editors: [],
  settings: {
    themePreset: "BRIGHT_MINDS",
    defaultLocale: "si",
    enabledLocales: ["si"],
    whatsapp: "+94700000202",
    phone: "+94700000202",
    socialLinks: [{ network: "facebook", url: "https://www.facebook.com/example" }],
    town: { si: "මහනුවර" },
    district: "Kandy",
    subjects: [{ si: "5 ශ්‍රේණිය ශිෂ්‍යත්වය" }],
    levels: ["GRADE_5", "GRADE_4"],
  },
  profile: {
    name: { si: "දිලානි සේනානායක" },
    headline: { si: "5 ශ්‍රේණිය ශිෂ්‍යත්වයට විශ්වාසයෙන් සූදානම් වෙමු." },
    bio: {
      si: "දිලානි ගුරුතුමිය වසර 15ක් තිස්සේ මහනුවර දිස්ත්‍රික්කයේ 5 ශ්‍රේණියේ ශිෂ්‍යත්ව පන්ති පවත්වයි. සෑම දරුවෙකුටම තේරෙන සරල ක්‍රම, සතිපතා ආකෘති ප්‍රශ්න පත්‍ර සහ දෙමාපියන්ට මාසික ප්‍රගති වාර්තා ඇගේ පන්තිවල විශේෂත්වයයි.",
    },
    qualifications: [
      { si: "අධ්‍යාපනවේදී උපාධිය (B.Ed)" },
      { si: "පුහුණු ප්‍රාථමික ගුරුවරිය" },
      { si: "වසර 15ක ඉගැන්වීම් අත්දැකීම" },
    ],
    methodPoints: [
      {
        title: { si: "සරල ක්‍රම" },
        body: { si: "සෑම ප්‍රශ්න වර්ගයක්ම පියවරෙන් පියවර, දරුවාට තේරෙන භාෂාවෙන්." },
      },
      {
        title: { si: "සතිපතා ආකෘති ප්‍රශ්න පත්‍ර" },
        body: { si: "විභාග කාලයටම ලියා, ලකුණු කර, වැරදි නැවත සාකච්ඡා කරමු." },
      },
      {
        title: { si: "දෙමාපියන් සමඟ එකට" },
        body: { si: "මාසික ප්‍රගති වාර්තා සහ WhatsApp හරහා නිතර සම්බන්ධතාව." },
      },
    ],
    heroBadge: { si: "දැන් ලියාපදිංචි විය හැක · 2027 ශිෂ්‍යත්ව කණ්ඩායම" },
    stats: [
      { value: 15, label: { si: "ඉගැන්වීම් වසර" } },
      { value: 3000, suffix: "+", label: { si: "ඉගෙනගත් දරුවන්" } },
      { value: 420, suffix: "+", label: { si: "කඩඉම් ලකුණු පසු කළ දරුවන්" } },
      { value: 18, label: { si: "දිස්ත්‍රික් ඉහළම 10 ට" } },
    ],
  },
  venues: [
    {
      key: "kandy",
      name: { si: "මහනුවර පන්ති ශාලාව" },
      address: { si: "පේරාදෙණිය පාර, මහනුවර" },
      town: "Kandy",
      mapUrl: "https://maps.google.com/?q=Kandy",
    },
    {
      key: "peradeniya",
      name: { si: "පේරාදෙණිය පන්ති ශාලාව" },
      address: { si: "ගම්පොළ පාර, පේරාදෙණිය" },
      town: "Peradeniya",
      mapUrl: "https://maps.google.com/?q=Peradeniya",
    },
  ],
  classes: [
    {
      slug: "2027-grade-5-theory-kandy",
      subject: { si: "5 ශ්‍රේණිය ශිෂ්‍යත්වය" },
      gradeOrBatch: { si: "2027 කණ්ඩායම" },
      syllabus: "LOCAL",
      medium: "SI",
      type: "THEORY",
      mode: "PHYSICAL",
      venueKey: "kandy",
      schedule: [{ day: 6, start: "08:00", end: "11:00" }],
      startDate: "2027-01-09",
      feeLkr: 2000,
      seatsTotal: 60,
      seatsLeft: 12,
      lmsClassId: "demo-ds-2027-g5-theory-kandy",
      status: "OPEN",
    },
    {
      slug: "2027-grade-5-paper-kandy",
      subject: { si: "5 ශ්‍රේණිය ශිෂ්‍යත්වය — ආකෘති ප්‍රශ්න පත්‍ර" },
      gradeOrBatch: { si: "2027 කණ්ඩායම" },
      syllabus: "LOCAL",
      medium: "SI",
      type: "PAPER",
      mode: "PHYSICAL",
      venueKey: "kandy",
      schedule: [{ day: 0, start: "08:30", end: "11:30" }],
      feeLkr: 1500,
      seatsTotal: 60,
      seatsLeft: 25,
      lmsClassId: "demo-ds-2027-g5-paper-kandy",
      status: "OPEN",
    },
    {
      slug: "2028-grade-4-foundation-peradeniya",
      subject: { si: "4 ශ්‍රේණිය පදනම් පාඨමාලාව" },
      gradeOrBatch: { si: "2028 කණ්ඩායම" },
      syllabus: "LOCAL",
      medium: "SI",
      type: "THEORY",
      mode: "PHYSICAL",
      venueKey: "peradeniya",
      schedule: [{ day: 6, start: "14:00", end: "16:00" }],
      startDate: "2027-01-16",
      feeLkr: 1800,
      seatsTotal: 50,
      seatsLeft: 30,
      lmsClassId: "demo-ds-2028-g4-foundation",
      status: "OPEN",
    },
    {
      slug: "2027-grade-5-online-revision",
      subject: { si: "5 ශ්‍රේණිය ශිෂ්‍යත්වය — පුනරීක්ෂණ" },
      gradeOrBatch: { si: "2027 කණ්ඩායම" },
      description: { si: "Zoom සජීවී · LMS හි පටිගත කිරීම්" },
      syllabus: "LOCAL",
      medium: "SI",
      type: "REVISION",
      mode: "ONLINE",
      schedule: [{ day: 3, start: "16:00", end: "18:00" }],
      feeLkr: 1500,
      seatsTotal: 100,
      seatsLeft: 60,
      lmsClassId: "demo-ds-2027-g5-online-revision",
      status: "OPEN",
    },
  ],
  results: [
    { year: 2025, exam: scholarshipExam, studentName: "සෙනුලි දිසානායක", school: "කඳුකර විද්‍යාලය, මහනුවර", rankType: "DISTRICT", rank: 1, grade: "192", verified: true },
    { year: 2025, exam: scholarshipExam, studentName: "යසිරු හේරත්", rankType: "DISTRICT", rank: 3, grade: "188", verified: true },
    { year: 2024, exam: scholarshipExam, studentName: "ඔෂාදි රත්නායක", rankType: "DISTRICT", rank: 7, grade: "185", verified: false },
  ],
  testimonials: [
    {
      name: "නිමාෂි ගුණසේකර (දෙමාපිය)",
      batch: "2025",
      result: "ලකුණු 184",
      quote: { si: "මගේ දියණියට ගණිතයට තිබුණ බය නැති වුණා. සතිපතා ප්‍රශ්න පත්‍ර නිසා විභාගයට ලොකු විශ්වාසයක් ලැබුණා." },
    },
    {
      name: "චමින්ද බණ්ඩාර (දෙමාපිය)",
      batch: "2024",
      quote: { si: "මාසික වාර්තා නිසා පුතාගේ දියුණුව අපිට පැහැදිලිව දැනගන්න පුළුවන් වුණා. ගුරුතුමිය හැමවිටම WhatsApp හරහා සම්බන්ධ වුණා." },
    },
  ],
  faqs: [
    {
      question: { si: "පන්තියට ලියාපදිංචි වන්නේ කෙසේද?" },
      answer: { si: "පන්තිය අසල ඇති “ලියාපදිංචි වන්න” බොත්තම ඔබා LMS හරහා ලියාපදිංචි විය හැක. උදව් අවශ්‍ය නම් WhatsApp හරහා අපට පණිවිඩයක් එවන්න." },
    },
    {
      question: { si: "පළමු පන්තියට නොමිලේ සහභාගී විය හැකිද?" },
      answer: { si: "ඔව්. නව දරුවන්ට පළමු පන්තිය නොමිලේ." },
    },
    {
      question: { si: "මාර්ගගත පන්ති පටිගත කර තිබේද?" },
      answer: { si: "ඔව්. සෑම මාර්ගගත පන්තියක්ම LMS හි පටිගත කර ඇති අතර දින 14ක් නැරඹිය හැක." },
    },
  ],
  posts: [
    {
      slug: "2027-batch-registration-open",
      kind: "ANNOUNCEMENT",
      title: { si: "2027 ශිෂ්‍යත්ව කණ්ඩායම සඳහා ලියාපදිංචිය ආරම්භයි" },
      body: {
        si: [
          "2027 වසරේ 5 ශ්‍රේණියේ ශිෂ්‍යත්ව විභාගයට පෙනී සිටින දරුවන් සඳහා නව කණ්ඩායම ජනවාරි 9 වන දින මහනුවරදී ආරම්භ වේ.",
          "මහනුවර සහ පේරාදෙණිය ශාලාවල මෙන්ම මාර්ගගතවද පන්ති පැවැත්වේ. ආසන සීමිත බැවින් කලින්ම ලියාපදිංචි වන්න.",
        ],
      },
      publishedAt: "2026-11-20T09:00:00+05:30",
    },
  ],
  resources: [
    {
      slug: "grade-5-scholarship-past-papers",
      title: { si: "5 ශ්‍රේණිය ශිෂ්‍යත්ව පසුගිය ප්‍රශ්න පත්‍ර" },
      description: { si: "විභාග දෙපාර්තමේන්තුවේ නිල පසුගිය ප්‍රශ්න පත්‍ර." },
      type: "LINK",
      url: PAST_PAPERS_URL,
    },
  ],
};

export const DEMO_SITES: readonly DemoSite[] = [kavindu, dilani];

export const DEMO_SUPER_ADMIN: DemoUser = { email: "admin.demo@example.com", name: "Aries Admin (demo)", role: "admin" };
