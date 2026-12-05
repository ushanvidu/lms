import type { Metadata } from "next";
import { geistSans } from "@/app/fonts";
import "@/app/globals.css";

// Branded 404 for any URL no route matches, including unknown hosts (phase 4 adds per-site 404s).
export const metadata: Metadata = {
  title: "Page not found | TutorSites",
  robots: { index: false, follow: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm font-medium uppercase tracking-wide text-neutral-500">404</p>
        <h1 className="text-3xl font-semibold">We couldn&apos;t find that page</h1>
        <p className="text-neutral-600 dark:text-neutral-300">Check the address, or ask the teacher for their website link.</p>
      </body>
    </html>
  );
}
