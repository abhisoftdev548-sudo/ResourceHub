import { motion } from "motion/react";
import { BookMarked, Users, ShieldCheck, Zap } from "lucide-react";
import { AboutSection } from "@/components/landing/about-section";
import { FutureScope } from "@/components/landing/future-scope";

const stats = [
  { icon: BookMarked, value: "Centralized", label: "Every resource in one hub" },
  { icon: Users, value: "For students", label: "Built around real class needs" },
  { icon: ShieldCheck, value: "Curated", label: "Admin-managed quality" },
  { icon: Zap, value: "Fast", label: "Optimized for every device" },
];

export function AboutPage() {
  return (
    <div>
      <section className="relative overflow-hidden border-b bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl"
          >
            <span className="text-sm font-semibold uppercase tracking-wider text-primary">About the platform</span>
            <h1 className="mt-3 text-balance text-4xl font-bold tracking-tight sm:text-5xl">
              A thoughtful home for your class's knowledge
            </h1>
            <p className="mt-5 text-balance text-lg text-muted-foreground">
              Class Resource Hub started with a simple frustration: the study material our class needed was scattered
              across dozens of chat threads and cloud drives. This platform brings it all together — organized,
              searchable, and available to everyone.
            </p>
          </motion.div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.15 + index * 0.08 }}
                className="rounded-2xl border bg-card p-6 shadow-sm"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <stat.icon className="h-5 w-5" strokeWidth={1.8} />
                </div>
                <p className="mt-4 text-lg font-semibold tracking-tight">{stat.value}</p>
                <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <AboutSection />
      <FutureScope />
    </div>
  );
}
