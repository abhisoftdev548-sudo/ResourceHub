import { Fragment, useMemo, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, FileSearch, FolderOpen, LockKeyhole, SlidersHorizontal } from "lucide-react";
import { api } from "@/lib/api";
import type { Category, PaginatedResponse, Resource } from "@/lib/types";
import { SearchBar } from "@/components/search-bar";
import { ResourceCard } from "@/components/resource/resource-card";
import { ResourceDetailModal } from "@/components/resource/resource-detail-modal";
import { CategoryCard } from "@/components/category/category-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title-asc", label: "Title A to Z" },
  { value: "title-desc", label: "Title Z to A" },
];

/** Where the in-feed sign-up prompt sits for guests (after this many cards). */
const PROMPT_AFTER = 6;

interface CategoryResponse {
  success: true;
  data: { categories: Category[] };
}

function CardSkeleton() {
  return (
    <div className="rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-lg" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
      </div>
      <Skeleton className="mt-4 h-5 w-3/4" />
      <Skeleton className="mt-2 h-4 w-full" />
      <Skeleton className="mt-5 h-11 w-full rounded-lg" />
    </div>
  );
}

function CategorySkeleton() {
  return (
    <div className="min-h-[200px] rounded-xl border bg-card p-5 sm:p-6">
      <div className="flex justify-between">
        <Skeleton className="h-11 w-11 rounded-lg" />
        <Skeleton className="h-9 w-10" />
      </div>
      <Skeleton className="mt-6 h-6 w-2/3" />
      <Skeleton className="mt-3 h-4 w-full" />
      <Skeleton className="mt-1.5 h-4 w-4/5" />
    </div>
  );
}

function SignupPrompt({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "col-span-full flex flex-col gap-4 rounded-xl border border-l-[3px] border-l-highlight bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6",
        className,
      )}
    >
      <div className="flex items-start gap-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-highlight text-highlight-foreground">
          <LockKeyhole className="h-[18px] w-[18px]" />
        </span>
        <div>
          <h3 className="text-xl leading-snug">There's more behind the lock</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a free account to open the special resources and get your own dashboard.
          </p>
        </div>
      </div>
      <Button asChild className="w-full shrink-0 sm:w-auto" size="lg" variant="highlight">
        <Link to="/register">Create free account</Link>
      </Button>
    </div>
  );
}

/**
 * Resource library.
 *   /resources                 categories only
 *   /resources?category=slug   that category's resources
 *   typing in the search box   results across every category
 * State lives in the URL so any view can be shared or refreshed.
 */
export function ResourcesPage() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const categorySlug = searchParams.get("category") ?? "";
  const [searchInput, setSearchInput] = useState(searchParams.get("search") ?? "");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "newest");
  const [page, setPage] = useState(1);
  const [detailResource, setDetailResource] = useState<Resource | null>(null);
  const search = useDebouncedValue(searchInput, 350);

  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<CategoryResponse>("/categories"),
  });
  const categories = categoriesData?.data.categories ?? [];
  const activeCategory = categories.find((c) => c.slug === categorySlug);

  const searching = search.trim().length > 0;
  const showResources = Boolean(categorySlug) || searching;

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (categorySlug) params.set("category", categorySlug);
    params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", "12");
    return params.toString();
  }, [search, categorySlug, sort, page]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["resources", query, isAuthenticated],
    queryFn: () => api<PaginatedResponse<Resource>>(`/resources?${query}`),
    placeholderData: keepPreviousData,
    enabled: showResources,
  });

  const resources = data?.data.items ?? [];
  const totalPages = data?.data.totalPages ?? 1;
  const hasSpecialCategory = categories.some((c) => c.hasSpecialResources);

  function setCategory(slug: string) {
    const next = new URLSearchParams(searchParams);
    if (slug) next.set("category", slug);
    else next.delete("category");
    setSearchParams(next, { replace: false });
    setPage(1);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function changeSort(value: string) {
    setSort(value);
    const next = new URLSearchParams(searchParams);
    if (value !== "newest") next.set("sort", value);
    else next.delete("sort");
    setSearchParams(next, { replace: true });
    setPage(1);
  }

  function goToPage(next: number) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const showPrompt = !isAuthenticated && resources.length > 0;
  const unknownCategory = Boolean(categorySlug) && !categoriesLoading && !activeCategory;

  return (
    <div>
      {/* Header */}
      <div className="border-b bg-card">
        <div className="mx-auto max-w-7xl px-4 pb-6 pt-7 sm:px-6 sm:pb-8 sm:pt-12 lg:px-8">
          {activeCategory ? (
            <button
              type="button"
              onClick={() => setCategory("")}
              className="-ml-1 mb-3 inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              All categories
            </button>
          ) : null}
          <h1 className="text-balance text-4xl sm:text-6xl">{activeCategory ? activeCategory.name : "Resources"}</h1>
          <p className="mt-3 max-w-2xl text-base text-muted-foreground sm:text-lg">
            {activeCategory
              ? activeCategory.description || "Everything filed under this category."
              : "Choose a category to see what's inside, or search across everything."}
          </p>
          <SearchBar
            value={searchInput}
            onChange={(value) => {
              setSearchInput(value);
              setPage(1);
            }}
            placeholder={activeCategory ? `Search in ${activeCategory.name}` : "Search all resources by title or topic"}
            className="mt-6 sm:max-w-xl [&_input]:h-12 [&_input]:rounded-xl [&_input]:bg-background [&_input]:text-base"
          />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        {!showResources ? (
          /* ── Categories ── */
          <>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {categoriesLoading
                ? "Loading categories"
                : `${categories.length} ${categories.length === 1 ? "category" : "categories"}`}
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {categoriesLoading
                ? Array.from({ length: 6 }).map((_, i) => <CategorySkeleton key={i} />)
                : categories.map((category, index) => (
                    <Fragment key={category._id}>
                      <CategoryCard category={category} to={`/resources?category=${category.slug}`} index={index} />
                    </Fragment>
                  ))}
              {!isAuthenticated && !categoriesLoading && hasSpecialCategory ? <SignupPrompt className="mt-1" /> : null}
            </div>
            {!categoriesLoading && categories.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="The library is being organized"
                description="Categories show up here as soon as they're published."
              />
            ) : null}
          </>
        ) : unknownCategory ? (
          <EmptyState
            icon={FileSearch}
            title="We couldn't find that category"
            description="It may have been renamed or removed."
            action={<Button onClick={() => setCategory("")}>See all categories</Button>}
          />
        ) : (
          /* ── Resources (a category, or search results) ── */
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {data ? `${data.data.total} ${data.data.total === 1 ? "resource" : "resources"}` : "Loading"}
                {searching ? ` for “${search}”` : ""}
                {searching && !activeCategory ? ", across all categories" : ""}
                {isFetching && !isLoading ? ", updating" : ""}
              </p>
              <Select value={sort} onValueChange={changeSort}>
                <SelectTrigger className="h-10 w-[160px] rounded-lg" aria-label="Sort resources">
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

            {isLoading ? (
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <CardSkeleton key={i} />
                ))}
              </div>
            ) : resources.length > 0 ? (
              <div
                className={cn(
                  "mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3",
                  isFetching && "opacity-70 transition-opacity",
                )}
              >
                {resources.map((resource, index) => (
                  <Fragment key={resource._id}>
                    <ResourceCard
                      resource={resource}
                      index={index}
                      onView={setDetailResource}
                      showCategory={!activeCategory}
                    />
                    {showPrompt && index === Math.min(PROMPT_AFTER, resources.length) - 1 ? <SignupPrompt /> : null}
                  </Fragment>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={FileSearch}
                className="mt-5"
                title={searching ? "Nothing matches your search" : "No resources in this category yet"}
                description={
                  searching
                    ? `We couldn't find anything for “${search}”. Try different words.`
                    : "New resources show up here as soon as they're added."
                }
                action={
                  searching ? (
                    <Button variant="outline" onClick={() => setSearchInput("")}>
                      Clear search
                    </Button>
                  ) : (
                    <Button variant="outline" onClick={() => setCategory("")}>
                      See all categories
                    </Button>
                  )
                }
              />
            )}

            {totalPages > 1 ? (
              <nav className="mt-8 flex items-center justify-between gap-3" aria-label="Pagination">
                <Button variant="outline" className="h-11" disabled={page <= 1} onClick={() => goToPage(page - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {page} of {totalPages}
                </span>
                <Button variant="outline" className="h-11" disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </nav>
            ) : null}
          </>
        )}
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
