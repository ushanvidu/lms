import { Suspense } from "react";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { env, platformProtocol } from "@/lib/env";
import { OnboardingWizard } from "@/components/dashboard/onboarding-wizard";
import { PageSkeleton } from "@/components/dashboard/page-header";
import { TopBar, TopBarFallback } from "@/components/dashboard/top-bar";

export const metadata: Metadata = { title: "Create your site" };

export default function NewSitePage() {
  return (
    <>
      <Suspense fallback={<TopBarFallback />}>
        <TopBar />
      </Suspense>
      <main id="main" className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-semibold tracking-tight">Create your site</h1>
        <Suspense fallback={<PageSkeleton />}>
          <Wizard />
        </Suspense>
      </main>
    </>
  );
}

async function Wizard() {
  await requireUser();
  const { PLATFORM_DOMAIN } = env();
  return <OnboardingWizard platformDomain={PLATFORM_DOMAIN} protocol={platformProtocol(PLATFORM_DOMAIN)} />;
}
