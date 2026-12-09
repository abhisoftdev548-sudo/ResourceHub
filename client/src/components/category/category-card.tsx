import { ArrowUpRight, LockKeyhole } from "lucide-react";
import { Link } from "react-router-dom";
import { categoryIcon } from "./category-icons";
import type { Category } from "@/lib/types";
import { truncate } from "@/lib/utils";

interface CategoryCardProps {
  category: Category;
  to: string;
  index?: number;
}

/**
 * Category entry. The resource count is the typographic anchor, set large in
 * the display face; everything else stays quiet. CSS-only motion.
 */
export function CategoryCard({ category, to, index = 0 }: CategoryCardProps) {
  const Icon = categoryIcon(category.icon);
  return (
    <Link
      to={to}
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
      className="group relative flex min-h-[200px] animate-card-in flex-col rounded-xl border bg-card p-5 transition-[border-color,transform] duration-200 active:scale-[0.99] sm:p-6 [@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:border-primary/50"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-lg border bg-secondary text-primary">
          <Icon className="h-5 w-5" strokeWidth={1.6} />
        </span>
        <div className="text-right leading-none">
          <span className="font-display text-4xl tabular-nums text-primary">{category.resourceCount}</span>
          <span className="mt-1 block text-xs text-muted-foreground">
            {category.resourceCount === 1 ? "resource" : "resources"}
          </span>
        </div>
      </div>

      <h3 className="mt-5 text-[1.4rem] leading-tight">{category.name}</h3>
      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
        {category.description ? truncate(category.description, 110) : "No description yet."}
      </p>

      <div className="mt-auto flex items-center justify-between pt-5 text-sm font-medium">
        <span className="inline-flex items-center gap-1.5 text-foreground">
          Open
          <ArrowUpRight className="h-4 w-4 transition-transform duration-200 [@media(hover:hover)]:group-hover:-translate-y-0.5 [@media(hover:hover)]:group-hover:translate-x-0.5" />
        </span>
        {category.hasSpecialResources ? (
          <span className="inline-flex items-center gap-1 text-xs font-normal text-margin">
            <LockKeyhole className="h-3 w-3" />
            Has members-only items
          </span>
        ) : null}
      </div>
    </Link>
  );
}
