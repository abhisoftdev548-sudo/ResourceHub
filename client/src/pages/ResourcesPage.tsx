import { useMemo, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import { SlidersHorizontal, FileSearch, ArrowLeft, LayoutGrid, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import type { Category, PaginatedResponse, Resource } from "@/lib/types";
import { SearchBar } from "@/components/search-bar";
import { ResourceCard } from "@/components/resource/resource-card";
import { ResourceDetailModal } from "@/components/resource/resource-detail-modal";
import { CategoryCard } from "@/components/category/category-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title-asc", label: "Title A → Z" },
  { value: "title-desc", label: "Title Z → A" },
];

interface CategoryResponse {
  success: true;
  data: { categories: Category[] };
}

/**
 * Public resource browser. Supports search, category filtering and sorting.
 * All state lives in the URL so any view can be shared or refreshed.
 */
export function ResourcesPage() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get("category") ?? "all";
  const [searchInput, setSearchInput] = useState(searchParams.get("search") ?? "");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "newest");
  const [page, setPage] = useState(1);
  const [detailResource, setDetailResource] = useState<Resource | null>(null);
  const search = useDebouncedValue(searchInput, 350);

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<CategoryResponse>("/categories"),
  });
  const categories = categoriesData?.data.categories ?? [];
  const activeCategoryMeta = categories.find((c) => c.slug === activeCategory);
  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (activeCategory !== "all") params.set("category", activeCategory);
    params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", "12");
    return params.toString();
  }, [search, activeCategory, sort, page]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["resources", query, isAuthenticated],
    queryFn: () => api<PaginatedResponse<Resource>>(`/resources?${query}`),
    placeholderData: keepPreviousData,
  });

  const resources = data?.data.items ?? [];
  const totalPages = data?.data.totalPages ?? 1;
  const hasSpecialResources =
    Boolean(activeCategoryMeta?.hasSpecialResources) ||
    (activeCategory === "all" && categories.some((category) => category.hasSpecialResources)) ||
    resources.some((resource) => resource.isSpecial);
  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value && value !== "all") next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
    setPage(1);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-14">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {activeCategoryMeta ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => updateParam("category", "all")}>
              <ArrowLeft className="h-4 w-4" />
              All categories
            </Button>
            <span className="text-sm text-muted-foreground">/</span>
            <span className="font-medium">{activeCategoryMeta.name}</span>
          </div>
        ) : null}
        <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
          {activeCategoryMeta ? activeCategoryMeta.name : "Resource Library"}
        </h1>
        <p className="mt-2 max-w-2xl text-lg text-muted-foreground">
          {activeCategoryMeta?.description ??
            "Browse everything your class shares — notes, papers, syllabi and more. Use search and filters to find exactly what you need."}
        </p>
      </motion.div>

      {!isAuthenticated ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mt-6 flex flex-col gap-4 rounded-2xl border border-primary/15 bg-primary/[0.04] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
          role="note"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold">Get more from your resource library</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {hasSpecialResources
                  ? "Browse public resources freely. A free account also unlocks special materials and your student dashboard."
                  : "Browse public resources freely. A free account also gives you access to your student dashboard."}
              </p>
            </div>
          </div>
          <Button asChild className="w-full shrink-0 sm:w-auto">
            <Link to="/register">Create free account</Link>
          </Button>
        </motion.div>
      ) : null}

      {/* Controls */}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          value={searchInput}
          onChange={(value) => {
            setSearchInput(value);
            setPage(1);
          }}
          placeholder="Search by title, description or type…"
          className="w-full sm:max-w-md"
        />
        <div className="flex items-center gap-3">
          <Select value={sort} onValueChange={(value) => { setSort(value); setPage(1); updateParam("sort", value); }}>
            <SelectTrigger className="w-full sm:w-[180px]" aria-label="Sort resources">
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
          {isFetching && !isLoading ? (
            <span className="text-xs text-muted-foreground">Updating…</span>
          ) : null}
        </div>
      </div>

      {/* Category filter chips */}
      {!activeCategoryMeta ? (
        <div className="mt-8">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <LayoutGrid className="h-4 w-4" />
            Categories
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.slice(0, 8).map((category, index) => (
              <CategoryCard
                key={category._id}
                category={category}
                to={`/resources?category=${category.slug}`}
                index={index}
              />
            ))}
          </div>
        </div>
      ) : null}

      {/* Resource list */}
      <div className="mt-10">
        <h2 className="text-sm font-semibold text-muted-foreground">
          {activeCategoryMeta ? `${activeCategoryMeta.name} resources` : search ? "Search results" : "All resources"}
          {data ? ` · ${data.data.total} found` : ""}
        </h2>

        {isLoading ? (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl border bg-card p-5">
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="mt-4 h-5 w-3/4" />
                <Skeleton className="mt-2 h-4 w-full" />
                <Skeleton className="mt-1 h-4 w-2/3" />
                <div className="mt-6 flex justify-between">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-8 w-24 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : resources.length > 0 ? (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {resources.map((resource, index) => (
              <ResourceCard
                key={resource._id}
                resource={resource}
                index={index}
                onView={setDetailResource}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FileSearch}
            className="mt-5"
            title={search ? "No resources match your search" : "No resources here yet"}
            description={
              search
                ? `We couldn't find anything for "${search}". Try different keywords or clear the filters.`
                : "Resources will appear here as soon as they are added. Check back soon!"
            }
            action={
              search || activeCategory !== "all" ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchInput("");
                    updateParam("category", "all");
                  }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        )}

        {/* Pagination */}
        {totalPages > 1 ? (
          <div className="mt-10 flex items-center justify-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className={cn("px-3 text-sm text-muted-foreground")}>
              Page {page} of {totalPages}
            </span>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        ) : null}
      </div>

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
