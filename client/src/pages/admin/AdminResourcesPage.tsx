import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import { Plus, Pencil, Trash2, Eye, ExternalLink, Library, SlidersHorizontal, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import type { Category, PaginatedResponse, Resource } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchBar } from "@/components/search-bar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ResourceFormModal } from "@/components/admin/resource-form-modal";
import { DeleteDialog } from "@/components/admin/delete-dialog";
import { ResourceDetailModal } from "@/components/resource/resource-detail-modal";
import { ResourcePreviewModal } from "@/components/resource/resource-preview-modal";
import { resourceTypeLabel } from "@/components/resource/resource-card";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { isDriveResource, openResource } from "@/lib/resource-access";

interface CategoryResponse {
  success: true;
  data: { categories: Category[] };
}

export function AdminResourcesPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(searchParams.get("add") === "1");
  const [editing, setEditing] = useState<Resource | null>(null);
  const [deleting, setDeleting] = useState<Resource | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [detailResource, setDetailResource] = useState<Resource | null>(null);
  const [previewResource, setPreviewResource] = useState<Resource | null>(null);
  const search = useDebouncedValue(searchInput, 350);

  // Support /admin/resources?add=1 deep link
  useEffect(() => {
    if (searchParams.get("add") === "1") {
      setFormOpen(true);
      searchParams.delete("add");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<CategoryResponse>("/categories"),
  });
  const categories = categoriesData?.data.categories ?? [];

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (categoryFilter !== "all") params.set("category", categoryFilter);
    params.set("sort", "newest");
    params.set("page", String(page));
    params.set("limit", "15");
    return params.toString();
  }, [search, categoryFilter, page]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["admin-resources", queryString],
    queryFn: () => api<PaginatedResponse<Resource>>(`/resources?${queryString}`),
    placeholderData: keepPreviousData,
  });

  const resources = data?.data.items ?? [];
  const totalPages = data?.data.totalPages ?? 1;

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api(`/resources/${deleting._id}`, { method: "DELETE" });
      toast.success("Resource deleted");
      await queryClient.invalidateQueries({ queryKey: ["admin-resources"] });
      await queryClient.invalidateQueries({ queryKey: ["resources"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] });
      setDeleting(null);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Could not delete the resource.";
      toast.error("Delete failed", { description: message });
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Resources</h1>
          <p className="mt-1 text-muted-foreground">
            {data
              ? `${data.data.total} resource${data.data.total === 1 ? "" : "s"} in the library`
              : "Manage your resource library"}
          </p>
        </div>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus className="h-4 w-4" />
          Add resource
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchBar
          value={searchInput}
          onChange={(value) => {
            setSearchInput(value);
            setPage(1);
          }}
          placeholder="Search resources…"
          className="lg:max-w-sm"
        />
        <div className="flex items-center gap-3">
          <Select
            value={categoryFilter}
            onValueChange={(value) => {
              setCategoryFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[210px]" aria-label="Filter by category">
              <SlidersHorizontal className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category._id} value={category.slug}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {isFetching && !isLoading ? <span className="text-xs text-muted-foreground">Updating…</span> : null}
        </div>
      </div>

      {/* Table / list */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 rounded-2xl border bg-card p-4">
              <Skeleton className="h-10 w-10 rounded-xl" />
              <div className="flex-1">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="mt-2 h-3 w-1/2" />
              </div>
              <Skeleton className="h-8 w-24 rounded-lg" />
            </div>
          ))}
        </div>
      ) : resources.length > 0 ? (
        <>
          <div className="space-y-3">
            {resources.map((resource, index) => (
              <motion.div
                key={resource._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(index * 0.03, 0.2) }}
                className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/30"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Library className="h-5 w-5" strokeWidth={1.8} />
                </div>
                <button
                  className="min-w-0 flex-1 text-left"
                  onClick={() => setDetailResource(resource)}
                >
                  <p className="truncate font-medium leading-tight">{resource.title}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {resource.category?.name ?? "Uncategorized"} · {resourceTypeLabel(resource.resourceType)}
                    {resource.isSpecial ? " · Special access" : ""}
                  </p>
                </button>
                <Badge variant={resource.isSpecial ? "warning" : "secondary"} className="hidden sm:inline-flex">
                  {resource.isSpecial ? <LockKeyhole className="mr-1 h-3 w-3" /> : null}
                  {isDriveResource(resource) ? "Drive download" : "External link"}
                </Badge>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={isDriveResource(resource) ? "Preview resource" : "Open resource link"}
                    onClick={() => {
                      if (isDriveResource(resource)) {
                        setPreviewResource(resource);
                      } else {
                        void openResource(resource).catch((error: unknown) => {
                          const message = error instanceof Error ? error.message : "Please try again.";
                          toast.error("Could not open resource", { description: message });
                        });
                      }
                    }}
                  >
                      {isDriveResource(resource) ? (
                        <Eye className="h-4 w-4" />
                      ) : (
                        <ExternalLink className="h-4 w-4" />
                      )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Edit resource"
                    onClick={() => {
                      setEditing(resource);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    aria-label="Delete resource"
                    onClick={() => setDeleting(resource)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>

          {totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState
          icon={Library}
          title={search || categoryFilter !== "all" ? "No resources found" : "No resources yet"}
          description={
            search || categoryFilter !== "all"
              ? "Try adjusting your search or filters."
              : "Add your first resource — it will instantly appear for students."
          }
          action={
            search || categoryFilter !== "all" ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchInput("");
                  setCategoryFilter("all");
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => setFormOpen(true)}>
                <Plus className="h-4 w-4" />
                Add resource
              </Button>
            )
          }
        />
      )}

      {/* Modals */}
      <ResourceFormModal
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        resource={editing}
        categories={categories}
      />

      <DeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete this resource?"
        description={`“${deleting?.title ?? ""}” will be permanently removed from the hub. Students will no longer see it.`}
        confirmLabel="Delete resource"
        onConfirm={handleDelete}
        busy={deleteBusy}
      />

      <ResourceDetailModal
        resource={detailResource}
        open={detailResource !== null}
        onOpenChange={(open) => {
          if (!open) setDetailResource(null);
        }}
      />

      <ResourcePreviewModal
        resource={previewResource}
        open={previewResource !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewResource(null);
        }}
      />
    </div>
  );
}
