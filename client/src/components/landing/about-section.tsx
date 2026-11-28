import { motion } from "motion/react";
import { Target, Search, ShieldCheck, Smartphone } from "lucide-react";

const points = [
  {
    icon: Target,
    title: "One destination",
    description: "No more scattered drive links and lost chat messages. Everything lives in one organized hub.",
  },
  {
    icon: Search,
    title: "Find anything fast",
    description: "Powerful search across titles, descriptions and categories gets you the right material in seconds.",
  },
  {
    icon: ShieldCheck,
    title: "Curated & trusted",
    description: "Resources are managed by administrators, so what you open is always relevant and up to date.",
  },
  {
    icon: Smartphone,
    title: "Works everywhere",
    description: "A fast, responsive experience on phones, tablets and laptops — in light or dark mode.",
  },
];

export function AboutSection() {
  return (
    <section id="about" className="scroll-mt-20 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5 }}
          >
            <span className="text-sm font-semibold uppercase tracking-wider text-primary">Why this platform</span>
            <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
              Built to make student life simpler
            </h2>
            <p className="mt-4 text-balance text-lg text-muted-foreground">
              Class Resource Hub exists because good study material shouldn't be hard to find. It brings your class's
              collective knowledge together — neatly categorized, beautifully presented, and available to everyone,
              anywhere.
            </p>
          </motion.div>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {points.map((point, index) => (
            <motion.div
              key={point.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.45, delay: index * 0.08 }}
              className="rounded-2xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <point.icon className="h-5 w-5" strokeWidth={1.8} />
              </div>
              <h3 className="mt-4 font-semibold tracking-tight">{point.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{point.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
