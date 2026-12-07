"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3Icon,
  HistoryIcon,
  BookOpenIcon,
  FileTextIcon,
  GlobeIcon,
  HelpCircleIcon,
  HomeIcon,
  ImagesIcon,
  InboxIcon,
  LanguagesIcon,
  LayoutListIcon,
  MessageSquareQuoteIcon,
  NewspaperIcon,
  PaletteIcon,
  PhoneIcon,
  SearchIcon,
  TrophyIcon,
  TypeIcon,
  UserRoundIcon,
  VideoIcon,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon; ownerOnly?: boolean };

const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Site",
    items: [
      { href: "", label: "Overview", icon: HomeIcon },
      { href: "/leads", label: "Enquiries", icon: InboxIcon },
      { href: "/analytics", label: "Analytics", icon: BarChart3Icon },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/profile", label: "Profile", icon: UserRoundIcon },
      { href: "/classes", label: "Classes", icon: BookOpenIcon },
      { href: "/results", label: "Results", icon: TrophyIcon },
      { href: "/testimonials", label: "Testimonials", icon: MessageSquareQuoteIcon },
      { href: "/resources", label: "Resources", icon: FileTextIcon },
      { href: "/posts", label: "Posts", icon: NewspaperIcon },
      { href: "/videos", label: "Videos", icon: VideoIcon },
      { href: "/gallery", label: "Gallery", icon: ImagesIcon },
      { href: "/faq", label: "FAQ", icon: HelpCircleIcon },
    ],
  },
  {
    label: "Settings",
    items: [
      { href: "/sections", label: "Sections", icon: LayoutListIcon },
      { href: "/theme", label: "Theme", icon: PaletteIcon },
      { href: "/details", label: "Details & languages", icon: LanguagesIcon },
      { href: "/contact", label: "Contact", icon: PhoneIcon },
      { href: "/seo", label: "Search (SEO)", icon: SearchIcon },
      { href: "/texts", label: "Site texts", icon: TypeIcon },
      { href: "/domain", label: "Custom domain", icon: GlobeIcon, ownerOnly: true },
      { href: "/activity", label: "Activity", icon: HistoryIcon, ownerOnly: true },
    ],
  },
];

/** Sidebar on large screens, a scrolling strip on phones. */
export function SiteNav({ siteId, isOwner, newLeads }: { siteId: string; isOwner: boolean; newLeads: number }) {
  const pathname = usePathname();
  const base = `/sites/${siteId}`;
  const isActive = (href: string) => (href === "" ? pathname === base : pathname === base + href || pathname.startsWith(`${base}${href}/`));

  return (
    <nav aria-label="Site editor" className="border-b lg:border-r lg:border-b-0">
      <div className="flex gap-1 overflow-x-auto px-3 py-2 lg:sticky lg:top-14 lg:flex-col lg:gap-5 lg:overflow-visible lg:py-6">
        {GROUPS.map((group) => (
          <div key={group.label} className="flex gap-1 lg:flex-col">
            <p className="hidden px-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase lg:block">{group.label}</p>
            {group.items
              .filter((item) => isOwner || !item.ownerOnly)
              .map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={base + item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex shrink-0 items-center gap-2 rounded-md px-2 py-1.5 text-sm whitespace-nowrap outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      active ? "bg-secondary font-medium text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <item.icon className="size-4" aria-hidden />
                    {item.label}
                    {item.href === "/leads" && newLeads > 0 ? (
                      <span className="ml-auto rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground tabular-nums">
                        {newLeads}
                        <span className="sr-only"> new</span>
                      </span>
                    ) : null}
                  </Link>
                );
              })}
          </div>
        ))}
      </div>
    </nav>
  );
}
