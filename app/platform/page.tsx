import { env, platformOrigins } from "@/lib/env";

// Placeholder marketing page (English only). The real page is out of scope until later phases.
export default function PlatformHome() {
  const app = platformOrigins(env().PLATFORM_DOMAIN).app;
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-24">
      <p className="text-sm font-medium uppercase tracking-wide text-neutral-500">Tecla Laboratories</p>
      <h1 className="text-4xl font-semibold tracking-tight">Your own website for your tuition classes</h1>
      <p className="text-lg text-neutral-600 dark:text-neutral-300">
        TutorSites gives every tuition teacher a fast, good-looking one-page site that parents can find on Google
        and open on any phone.
      </p>
      <div className="flex gap-3">
        <a href={`${app}/sign-up`} className="rounded-md bg-neutral-900 px-4 py-2 text-white dark:bg-white dark:text-neutral-900">
          Create your site
        </a>
        <a href={`${app}/sign-in`} className="rounded-md border border-neutral-300 px-4 py-2 dark:border-neutral-700">
          Sign in
        </a>
      </div>
      <p className="text-sm text-neutral-500">
        <a href="/privacy" className="underline underline-offset-4">
          Privacy policy
        </a>
      </p>
    </main>
  );
}
