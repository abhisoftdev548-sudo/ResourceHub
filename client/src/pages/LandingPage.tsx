import { Hero } from "@/components/landing/hero";
import { AboutSection } from "@/components/landing/about-section";
import { CategoryPreview } from "@/components/landing/category-preview";
import { ResourcePreview } from "@/components/landing/resource-preview";
import { FutureScope } from "@/components/landing/future-scope";

export function LandingPage() {
  return (
    <>
      <Hero />
      <AboutSection />
      <CategoryPreview />
      <ResourcePreview />
      <FutureScope />
    </>
  );
}
