import { useState } from "react";
import { motion } from "motion/react";
import { Eye, ExternalLink, LockKeyhole } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Resource, ResourceType } from "@/lib/types";
import { timeAgo, truncate } from "@/lib/utils";
import { isDriveResource, openResource } from "@/lib/resource-access";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { SpecialResourceWarningModal } from "./special-resource-warning-modal";
import { ResourcePreviewModal } from "./resource-preview-modal";

const TYPE_LABELS: Record<ResourceType, string> = {
  notes: "Notes",
  "question-paper": "Question Paper",
  syllabus: "Syllabus",
  assignment: "Assignment",
  practical: "Practical",
  reference: "Reference",
  video: "Video",
  tool: "Tool",
  link: "Resource",
  other: "Resource",
};

const TYPE_VARIANTS: Record<ResourceType, "info" | "success" | "warning" | "secondary" | "default"> = {
  notes: "info",
  "question-paper": "warning",
  syllabus: "secondary",
  assignment: "default",
  practical: "success",
  reference: "secondary",
  video: "warning",
  tool: "info",
  link: "secondary",
  other: "secondary",
};

export function resourceTypeLabel(type: ResourceType): string {
  return TYPE_LABELS[type] ?? "Resource";
}

interface ResourceCardProps {
  resource: Resource;
  index?: number;
  onView?: (resource: Resource) => void;
  showCategory?: boolean;
  actions?: React.ReactNode;
}

export function ResourceCard({ resource, onView, showCategory = true, actions }: ResourceCardProps) {
  const { isAuthenticated } = useAuth();
  const [warningOpen, setWarningOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const isDrive = isDriveResource(resource);

  async function handleOpen() {
    if (resource.isSpecial && !isAuthenticated) {
      setWarningOpen(true);
      return;
    }

    if (isDrive) {
      setPreviewOpen(true);
      return;
    }

    try {
      await openResource(resource);
    } catch (error) {
      toast.error("Could not open resource", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    }
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-30px" }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="group flex h-full flex-col rounded-2xl border bg-card p-4 shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant={TYPE_VARIANTS[resource.resourceType] ?? "secondary"}>
            {isDrive
              ? resource.resourceType === "link"
                ? "Drive download"
                : resourceTypeLabel(resource.resourceType)
              : "External link"}
          </Badge>
          {resource.isSpecial ? (
            <Badge variant="warning">
              <LockKeyhole className="mr-1 h-3 w-3" />
              Special
            </Badge>
          ) : null}
        </div>
        {showCategory && resource.category ? (
          <span className="max-w-[45%] truncate text-right text-xs text-muted-foreground">{resource.category.name}</span>
        ) : null}
      </div>

      <h3 className="mt-3 line-clamp-2 min-h-11 font-semibold leading-snug tracking-tight">{resource.title}</h3>
      {resource.description ? (
        <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{truncate(resource.description, 140)}</p>
      ) : null}

      <div className="mt-auto flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-muted-foreground">Added {timeAgo(resource.createdAt)}</span>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:justify-end">
          {actions}
          {onView ? (
            <Button className="min-w-0 flex-1 sm:flex-none" variant="ghost" size="sm" onClick={() => onView(resource)}>
              <Eye className="h-4 w-4" />
              Details
            </Button>
          ) : null}
          <Button className="min-w-0 flex-1 sm:flex-none" size="sm" onClick={handleOpen}>
            {isDrive ? <Eye className="h-4 w-4" /> : <ExternalLink className="h-4 w-4" />}
            {isDrive ? "Preview" : "Open link"}
          </Button>
        </div>
      </div>
      <SpecialResourceWarningModal open={warningOpen} onOpenChange={setWarningOpen} />
      {isDrive ? (
        <ResourcePreviewModal resource={resource} open={previewOpen} onOpenChange={setPreviewOpen} />
      ) : null}
    </motion.article>
  );
}
