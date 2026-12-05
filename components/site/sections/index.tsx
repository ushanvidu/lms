import type { ComponentType } from "react";
import type { SectionKey } from "@/lib/generated/prisma/enums";
import type { SiteContext } from "@/lib/content/site-context";
import { HeroSection } from "@/components/site/sections/hero";
import { CountersSection } from "@/components/site/sections/counters";
import { AboutSection } from "@/components/site/sections/about";
import { ClassesSection } from "@/components/site/sections/classes";
import { ResultsSection } from "@/components/site/sections/results";
import { TestimonialsSection } from "@/components/site/sections/testimonials";
import { ResourcesSection } from "@/components/site/sections/resources";
import { PostsSection } from "@/components/site/sections/posts";
import { VideosSection } from "@/components/site/sections/videos";
import { GallerySection } from "@/components/site/sections/gallery";
import { LocationsSection } from "@/components/site/sections/locations";
import { FaqSection } from "@/components/site/sections/faq";
import { ContactSection } from "@/components/site/sections/contact";

export const SECTIONS: Record<SectionKey, ComponentType<{ ctx: SiteContext }>> = {
  HERO: HeroSection,
  RESULTS_COUNTERS: CountersSection,
  ABOUT: AboutSection,
  CLASSES: ClassesSection,
  RESULTS: ResultsSection,
  TESTIMONIALS: TestimonialsSection,
  RESOURCES: ResourcesSection,
  POSTS: PostsSection,
  VIDEOS: VideosSection,
  GALLERY: GallerySection,
  LOCATIONS: LocationsSection,
  FAQ: FaqSection,
  CONTACT: ContactSection,
};
