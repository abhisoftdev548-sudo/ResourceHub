import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ArrowRight, Sparkles, BookOpenCheck, FileStack, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Hero section with GSAP entrance animations:
 * staggered headline lines, fading stats and a floating visual composition.
 * All motion is skipped for prefers-reduced-motion users.
 */
export function Hero() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        tl.from("[data-hero-badge]", { y: 20, opacity: 0, duration: 0.5 })
          .from("[data-hero-line]", { y: 36, opacity: 0, duration: 0.7, stagger: 0.12 }, "-=0.2")
          .from("[data-hero-sub]", { y: 24, opacity: 0, duration: 0.6 }, "-=0.35")
          .from("[data-hero-stat]", { y: 16, opacity: 0, duration: 0.5, stagger: 0.08 }, "-=0.25")
          .from("[data-hero-visual]", { x: 48, opacity: 0, scale: 0.94, duration: 0.9 }, "-=0.7");

        // Gentle continuous float for the visual cards (transform-only).
        gsap.to("[data-float='1']", {
          y: -12,
          duration: 2.8,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
        gsap.to("[data-float='2']", {
          y: 10,
          duration: 3.4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: 0.4,
        });
        gsap.to("[data-float='3']", {
          y: -8,
          duration: 3.1,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: 0.8,
        });
      });
      return () => mm.revert();
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pb-12 pt-10 sm:px-6 sm:pb-20 sm:pt-16 lg:grid-cols-2 lg:gap-8 lg:px-8 lg:pb-28 lg:pt-24">
        {/* Copy */}
        <div>
          <span
            data-hero-badge
            className="inline-flex items-center gap-2 rounded-full border bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Your class's complete academic toolkit
          </span>

          <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight sm:mt-6 sm:text-5xl lg:text-6xl">
            <span data-hero-line className="block">
              Every resource
            </span>
            <span data-hero-line className="block">
              your class needs,
            </span>
            <span data-hero-line className="block text-primary">
              in one place.
            </span>
          </h1>

          <p data-hero-sub className="mt-5 max-w-xl text-balance text-base leading-relaxed text-muted-foreground sm:mt-6 sm:text-lg">
            Notes, question papers, syllabi, practicals and the links that matter — organized by category, searchable
            in seconds, and always up to date. Stop hunting through chat groups. Start learning.
          </p>

          <div className="mt-7 flex flex-col items-stretch gap-3 min-[420px]:flex-row min-[420px]:items-center">
            <Button size="lg" asChild>
              <Link to="/resources" className="justify-center">
                See resources
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/register" className="justify-center">Create free account</Link>
            </Button>
          </div>

          <dl className="mt-8 grid max-w-md grid-cols-3 gap-2 sm:mt-10 sm:gap-4">
            {[
              { label: "Resource categories", value: "8+" },
              { label: "Always free", value: "100%" },
              { label: "Built for", value: "Students" },
            ].map((stat) => (
              <div key={stat.label} data-hero-stat className="rounded-xl border bg-card px-3 py-3 shadow-sm sm:px-4">
                <dt className="sr-only">{stat.label}</dt>
                <dd className="text-lg font-semibold text-primary sm:text-xl">{stat.value}</dd>
                <dd className="mt-0.5 text-[11px] leading-tight text-muted-foreground sm:text-xs">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Animated visual composition */}
        <div data-hero-visual className="relative mx-auto w-full max-w-sm sm:max-w-lg lg:max-w-none">
          <div className="relative aspect-[1.1/1] w-full sm:aspect-square">
            {/* Central hub */}
            <div className="absolute inset-[19%] rounded-3xl border bg-card p-4 shadow-xl sm:p-6">
              <div className="flex h-full flex-col justify-center gap-3 sm:gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground sm:h-12 sm:w-12">
                  <BookOpenCheck className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold tracking-tight sm:text-base">Class Resource Hub</p>
                  <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                    Centralized. Organized. Beautiful.
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="h-2.5 w-4/5 rounded-full bg-primary/15" />
                  <div className="h-2.5 w-3/5 rounded-full bg-primary/10" />
                  <div className="h-2.5 w-2/5 rounded-full bg-primary/10" />
                </div>
              </div>
            </div>

            {/* Floating cards */}
            <div
              data-float="1"
              className="absolute left-0 top-[8%] w-36 rounded-2xl border bg-card p-3 shadow-lg sm:w-52 sm:p-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-foreground">
                  <FileStack className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold leading-tight">Lecture Notes</p>
                  <p className="text-xs text-muted-foreground">Updated today</p>
                </div>
              </div>
            </div>

            <div
              data-float="2"
              className="absolute right-0 top-[34%] w-36 rounded-2xl border bg-card p-3 shadow-lg sm:w-48 sm:p-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-foreground">
                  <PlayCircle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold leading-tight">Video Lectures</p>
                  <p className="text-xs text-muted-foreground">12 new links</p>
                </div>
              </div>
            </div>

            <div
              data-float="3"
              className="absolute bottom-[6%] left-[10%] w-36 rounded-2xl border bg-card p-3 shadow-lg sm:w-52 sm:p-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-foreground">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold leading-tight">PYQ Archive</p>
                  <p className="text-xs text-muted-foreground">2018 – 2026</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
