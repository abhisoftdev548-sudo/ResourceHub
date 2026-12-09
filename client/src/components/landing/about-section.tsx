import { Target, Search, ShieldCheck, Smartphone } from "lucide-react";

const points = [
  { icon: Target, title: "One place for everything", description: "Drive links and chat attachments stop getting lost. The whole class uses the same library." },
  { icon: Search, title: "Search that finds it", description: "Type a subject or a topic and get matching titles, descriptions and categories in seconds." },
  { icon: ShieldCheck, title: "Checked by admins", description: "Resources are added and managed by administrators, so what you open is relevant and current." },
  { icon: Smartphone, title: "Built for your phone", description: "Big tap targets, fast pages and full-screen previews, in light or dark mode." },
];

export function AboutSection() {
  return (
    <section id="about" className="py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr,1.2fr] lg:gap-20 lg:px-8">
        <div>
          <h2 className="text-balance text-3xl sm:text-5xl sm:leading-[1.08]">Study material shouldn't be hard to find</h2>
          <p className="mt-5 max-w-md text-muted-foreground">
            Class Resource Hub gathers what your class shares into one tidy library you can open from any device.
          </p>
        </div>

        <ul className="divide-y border-y">
          {points.map((point) => (
            <li key={point.title} className="flex gap-4 py-6">
              <point.icon className="mt-1 h-5 w-5 shrink-0 text-primary" strokeWidth={1.6} />
              <div>
                <h3 className="text-xl">{point.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">{point.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
