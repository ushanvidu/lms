import type { Metadata } from "next";
import { WelcomeSignIn } from "@/components/dashboard/welcome-sign-in";

export const metadata: Metadata = { title: "Welcome", referrer: "no-referrer" };

/** Landing page of the one-click LMS sign-in link (lib/auth/lms-login-plugin.ts). */
export default function WelcomePage() {
  return (
    <main id="main" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-12">
      <p className="mb-6 text-center text-sm font-semibold">TutorSites</p>
      <WelcomeSignIn />
    </main>
  );
}
