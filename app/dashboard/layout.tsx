import type { Metadata } from "next";
import { geistSans } from "@/app/fonts";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | TutorSites" },
  robots: { index: false, follow: false }, // never index the dashboard
};

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
