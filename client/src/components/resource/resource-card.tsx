import { motion } from "motion/react";
import { Download, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Resource, ResourceType } from "@/lib/types";
import { timeAgo, truncate } from "@/lib/utils";

const TYPE_LABELS: Record<ResourceType, string> = {
  notes: "Notes",
  "question-paper": "Question Paper",
  syllabus: "Syllabus",
  assignment: "Assignment",
  practical: "Practical",
  reference: "Reference",
  video: "Video",
  tool: "Tool",
  link: "Drive download",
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

export function ResourceCard({ resource, index = 0, onView, showCategory = true, actions }: ResourceCardProps) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-30px" }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.25) }}
      className="group flex h-full flex-col rounded-2xl border bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <Badge variant={TYPE_VARIANTS[resource.resourceType] ?? "secondary"}>
          {resourceTypeLabel(resource.resourceType)}
        </Badge>
        {showCategory && resource.category ? (
          <span className="text-xs text-muted-foreground">{resource.category.name}</span>
        ) : null}
      </div>

      <h3 className="mt-3 font-semibold leading-snug tracking-tight">{resource.title}</h3>
      {resource.description ? (
        <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{truncate(resource.description, 140)}</p>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <span className="text-xs text-muted-foreground">Added {timeAgo(resource.createdAt)}</span>
        <div className="flex items-center gap-2">
          {actions}
          {onView ? (
            <Button variant="ghost" size="sm" onClick={() => onView(resource)}>
              <Eye className="h-4 w-4" />
              Details
            </Button>
          ) : null}
          <Button size="sm" asChild>
            <a href={`/api/resources/${resource._id}/download`}>
              <Download className="h-4 w-4" />
              Download
            </a>
          </Button>
        </div>
      </div>
    </motion.article>
  );
}
