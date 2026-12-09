import { Download, ExternalLink, Clock, Link2, LockKeyhole } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { resourceTypeLabel } from "./resource-card";
import { categoryIcon } from "@/components/category/category-icons";
import type { Resource } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { isDriveResource } from "@/lib/resource-access";
import { useAuth } from "@/hooks/useAuth";
import { useResourceActions } from "./resource-actions";

interface ResourceDetailModalProps {
  resource: Resource | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ResourceDetailModal({ resource, open, onOpenChange }: ResourceDetailModalProps) {
  const { isAuthenticated } = useAuth();
  const { open: openResource } = useResourceActions();

  if (!resource) return null;
  const isDrive = isDriveResource(resource);
  const CatIcon = categoryIcon(resource.category?.icon);
  const locked = resource.isSpecial && !isAuthenticated;

  function handleOpen() {
    if (!resource) return;
    // Close the details sheet first so the preview or sign-up prompt is the only layer on screen.
    onOpenChange(false);
    openResource(resource);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pr-10">
            <Badge variant="secondary">
              {isDrive
                ? resource.resourceType === "link"
                  ? "Drive file"
                  : resourceTypeLabel(resource.resourceType)
                : "External link"}
            </Badge>
            {resource.isSpecial ? (
              <Badge variant="secondary" className="bg-highlight/70 text-highlight-foreground">
                <LockKeyhole className="h-3 w-3" />
                Special
              </Badge>
            ) : null}
          </div>
          <DialogTitle className="text-balance pt-1 text-xl leading-snug">{resource.title}</DialogTitle>
          {resource.description ? (
            <DialogDescription className="text-balance leading-relaxed">{resource.description}</DialogDescription>
          ) : null}
        </DialogHeader>

        <dl className="divide-y rounded-lg border text-sm">
          {resource.category ? (
            <div className="flex items-center gap-2.5 px-4 py-3">
              <CatIcon className="h-4 w-4 text-muted-foreground" />
              <dt className="text-muted-foreground">Category</dt>
              <dd className="ml-auto font-medium">{resource.category.name}</dd>
            </div>
          ) : null}
          <div className="flex items-center gap-2.5 px-4 py-3">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <dt className="text-muted-foreground">Added</dt>
            <dd className="ml-auto font-medium">{formatDate(resource.createdAt)}</dd>
          </div>
          <div className="flex items-center gap-2.5 px-4 py-3">
            <Link2 className="h-4 w-4 text-muted-foreground" />
            <dt className="text-muted-foreground">Opens as</dt>
            <dd className="ml-auto font-medium">{isDrive ? "Drive preview" : "External link"}</dd>
          </div>
        </dl>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button variant={locked ? "highlight" : "default"} onClick={handleOpen}>
            {locked ? <LockKeyhole className="h-4 w-4" /> : isDrive ? <Download className="h-4 w-4" /> : <ExternalLink className="h-4 w-4" />}
            {locked ? "Sign up to open" : isDrive ? "Preview or download" : "Open link"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
