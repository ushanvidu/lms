import type { Metadata } from "next";
import { env, platformOrigins } from "@/lib/env";

export const metadata: Metadata = { title: "Privacy policy", description: "How TutorSites by Tecla Laboratories handles teachers' and visitors' data." };

const UPDATED = "7 December 2026";

/**
 * Platform privacy policy (English only, D10). Teacher sites have their own notice for parents
 * and students (lib/legal/site-privacy.ts). Describes what the code does; needs a legal review
 * before launch (launch checklist in DEPLOY.md).
 */
export default function PrivacyPolicy() {
  const e = env();
  const marketing = platformOrigins(e.PLATFORM_DOMAIN).marketing;
  const contact = e.SUPPORT_EMAIL;
  const sections: { heading: string; body: string[] }[] = [
    {
      heading: "Who we are",
      body: [
        "TutorSites is run by Tecla Laboratories. We host websites for tuition teachers and the dashboard they use to edit them.",
        "For a teacher's account and dashboard, we decide how data is used. For the enquiries and student details a teacher collects on their own site, the teacher decides, and we store and process them on the teacher's behalf.",
      ],
    },
    {
      heading: "What we collect from teachers",
      body: [
        "Account details: your name, email address and either a password (stored only as a secure hash) or your Google sign-in. If your account was created through our LMS, we also receive your phone number, plan and LMS account number.",
        "What you add to your site: text, photos, class details, results, testimonials, documents and posts.",
        "Security records: when you sign in we keep the session with your IP address and browser name, so sessions can be checked and ended. Every change made in the dashboard is logged with who made it and when (including changes our support staff make when helping you).",
      ],
    },
    {
      heading: "What teacher sites collect from visitors",
      body: [
        "The enquiry and download forms collect a name, phone number and, if given, a class and a message. These go to the teacher's dashboard. Each site explains this in its own privacy notice.",
        "We count page views per page and day without cookies, IP addresses or any visitor identifier. A hashed IP address is kept for up to a day to rate-limit forms, and forms may use Cloudflare Turnstile to block automated spam.",
        "Teacher sites set no cookies. The dashboard uses a sign-in cookie, and a preview cookie while you preview your draft site.",
      ],
    },
    {
      heading: "Why we use it",
      body: ["To run and secure your site and dashboard, to sign you in, to help you when you contact us, and to keep your plan in step with our LMS, where billing happens. We do not sell data or use it for advertising."],
    },
    {
      heading: "Service providers",
      body: [
        "We use providers to host and run the service: Vercel (hosting), Supabase (database), Cloudflare (file storage and spam protection) and, only if you choose Google sign-in, Google. They process data on our instructions.",
      ],
    },
    {
      heading: "Students' results and photos",
      body: [
        "Teachers may show a student's result, photo or comment only with written consent from the student, and from a parent or guardian when the student is under 18. The dashboard provides a printable consent form and never shows a student photo unless the teacher confirms consent.",
      ],
    },
    {
      heading: "How long we keep data",
      body: [
        "Your account and site content are kept while your account is active. Enquiries are kept until you delete them. Page view counts are kept for about 13 months. Rate-limit records are cleared daily. If your account is closed, we delete your site content and enquiries, keeping only what we must keep by law.",
      ],
    },
    {
      heading: "Your choices",
      body: [
        "You can see and change your details and site content in the dashboard at any time, and ask us for a copy of your data or to close your account. Parents and students can ask the teacher, or us, to correct or remove their details.",
      ],
    },
  ];
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-2">
        <a href={marketing} className="text-sm font-medium uppercase tracking-wide text-neutral-500">
          TutorSites · Tecla Laboratories
        </a>
        <h1 className="text-3xl font-semibold tracking-tight">Privacy policy</h1>
        <p className="text-sm text-neutral-500">Last updated {UPDATED}</p>
      </header>
      {sections.map((s) => (
        <section key={s.heading} className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">{s.heading}</h2>
          {s.body.map((p) => (
            <p key={p.slice(0, 40)} className="leading-relaxed text-neutral-700 dark:text-neutral-300">
              {p}
            </p>
          ))}
        </section>
      ))}
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Contact</h2>
        <p className="leading-relaxed text-neutral-700 dark:text-neutral-300">
          {contact ? (
            <>
              Write to us at{" "}
              <a href={`mailto:${contact}`} className="underline underline-offset-4">
                {contact}
              </a>
              .
            </>
          ) : (
            "Contact Tecla Laboratories through your dashboard or the LMS."
          )}
        </p>
      </section>
    </main>
  );
}
