import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowUpRight, Library, LockKeyhole } from "lucide-react";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";

interface CategoryResponse {
  success: true;
  data: { categories: Category[] };
}

const MAX_ROWS = 8;

/**
 * The hero's visual is the library itself: a live table of contents with dotted
 * leaders, one row per category. It is real data, so it never goes stale.
 */
function LibraryIndex() {
  const { isAuthenticated } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<CategoryResponse>("/categories"),
  });
  const categories = data?.data.categories ?? [];
  const shown = categories.slice(0, MAX_ROWS);
  const hasSpecial = categories.some((c) => c.hasSpecialResources);

  if (!isLoading && categories.length === 0) return null;

  return (
    <div className="rounded-2xl border bg-card p-5 shadow-[0_28px_60px_-36px_hsl(var(--primary)/0.45)] sm:p-8">
      <div className="flex items-baseline justify-between gap-4 border-b pb-4">
        <h2 className="font-display text-xl font-medium sm:text-2xl">In the library</h2>
        <Link
          to="/resources"
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          All categories
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <ul>
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="border-b py-3.5 last:border-b-0">
                <Skeleton className="h-6 w-full" />
              </li>
            ))
          : shown.map((category, index) => (
              <li
                key={category._id}
                style={{ animationDelay: `${120 + index * 60}ms` }}
                className="animate-card-in border-b last:border-b-0"
              >
                <Link
                  to={`/resources?category=${category.slug}`}
                  className="group flex items-baseline gap-3 py-3.5 transition-colors"
                >
                  <span className="font-display text-lg leading-snug transition-colors group-hover:text-primary sm:text-xl">
                    {category.name}
                  </span>
                  <span aria-hidden className="mb-1.5 min-w-4 flex-1 self-end border-b border-dotted border-foreground/25" />
                  <span className="font-display text-lg tabular-nums text-muted-foreground sm:text-xl">
                    {category.resourceCount}
                  </span>
                </Link>
              </li>
            ))}
      </ul>

      {categories.length > MAX_ROWS ? (
        <p className="pt-3 text-sm text-muted-foreground">and {categories.length - MAX_ROWS} more</p>
      ) : null}

      {!isAuthenticated && hasSpecial ? (
        <p className="mt-4 flex items-center gap-2 rounded-lg bg-secondary px-3.5 py-2.5 text-sm text-muted-foreground">
          <LockKeyhole className="h-4 w-4 shrink-0 text-margin" />
          Some entries are for members only.
        </p>
      ) : null}
    </div>
  );
}

export function Hero() {
  const { isAuthenticated } = useAuth();

  return (
    <section className="relative border-b">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:px-6 md:pb-20 md:pt-16 lg:grid-cols-[1.05fr,0.95fr] lg:gap-16 lg:px-8 lg:pb-24 lg:pt-20">
        <div>
          <h1 className="text-balance text-[2.6rem] font-medium leading-[1.04] sm:text-6xl lg:text-[4.25rem]">
            Every note, paper and syllabus your class needs.
          </h1>
          <p className="mt-5 max-w-lg text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
            Lecture notes, previous year questions, syllabi and practical files, sorted by category and searchable in
            seconds. No more scrolling through chat groups.
          </p>

          <div className="mt-8 flex flex-col items-start gap-3">
            <Button size="lg" variant="highlight" asChild className="w-full sm:w-auto">
              <Link to="/resources">
                <Library className="h-5 w-5" />
                See resources
              </Link>
            </Button>
            {!isAuthenticated ? (
              <p className="text-sm text-muted-foreground">Free to browse. A free account unlocks special resources.</p>
            ) : null}
          </div>
        </div>

        <LibraryIndex />
      </div>
    </section>
  );
}
