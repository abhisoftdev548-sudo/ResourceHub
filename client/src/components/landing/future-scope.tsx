import { motion } from "motion/react";
import { Rocket, CalendarRange, Library, FileQuestion, NotebookTabs, ClipboardCheck, FolderKanban, Link2, BrainCircuit, TrendingUp, Sparkles } from "lucide-react";

const futureFeatures = [
  { icon: CalendarRange, label: "Semester-wise resources" },
  { icon: Library, label: "Subject-wise organization" },
  { icon: FileQuestion, label: "Previous year questions" },
  { icon: NotebookTabs, label: "Notes & study materials" },
  { icon: ClipboardCheck, label: "Assignments" },
  { icon: FolderKanban, label: "Practical files" },
  { icon: Link2, label: "Important links" },
  { icon: BrainCircuit, label: "Exam preparation" },
  { icon: TrendingUp, label: "Progress tracking" },
  { icon: Sparkles, label: "More academic tools" },
];

export function FutureScope() {
  return (
    <section className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border bg-card px-6 py-14 shadow-sm sm:px-12">
          <div className="relative z-10 grid items-center gap-12 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5 }}
            >
              <span className="inline-flex items-center gap-2 rounded-full border bg-primary/5 px-3.5 py-1.5 text-xs font-medium text-primary">
                <Rocket className="h-3.5 w-3.5" />
                The road ahead
              </span>
              <h2 className="mt-5 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                Growing into a complete academic ecosystem
              </h2>
              <p className="mt-4 text-balance text-lg text-muted-foreground">
                Class Resource Hub is just getting started. The vision is a single platform that supports your entire
                academic journey — organized semester by semester, subject by subject.
              </p>
              <p className="mt-3 flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Sparkles className="h-4 w-4" />
                Features listed below are on the roadmap — not yet available.
              </p>
            </motion.div>

            <div className="grid grid-cols-2 gap-3">
              {futureFeatures.map((feature, index) => (
                <motion.div
                  key={feature.label}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-30px" }}
                  transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.4) }}
                  className="flex items-center gap-3 rounded-xl border bg-background/70 px-4 py-3"
                >
                  <feature.icon className="h-[18px] w-[18px] shrink-0 text-primary" strokeWidth={1.8} />
                  <span className="text-sm font-medium">{feature.label}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
