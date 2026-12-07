import type { Metadata } from "next";
import { geistSans } from "@/app/fonts";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: { default: "TutorSites by Tecla Laboratories", template: "%s | TutorSites" },
  description: "A premium one-page website for every tuition teacher in Sri Lanka.",
};

export default function PlatformLayout({ children }: LayoutProps<"/platform">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
