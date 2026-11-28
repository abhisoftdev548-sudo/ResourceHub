import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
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
import type { Category } from "@/lib/types";

const ICON_OPTIONS = [
  { value: "folder", label: "Folder" },
  { value: "notebook-pen", label: "Notes" },
  { value: "file-question", label: "Questions" },
  { value: "scroll-text", label: "Syllabus" },
  { value: "clipboard-list", label: "Assignments" },
  { value: "flask-conical", label: "Practical" },
  { value: "book-open", label: "Books" },
  { value: "play-circle", label: "Videos" },
  { value: "graduation-cap", label: "Exams" },
  { value: "file-text", label: "Documents" },
  { value: "tool", label: "Tools" },
  { value: "link", label: "Links" },
];

interface CategoryFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null; // null = create mode
}

/** Add / edit category modal (name, description, icon). */
export function CategoryFormModal({ open, onOpenChange, category }: CategoryFormModalProps) {
  const queryClient = useQueryClient();
  const isEdit = category !== null;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("folder");
  const [errors, setErrors] = useState<{ name?: string; description?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setName(category?.name ?? "");
      setDescription(category?.description ?? "");
      setIcon(category?.icon ?? "folder");
      setErrors({});
      setSubmitting(false);
    }
  }, [open, category]);

  function validate(): boolean {
    const next: typeof errors = {};
    if (name.trim().length < 2) next.name = "Category name must be at least 2 characters";
    if (description.length > 300) next.description = "Description must be at most 300 characters";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        icon,
      };
      if (isEdit) {
        await api(`/categories/${category._id}`, { method: "PATCH", body: payload });
        toast.success("Category updated");
      } else {
        await api("/categories", { method: "POST", body: payload });
        toast.success("Category created");
      }
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      onOpenChange(false);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Something went wrong. Please try again.";
      toast.error(isEdit ? "Could not update category" : "Could not create category", { description: message });
      if (err instanceof ApiError && err.details?.name) {
        setErrors({ name: err.details.name[0] });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit category" : "Create category"}</DialogTitle>
          <DialogDescription>
            Categories group related resources together and power the explorer views.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="cat-name">Category Name *</Label>
            <Input
              id="cat-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Previous Year Questions"
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name ? <p className="text-xs text-destructive">{errors.name}</p> : null}
            {isEdit ? (
              <p className="text-xs text-muted-foreground">
                The URL slug stays “{category?.slug}” so existing shared links keep working.
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="cat-desc">Description</Label>
            <Textarea
              id="cat-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What belongs in this category?"
              rows={3}
              aria-invalid={Boolean(errors.description)}
            />
            {errors.description ? <p className="text-xs text-destructive">{errors.description}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="cat-icon">Icon</Label>
            <Select value={icon} onValueChange={setIcon}>
              <SelectTrigger id="cat-icon">
                <SelectValue placeholder="Choose an icon" />
              </SelectTrigger>
              <SelectContent>
                {ICON_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
                "Create category"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
