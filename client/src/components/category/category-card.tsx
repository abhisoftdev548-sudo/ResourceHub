import { motion } from "motion/react";
import { ArrowRight, Layers } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { categoryIcon } from "./category-icons";
import type { Category } from "@/lib/types";
import { truncate } from "@/lib/utils";

interface CategoryCardProps {
  category: Category;
  to: string;
  index?: number;
}

export function CategoryCard({ category, to, index = 0 }: CategoryCardProps) {
  const Icon = categoryIcon(category.icon);
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.3), ease: "easeOut" }}
    >
      <Link
        to={to}
        className="group relative flex h-full flex-col rounded-2xl border bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <Icon className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <Badge variant="secondary" className="gap-1.5">
            <Layers className="h-3 w-3" />
            {category.resourceCount} {category.resourceCount === 1 ? "resource" : "resources"}
          </Badge>
        </div>

        <h3 className="mt-4 font-semibold tracking-tight">{category.name}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
          {category.description ? truncate(category.description, 110) : "No description yet."}
        </p>

        <div className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-medium text-primary">
          Explore
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
        </div>
      </Link>
    </motion.div>
  );
}
