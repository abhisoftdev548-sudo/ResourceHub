import { Hero } from "@/components/landing/hero";
import { AboutSection } from "@/components/landing/about-section";
import { SignupCta } from "@/components/landing/signup-cta";
import { FutureScope } from "@/components/landing/future-scope";

/** Landing page. Resources and categories live on /resources, not here. */
export function LandingPage() {
  return (
    <>
      <Hero />
      <AboutSection />
      <SignupCta />
      <FutureScope />
    </>
  );
}
