import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Plus, Pencil, Trash2, FolderOpen, Layers, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import type { Category } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryFormModal } from "@/components/admin/category-form-modal";
import { DeleteDialog } from "@/components/admin/delete-dialog";
import { categoryIcon } from "@/components/category/category-icons";

interface CategoryResponse {
  success: true;
  data: { categories: Category[] };
}

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<CategoryResponse>("/categories"),
  });
  const categories = data?.data.categories ?? [];

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await api(`/categories/${deleting._id}`, { method: "DELETE" });
      toast.success("Category deleted");
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] });
      setDeleting(null);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Could not delete the category.";
      setDeleteError(message);
      toast.error("Delete blocked", { description: message });
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Categories</h1>
          <p className="mt-1 text-muted-foreground">
            {categories.length} categor{categories.length === 1 ? "y" : "ies"} organizing your library
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add category
        </Button>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border bg-card p-5">
              <div className="flex items-start justify-between">
                <Skeleton className="h-11 w-11 rounded-xl" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <Skeleton className="mt-4 h-5 w-2/3" />
              <Skeleton className="mt-2 h-4 w-full" />
            </div>
          ))}
        </div>
      ) : categories.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => {
            const Icon = categoryIcon(category.icon);
            return (
              <motion.div
                key={category._id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.3) }}
              >
                <Card className="h-full transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
                  <CardContent className="flex h-full flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" strokeWidth={1.8} />
                      </div>
                      <Badge variant="secondary" className="gap-1.5">
                        <Layers className="h-3 w-3" />
                        {category.resourceCount} {category.resourceCount === 1 ? "resource" : "resources"}
                      </Badge>
                    </div>

                    <h3 className="mt-4 font-semibold tracking-tight">{category.name}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {category.description || "No description yet."}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Slug: <code className="rounded bg-muted px-1.5 py-0.5">/{category.slug}</code>
                    </p>

                    <div className="mt-auto flex items-center gap-2 pt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setEditing(category);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 text-destructive hover:text-destructive"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleting(category);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={FolderOpen}
          title="No categories yet"
          description="Create your first category to start organizing resources for your class."
          action={
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="h-4 w-4" />
              Create category
            </Button>
          }
        />
      )}

      {/* Modals */}
      <CategoryFormModal
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        category={editing}
      />

      <DeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
            setDeleteError(null);
          }
        }}
        title="Delete this category?"
        description={
          deleteError ??
          `“${deleting?.name ?? ""}” will be removed. If it still contains resources, you'll need to move or delete them first.`
        }
        confirmLabel="Delete category"
        onConfirm={handleDelete}
        busy={deleteBusy}
      />

      {deleteError ? (
        <div className="flex items-start gap-2 rounded-xl border border-border bg-muted p-4 text-sm text-foreground">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {deleteError}
        </div>
      ) : null}
    </div>
  );
}
