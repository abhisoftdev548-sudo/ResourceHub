import { useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, FileSearch, SlidersHorizontal, Layers, LockKeyhole } from "lucide-react";
import { api } from "@/lib/api";
import type { Category, PaginatedResponse, Resource } from "@/lib/types";
import { SearchBar } from "@/components/search-bar";
import { ResourceCard } from "@/components/resource/resource-card";
import { ResourceDetailModal } from "@/components/resource/resource-detail-modal";
import { categoryIcon } from "@/components/category/category-icons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useAuth } from "@/hooks/useAuth";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title-asc", label: "Title A → Z" },
  { value: "title-desc", label: "Title Z → A" },
];

/**
 * Resource collection for a single category. The URL (/categories/:slug) is
 * shareable and refresh-safe.
 */
export function CategoryViewPage() {
  const { isAuthenticated } = useAuth();
  const { slug } = useParams<{ slug: string }>();
  const [searchInput, setSearchInput] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [detailResource, setDetailResource] = useState<Resource | null>(null);
  const search = useDebouncedValue(searchInput, 350);

  const { data: categoryData, isLoading: categoryLoading, isError } = useQuery({
    queryKey: ["category", slug],
    queryFn: () => api<{ success: true; data: { category: Category } }>(`/categories/${slug}`),
    enabled: Boolean(slug),
  });

  const { data: settingsData } = useQuery({
    queryKey: ["hub-settings"],
    queryFn: () => api<{ success: true; data: { restrictedResourceMessage: string } }>("/settings"),
    enabled: Boolean(categoryData?.data.category.hasSpecialResources && !isAuthenticated),
  });

  const queryString = (() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", "12");
    return params.toString();
  })();

  const { data, isLoading } = useQuery({
    queryKey: ["category-resources", slug, queryString, isAuthenticated],
    queryFn: () => api<PaginatedResponse<Resource>>(`/categories/${slug}/resources?${queryString}`),
    enabled: Boolean(slug),
    placeholderData: keepPreviousData,
  });

  const category = categoryData?.data.category;
  const Icon = categoryIcon(category?.icon);
  const resources = data?.data.items ?? [];
  const totalPages = data?.data.totalPages ?? 1;

  if (isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <EmptyState
          icon={FileSearch}
          title="Category not found"
          description="This category doesn't exist — it may have been renamed or removed."
          action={
            <Button asChild>
              <Link to="/resources">
                <ArrowLeft className="h-4 w-4" />
                Browse all resources
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Button variant="ghost" size="sm" asChild>
          <Link to="/resources">
            <ArrowLeft className="h-4 w-4" />
            All resources
          </Link>
        </Button>

        <div className="mt-4 flex items-start gap-4">
          {categoryLoading ? (
            <Skeleton className="h-14 w-14 rounded-2xl" />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Icon className="h-7 w-7" strokeWidth={1.6} />
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-balance text-3xl font-bold tracking-tight">
                {categoryLoading ? <Skeleton className="h-9 w-56" /> : category?.name}
              </h1>
              {category ? (
                <Badge variant="secondary" className="gap-1.5">
                  <Layers className="h-3 w-3" />
                  {category.resourceCount} {category.resourceCount === 1 ? "resource" : "resources"}
                </Badge>
              ) : null}
            </div>
            {categoryLoading ? (
              <Skeleton className="mt-2 h-4 w-80" />
            ) : category?.description ? (
              <p className="mt-1.5 max-w-2xl text-balance text-muted-foreground">{category.description}</p>
            ) : null}
          </div>
        </div>
      </motion.div>
      {category?.hasSpecialResources && !isAuthenticated ? (
        <div
          className="mt-4 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
          role="alert"
          aria-live="assertive"
        >
          <p className="flex items-start gap-2 text-sm font-medium">
            <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
            <span>
              {settingsData?.data.restrictedResourceMessage ??
                "Some resources and features are available only to authorized users. Please create an account or log in to access them."}
            </span>
          </p>
          <p className="mt-2 pl-6 text-sm">
            <Link className="font-semibold underline underline-offset-2" to="/register">
              Create your account
            </Link>
            <span className="px-2">or</span>
            <Link className="font-semibold underline underline-offset-2" to="/login">
              log in
            </Link>
          </p>
        </div>
      ) : null}

      {/* Controls */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          value={searchInput}
          onChange={(value) => {
            setSearchInput(value);
            setPage(1);
          }}
          placeholder="Search within this category…"
          className="sm:max-w-md"
        />
        <Select
          value={sort}
          onValueChange={(value) => {
            setSort(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-[180px]" aria-label="Sort resources">
            <SlidersHorizontal className="mr-2 h-4 w-4 text-muted-foreground" />
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Resources */}
      {isLoading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border bg-card p-5">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="mt-4 h-5 w-3/4" />
              <Skeleton className="mt-2 h-4 w-full" />
              <div className="mt-6 flex justify-between">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-8 w-24 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : resources.length > 0 ? (
        <>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {resources.map((resource, index) => (
              <ResourceCard
                key={resource._id}
                resource={resource}
                index={index}
                onView={setDetailResource}
                showCategory={false}
              />
            ))}
          </div>

          {totalPages > 1 ? (
            <div className="mt-10 flex items-center justify-center gap-3">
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
          icon={FileSearch}
          className="mt-8"
          title={search ? "No matches in this category" : "This category is empty"}
          description={
            search
              ? `Nothing here matches “${search}”. Try different keywords.`
              : "Resources added to this category will appear here."
          }
          action={
            search ? (
              <Button variant="outline" onClick={() => setSearchInput("")}>
                Clear search
              </Button>
            ) : undefined
          }
        />
      )}

      <ResourceDetailModal
        resource={detailResource}
        open={detailResource !== null}
        onOpenChange={(open) => {
          if (!open) setDetailResource(null);
        }}
      />
    </div>
  );
}
