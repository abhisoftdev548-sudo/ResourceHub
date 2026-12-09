import { CalendarRange, Library, ClipboardCheck, BrainCircuit, TrendingUp, Sparkles } from "lucide-react";

const upcoming = [
  { icon: CalendarRange, label: "Semester-wise resources" },
  { icon: Library, label: "Subject-wise organization" },
  { icon: ClipboardCheck, label: "Assignments" },
  { icon: BrainCircuit, label: "Exam preparation" },
  { icon: TrendingUp, label: "Progress tracking" },
  { icon: Sparkles, label: "More academic tools" },
];

export function FutureScope() {
  return (
    <section className="pb-16 sm:pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl sm:text-3xl">Coming next</h2>
        <p className="mt-2 max-w-xl text-muted-foreground">Planned, and not available yet.</p>
        <ul className="mt-6 flex flex-wrap gap-2.5">
          {upcoming.map((item) => (
            <li key={item.label} className="flex items-center gap-2 rounded-lg border border-dashed px-4 py-2.5 text-sm text-muted-foreground">
              <item.icon className="h-4 w-4" strokeWidth={1.6} />
              {item.label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
