import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/** Same mark as the favicon: three spines on a shelf. Fixed colours so it matches the browser tab in both themes. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#0D3A34" />
      <rect x="7.5" y="10" width="4.6" height="14.5" rx="1" fill="#F1F3EC" />
      <rect x="13.4" y="6.5" width="4.6" height="18" rx="1" fill="#CFA450" />
      <rect x="19.3" y="10" width="4.6" height="14.5" rx="1" fill="#F1F3EC" transform="rotate(12 21.6 24.5)" />
      <rect x="5.5" y="26" width="21" height="1.6" rx=".8" fill="#CFA450" opacity=".55" />
    </svg>
  );
}

export function Logo({ className, to = "/" }: { className?: string; to?: string }) {
  return (
    <Link to={to} className={cn("flex items-center gap-2.5", className)} aria-label="Class Resource Hub, home">
      <LogoMark className="h-9 w-9 shrink-0 dark:ring-1 dark:ring-white/10 dark:rounded-lg" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.2rem] font-semibold tracking-tight">
          <span className="sm:hidden">Resource Hub</span>
          <span className="hidden sm:inline">Class Resource Hub</span>
        </span>
        <span className="mt-1 hidden text-[11px] text-muted-foreground sm:block">Learn. Share. Excel.</span>
      </span>
    </Link>
  );
}
