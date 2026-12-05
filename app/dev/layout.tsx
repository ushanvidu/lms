import type { Metadata } from "next";
import { ALL_FONT_CLASSES } from "@/lib/theme/fonts";
import "@/app/site.css";

export const metadata: Metadata = {
  title: "Theme gallery (internal)",
  robots: { index: false, follow: false },
};

/** Root layout for internal tools. Loads the teacher-site stylesheet and every font. */
export default function DevLayout({ children }: LayoutProps<"/dev">) {
  return (
    <html lang="en" className={ALL_FONT_CLASSES}>
      <body className="m-0">{children}</body>
    </html>
  );
}
