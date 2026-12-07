import type { Localized } from "@/lib/validation/common";

/**
 * Common Sri Lankan tuition subjects with their names in all three languages, offered as one-tap
 * choices in the onboarding wizard (teachers can still type their own). Sinhala and Tamil names
 * need the same native-speaker review as the other built-in strings (D20).
 */
export const SUBJECT_PRESETS: readonly { id: string; name: Required<Localized> }[] = [
  { id: "maths", name: { en: "Mathematics", si: "ගණිතය", ta: "கணிதம்" } },
  { id: "combined-maths", name: { en: "Combined Maths", si: "සංයුක්ත ගණිතය", ta: "இணைந்த கணிதம்" } },
  { id: "physics", name: { en: "Physics", si: "භෞතික විද්‍යාව", ta: "பௌதிகவியல்" } },
  { id: "chemistry", name: { en: "Chemistry", si: "රසායන විද්‍යාව", ta: "இரசாயனவியல்" } },
  { id: "biology", name: { en: "Biology", si: "ජීව විද්‍යාව", ta: "உயிரியல்" } },
  { id: "science", name: { en: "Science", si: "විද්‍යාව", ta: "விஞ்ஞானம்" } },
  { id: "ict", name: { en: "ICT", si: "තොරතුරු හා සන්නිවේදන තාක්ෂණය", ta: "தகவல் தொடர்பாடல் தொழினுட்பம்" } },
  { id: "english", name: { en: "English", si: "ඉංග්‍රීසි", ta: "ஆங்கிலம்" } },
  { id: "sinhala", name: { en: "Sinhala", si: "සිංහල", ta: "சிங்களம்" } },
  { id: "tamil", name: { en: "Tamil", si: "දෙමළ", ta: "தமிழ்" } },
  { id: "accounting", name: { en: "Accounting", si: "ගිණුම්කරණය", ta: "கணக்கீடு" } },
  { id: "economics", name: { en: "Economics", si: "ආර්ථික විද්‍යාව", ta: "பொருளியல்" } },
  { id: "business-studies", name: { en: "Business Studies", si: "ව්‍යාපාර අධ්‍යයනය", ta: "வணிகக் கல்வி" } },
  { id: "history", name: { en: "History", si: "ඉතිහාසය", ta: "வரலாறு" } },
  { id: "geography", name: { en: "Geography", si: "භූගෝල විද්‍යාව", ta: "புவியியல்" } },
  { id: "engineering-technology", name: { en: "Engineering Technology", si: "ඉංජිනේරු තාක්ෂණවේදය", ta: "பொறியியல் தொழினுட்பவியல்" } },
  { id: "science-for-technology", name: { en: "Science for Technology", si: "තාක්ෂණවේදය සඳහා විද්‍යාව", ta: "தொழினுட்பவியலுக்கான விஞ்ஞானம்" } },
];
