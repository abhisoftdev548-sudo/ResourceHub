import { Link } from "react-router-dom";
import { BookMarked } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, to = "/" }: { className?: string; to?: string }) {
  return (
    <Link to={to} className={cn("flex items-center gap-2.5", className)}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <BookMarked className="h-5 w-5" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-base font-semibold tracking-tight">Class Resource Hub</span>
        <span className="text-[11px] text-muted-foreground">Learn. Share. Excel.</span>
      </span>
    </Link>
  );
}
