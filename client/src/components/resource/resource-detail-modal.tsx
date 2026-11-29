import { useState } from "react";
import { Download, ExternalLink, FolderOpen, Clock, Link2, LockKeyhole } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { resourceTypeLabel } from "./resource-card";
import { categoryIcon } from "@/components/category/category-icons";
import type { Resource } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { openResource } from "@/lib/resource-access";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { SpecialResourceWarningModal } from "./special-resource-warning-modal";

interface ResourceDetailModalProps {
  resource: Resource | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ResourceDetailModal({ resource, open, onOpenChange }: ResourceDetailModalProps) {
  const { isAuthenticated } = useAuth();
  const [warningOpen, setWarningOpen] = useState(false);

  if (!resource) return null;
  const CatIcon = categoryIcon(resource.category?.icon);

  async function handleOpen() {
    if (!resource) return;
    if (resource.isSpecial && !isAuthenticated) {
      setWarningOpen(true);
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Badge variant="info">
              {resource.deliveryType === "link"
                ? "External link"
                : resource.resourceType === "link"
                  ? "Drive download"
                  : resourceTypeLabel(resource.resourceType)}
            </Badge>
            {resource.isSpecial ? (
              <Badge variant="warning">
                <LockKeyhole className="mr-1 h-3 w-3" />
                Special
              </Badge>
            ) : null}
          </div>
          <DialogTitle className="text-balance pr-6">{resource.title}</DialogTitle>
          {resource.description ? (
            <DialogDescription className="text-balance">{resource.description}</DialogDescription>
          ) : null}
        </DialogHeader>

        <div className="space-y-3 rounded-xl border bg-muted/40 p-4 text-sm">
          {resource.category ? (
            <div className="flex items-center gap-2.5">
              <CatIcon className="h-4 w-4 text-primary" />
              <span className="text-muted-foreground">Category:</span>
              <span className="font-medium">{resource.category.name}</span>
            </div>
          ) : null}
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 text-primary" />
            <span className="text-muted-foreground">Added:</span>
            <span className="font-medium">{formatDate(resource.createdAt)}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Link2 className="h-4 w-4 text-primary" />
            <span className="text-muted-foreground">Destination:</span>
            <span className="font-medium">{resource.deliveryType === "link" ? "External link" : "Google Drive download"}</span>
          </div>
        </div>

        <Separator />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={handleOpen}>
            {resource.deliveryType === "link" ? <ExternalLink className="h-4 w-4" /> : <Download className="h-4 w-4" />}
            {resource.deliveryType === "link" ? "Open link" : "Download Resource"}
          </Button>
        </div>
      </DialogContent>
      <SpecialResourceWarningModal open={warningOpen} onOpenChange={setWarningOpen} />
    </Dialog>
  );
}

export function CategoryBadge({ name, icon }: { name: string; icon: string }) {
  const Icon = categoryIcon(icon);
  return (
    <Badge variant="secondary" className="gap-1.5">
      <Icon className="h-3 w-3" />
      {name}
    </Badge>
  );
}

export { FolderOpen };
