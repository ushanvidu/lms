import type { ReactNode } from "react";
import type { SiteContext } from "@/lib/content/site-context";

/** Narrow page body for posts, classes and resources, with a breadcrumb back to the section. */
export function DetailLayout({ ctx, back, children }: { ctx: SiteContext; back: { label: string; anchor: string }; children: ReactNode }) {
  const home = ctx.href("/");
  return (
    <div className="bg-bg py-10 sm:py-16">
      <div className="mx-auto w-full max-w-[760px] px-5 sm:px-12">
        <nav aria-label={ctx.t("nav.main")} className="mb-8 text-small text-muted">
          <ol className="m-0 flex list-none flex-wrap gap-2 p-0">
            <li>
              <a href={home} className="underline-offset-4 hover:underline">
                {ctx.t("nav.home")}
              </a>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <a href={`${home}#${back.anchor}`} className="underline-offset-4 hover:underline">
                {back.label}
              </a>
            </li>
          </ol>
        </nav>
        {children}
      </div>
    </div>
  );
}
