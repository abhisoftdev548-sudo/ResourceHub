import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, Link2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, ApiError } from "@/lib/api";
import { toDriveDownloadUrl } from "@/lib/drive-link";
import type { Category, Resource } from "@/lib/types";

const NEW_CATEGORY = "__new__";

interface ResourceFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resource: Resource | null; // null = create mode
  categories: Category[];
}

interface FormErrors {
  title?: string;
  url?: string;
  categoryId?: string;
  description?: string;
  newCategoryName?: string;
}

/**
 * Add / edit resource modal with inline category creation: a new category can
 * be created without leaving the form and becomes immediately selectable.
 */
export function ResourceFormModal({ open, onOpenChange, resource, categories }: ResourceFormModalProps) {
  const queryClient = useQueryClient();
  const isEdit = resource !== null;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [deliveryType, setDeliveryType] = useState<"drive" | "link">("drive");
  const [isSpecial, setIsSpecial] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(resource?.title ?? "");
      setDescription(resource?.description ?? "");
      setUrl(resource?.url ?? "");
      setDeliveryType(resource?.deliveryType ?? "drive");
      setIsSpecial(resource?.isSpecial ?? false);
      setCategoryId(resource?.categoryId ?? "");
      setCreatingCategory(false);
      setNewCategoryName("");
      setNewCategoryDescription("");
      setErrors({});
      setSubmitting(false);
    }
  }, [open, resource]);

  function validate(): string | null {
    const next: FormErrors = {};
    if (title.trim().length < 3) next.title = "Title must be at least 3 characters";
    let normalizedUrl: string | null = null;
    if (deliveryType === "drive") {
      normalizedUrl = toDriveDownloadUrl(url.trim());
      if (!normalizedUrl) next.url = "Please provide a valid Google Drive file link";
    } else {
      try {
        const parsed = new URL(url.trim());
        if (parsed.protocol === "http:" || parsed.protocol === "https:") normalizedUrl = parsed.toString();
        else next.url = "Please provide a valid http(s) URL";
      } catch {
        next.url = "Please provide a valid http(s) URL";
      }
    }
    if (creatingCategory) {
      if (newCategoryName.trim().length < 2) next.newCategoryName = "Category name must be at least 2 characters";
    } else if (!categoryId) {
      next.categoryId = "Please select a category";
    }
    if (description.length > 600) next.description = "Description must be at most 600 characters";
    setErrors(next);
    return Object.keys(next).length === 0 ? normalizedUrl : null;
  }

  async function ensureCategory(): Promise<string | null> {
    if (!creatingCategory) return categoryId;
    const res = await api<{ success: true; data: { category: Category } }>("/categories", {
      method: "POST",
      body: {
        name: newCategoryName.trim(),
        description: newCategoryDescription.trim(),
        icon: "folder",
      },
    });
    const created = res.data.category;
    await queryClient.invalidateQueries({ queryKey: ["categories"] });
    setCategoryId(created._id);
    setCreatingCategory(false);
    setNewCategoryName("");
    setNewCategoryDescription("");
    toast.success(`Category “${created.name}” created and selected`);
    return created._id;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const downloadUrl = validate();
    if (!downloadUrl) return;
    setSubmitting(true);
    try {
      const resolvedCategoryId = await ensureCategory();
      if (!resolvedCategoryId) return;

      const payload = {
        title: title.trim(),
        description: description.trim(),
        url: downloadUrl,
        deliveryType,
        isSpecial,
        categoryId: resolvedCategoryId,
      };

      if (isEdit) {
        await api(`/resources/${resource._id}`, { method: "PATCH", body: payload });
        toast.success("Resource updated");
      } else {
        await api("/resources", { method: "POST", body: payload });
        toast.success("Resource added");
      }
      await queryClient.invalidateQueries({ queryKey: ["admin-resources"] });
      await queryClient.invalidateQueries({ queryKey: ["resources"] });
      await queryClient.invalidateQueries({ queryKey: ["resource-search"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      await queryClient.invalidateQueries({ queryKey: ["category-resources"] });
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
      await queryClient.invalidateQueries({ queryKey: ["category"] });
      onOpenChange(false);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Something went wrong. Please try again.";
      toast.error(isEdit ? "Could not update resource" : "Could not add resource", { description: message });
      if (err instanceof ApiError && err.details) {
        const next: FormErrors = {};
        if (err.details.title) next.title = err.details.title[0];
        if (err.details.url) next.url = err.details.url[0];
        if (err.details.categoryId) next.categoryId = err.details.categoryId[0];
        if (err.details.description) next.description = err.details.description[0];
        setErrors(next);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit resource" : "Add new resource"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the details of this resource. Changes go live immediately."
              : "Add a Google Drive download or an external link. You can also mark it for signed-in users only."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="res-title">Resource Title *</Label>
            <Input
              id="res-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Unit 3 — Operating Systems Notes"
              aria-invalid={Boolean(errors.title)}
            />
            {errors.title ? <p className="text-xs text-destructive">{errors.title}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="res-delivery">Resource destination type *</Label>
            <Select
              value={deliveryType}
              onValueChange={(value) => setDeliveryType(value === "link" ? "link" : "drive")}
            >
              <SelectTrigger id="res-delivery">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="drive">Google Drive file (download)</SelectItem>
                <SelectItem value="link">External URL (open link)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="res-url">{deliveryType === "drive" ? "Google Drive File Link *" : "External URL *"}</Label>
            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="res-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder={
                  deliveryType === "drive"
                    ? "https://drive.google.com/file/d/…"
                    : "https://example.com/resource"
                }
                className="pl-9"
                aria-invalid={Boolean(errors.url)}
              />
            </div>
            {errors.url ? <p className="text-xs text-destructive">{errors.url}</p> : null}
            <p className="text-xs text-muted-foreground">
              {deliveryType === "drive"
                ? "Make sure the file is shared with anyone who has the link."
                : "Visitors will be redirected to this URL."}
            </p>
          </div>

          <label className="flex items-start gap-3 rounded-xl border p-3">
            <input
              type="checkbox"
              checked={isSpecial}
              onChange={(event) => setIsSpecial(event.target.checked)}
              className="mt-1 h-4 w-4 accent-primary"
            />
            <span>
              <span className="block text-sm font-medium">Special access resource</span>
              <span className="block text-xs text-muted-foreground">
                Everyone can see this resource, but only signed-in users can open or download it.
              </span>
            </span>
          </label>

          <div className="space-y-2">
            <Label htmlFor="res-category">Category *</Label>
            <Select
              value={creatingCategory ? NEW_CATEGORY : categoryId}
              onValueChange={(value) => {
                if (value === NEW_CATEGORY) {
                  setCreatingCategory(true);
                  setErrors((e) => ({ ...e, categoryId: undefined }));
                } else {
                  setCreatingCategory(false);
                  setCategoryId(value);
                }
              }}
            >
              <SelectTrigger id="res-category" aria-invalid={Boolean(errors.categoryId)}>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category._id} value={category._id}>
                    {category.name}
                  </SelectItem>
                ))}
                <SelectItem value={NEW_CATEGORY}>
                  <span className="flex items-center gap-1.5 text-primary">
                    <Plus className="h-3.5 w-3.5" />
                    Create new category…
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
            {errors.categoryId ? <p className="text-xs text-destructive">{errors.categoryId}</p> : null}
          </div>

          {/* Inline category creation */}
          {creatingCategory ? (
            <div className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
              <p className="flex items-center gap-1.5 text-sm font-medium text-primary">
                <Plus className="h-4 w-4" />
                New category
              </p>
              <div className="space-y-2">
                <Label htmlFor="new-cat-name">Category Name *</Label>
                <Input
                  id="new-cat-name"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="e.g. Previous Year Questions"
                  aria-invalid={Boolean(errors.newCategoryName)}
                />
                {errors.newCategoryName ? (
                  <p className="text-xs text-destructive">{errors.newCategoryName}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-cat-desc">Short Description</Label>
                <Input
                  id="new-cat-desc"
                  value={newCategoryDescription}
                  onChange={(e) => setNewCategoryDescription(e.target.value)}
                  placeholder="What belongs in this category?"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                The category will be created when you save, and stays selected for this resource.
              </p>
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="res-desc">Description</Label>
            <Textarea
              id="res-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will students find at this link?"
              rows={3}
              aria-invalid={Boolean(errors.description)}
            />
            <div className="flex justify-between">
              {errors.description ? (
                <p className="text-xs text-destructive">{errors.description}</p>
              ) : (
                <span />
              )}
              <span className="text-xs text-muted-foreground">{description.length}/600</span>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : isEdit ? (
                "Save changes"
              ) : (
                "Add resource"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
