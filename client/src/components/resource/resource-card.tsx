import { memo } from "react";
import {
  BookOpen,
  ClipboardList,
  ExternalLink,
  Eye,
  FileQuestion,
  FileText,
  FlaskConical,
  Info,
  LockKeyhole,
  NotebookPen,
  PlayCircle,
  ScrollText,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Resource, ResourceType } from "@/lib/types";
import { cn, timeAgo, truncate } from "@/lib/utils";
import { isDriveResource } from "@/lib/resource-access";
import { useAuth } from "@/hooks/useAuth";
import { useResourceActions } from "./resource-actions";

interface TypeStyle {
  label: string;
  icon: LucideIcon;
  /** Icon tile style. Type is carried by icon and label; colour is kept for actions. */
  tone: string;
}

const TONE = "border bg-secondary text-primary";

const TYPES: Record<ResourceType, TypeStyle> = {
  notes: { label: "Notes", icon: NotebookPen, tone: TONE },
  "question-paper": {
    label: "Question paper",
    icon: FileQuestion,
    tone: TONE,
  },
  syllabus: {
    label: "Syllabus",
    icon: ScrollText,
    tone: TONE,
  },
  assignment: {
    label: "Assignment",
    icon: ClipboardList,
    tone: TONE,
  },
  practical: {
    label: "Practical",
    icon: FlaskConical,
    tone: TONE,
  },
  reference: {
    label: "Reference",
    icon: BookOpen,
    tone: TONE,
  },
  video: { label: "Video", icon: PlayCircle, tone: TONE },
  tool: { label: "Tool", icon: Wrench, tone: TONE },
  link: { label: "Resource", icon: FileText, tone: TONE },
  other: { label: "Resource", icon: FileText, tone: TONE },
};

export function resourceTypeLabel(type: ResourceType): string {
  return TYPES[type]?.label ?? "Resource";
}

interface ResourceCardProps {
  resource: Resource;
  index?: number;
  onView?: (resource: Resource) => void;
  showCategory?: boolean;
  actions?: React.ReactNode;
}

/**
 * Index-card style resource tile.
 * - Cheap: no JS animation per card, only a one-off CSS rise (transform/opacity).
 * - Hover effects only on devices that can hover, so touch scrolling never triggers them.
 * - Members-only cards for guests wear a red margin line and say what to do next.
 */
function ResourceCardBase({ resource, index = 0, onView, showCategory = true, actions }: ResourceCardProps) {
  const { isAuthenticated } = useAuth();
  const { open } = useResourceActions();
  const isDrive = isDriveResource(resource);
  const type = TYPES[resource.resourceType] ?? TYPES.other;
  const Icon = type.icon;
  const locked = resource.isSpecial && !isAuthenticated;

  const actionLabel = locked ? "Sign up to open" : isDrive ? "Preview" : "Open link";
  const ActionIcon = locked ? LockKeyhole : isDrive ? Eye : ExternalLink;

  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
      className={cn(
        "defer-render group relative flex h-full animate-card-in flex-col rounded-xl border bg-card p-4 sm:p-5",
        "transition-[border-color,transform] duration-200 [@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:border-primary/40",
        locked && "border-l-[3px] border-l-highlight",
      )}
    >
      <div className="flex items-center gap-3">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", type.tone)}>
          <Icon className="h-5 w-5" strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{isDrive && resource.resourceType === "link" ? "Drive file" : type.label}</p>
          <p className="truncate text-xs text-muted-foreground">
            {showCategory && resource.category ? `${resource.category.name}, ` : ""}
            {timeAgo(resource.createdAt)}
          </p>
        </div>
        {resource.isSpecial ? (
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
              locked ? "bg-highlight/20 text-margin" : "bg-highlight/70 text-highlight-foreground",
            )}
          >
            <LockKeyhole className="h-3 w-3" />
            {locked ? "Members only" : "Special"}
          </span>
        ) : null}
      </div>

      <h3 className="mt-4 text-[1.25rem] leading-snug">{resource.title}</h3>
      {resource.description ? (
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {truncate(resource.description, 140)}
        </p>
      ) : null}

      <div className="mt-auto flex items-center gap-2 pt-4">
        <button
          type="button"
          onClick={() => open(resource)}
          className={cn(
            "inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-[background-color,transform] active:scale-[0.98]",
            locked
              ? "bg-highlight text-highlight-foreground hover:brightness-95"
              : "bg-primary text-primary-foreground hover:bg-primary/90",
          )}
        >
          <ActionIcon className="h-4 w-4 shrink-0" />
          <span className="truncate">{actionLabel}</span>
        </button>
        {actions}
        {onView ? (
          <button
            type="button"
            onClick={() => onView(resource)}
            aria-label={`Details for ${resource.title}`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Info className="h-[18px] w-[18px]" />
          </button>
        ) : null}
      </div>
    </article>
  );
}

export const ResourceCard = memo(ResourceCardBase);
