import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowRight, FolderOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";
import { CategoryCard } from "@/components/category/category-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

interface CategoryResponse {
  success: true;
  data: { categories: Category[] };
}

/**
 * Landing-page category preview — fetched live from the backend
 * (never hardcoded). Counts come from the API too.
 */
export function CategoryPreview() {
  const { data, isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<CategoryResponse>("/categories"),
  });

  const categories = data?.data.categories ?? [];

  return (
    <section id="categories" className="scroll-mt-20 bg-muted/30 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl"
          >
            <span className="text-sm font-semibold uppercase tracking-wider text-primary">Resource library</span>
            <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
              Explore by category
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              From lecture notes to previous year questions — browse the collections your class relies on every day.
            </p>
          </motion.div>
          <Button variant="outline" asChild className="shrink-0">
            <Link to="/resources">
              View all resources
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="rounded-2xl border bg-card p-5">
                  <div className="flex items-start justify-between">
                    <Skeleton className="h-11 w-11 rounded-xl" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </div>
                  <Skeleton className="mt-4 h-5 w-2/3" />
                  <Skeleton className="mt-2 h-4 w-full" />
                  <Skeleton className="mt-1 h-4 w-4/5" />
                  <Skeleton className="mt-5 h-4 w-16" />
                </div>
              ))
            : categories.slice(0, 8).map((category, index) => (
                <CategoryCard
                  key={category._id}
                  category={category}
                  to={`/resources?category=${category.slug}`}
                  index={index}
                />
              ))}
        </div>

        {!isLoading && categories.length === 0 ? (
          <div className="mt-12 flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <FolderOpen className="h-7 w-7" strokeWidth={1.5} />
            </div>
            <h3 className="mt-4 text-lg font-semibold">The library is being organized</h3>
            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
              Categories will appear here as soon as they're published. Check back soon!
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
