import { useMemo, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  FolderOpen,
  Library,
  Sparkles,
  Clock,
  FileSearch,
  ArrowRight,
  GraduationCap,
} from "lucide-react";
import { api } from "@/lib/api";
import type { Category, DashboardOverview, PaginatedResponse, Resource } from "@/lib/types";
import { useAuth } from "@/hooks/useAuth";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { CategoryCard } from "@/components/category/category-card";
import { ResourceCard } from "@/components/resource/resource-card";
import { ResourceDetailModal } from "@/components/resource/resource-detail-modal";
import { SearchBar } from "@/components/search-bar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { timeAgo } from "@/lib/utils";

interface CategoryResponse {
  success: true;
  data: { categories: Category[] };
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function StudentDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState("");
  const [detailResource, setDetailResource] = useState<Resource | null>(null);
  const search = useDebouncedValue(searchInput, 350);

  const { data: overviewData, isLoading: overviewLoading } = useQuery({
    queryKey: ["dashboard-overview"],
    queryFn: () => api<{ success: true; data: DashboardOverview }>("/dashboard/overview"),
  });

  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<CategoryResponse>("/categories"),
  });

  const searchQuery = useMemo(() => {
    if (!search.trim()) return "";
    const params = new URLSearchParams({ search: search.trim(), limit: "6", sort: "newest" });
    return params.toString();
  }, [search]);

  const { data: searchData, isFetching: searchFetching } = useQuery({
    queryKey: ["resource-search", searchQuery, Boolean(user)],
    queryFn: () => api<PaginatedResponse<Resource>>(`/resources?${searchQuery}`),
    enabled: searchQuery.length > 0,
    placeholderData: keepPreviousData,
  });

  const overview = overviewData?.data;
  const categories = categoriesData?.data.categories ?? [];
  const searchResults = searchData?.data.items ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Welcome */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative overflow-hidden rounded-3xl border bg-card p-8 shadow-sm sm:p-10"
      >
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-sm font-medium text-primary">
            <GraduationCap className="h-4 w-4" />
            Student Dashboard
          </div>
          <h1 className="mt-3 text-balance text-3xl font-medium tracking-tight sm:text-4xl">
            {greeting()}, {user?.name?.split(" ")[0] ?? "there"} 👋
          </h1>
          <p className="mt-2 max-w-xl text-balance text-muted-foreground">
            Everything your class shares is right here. Explore categories, find the latest material, or search for
            exactly what you need.
          </p>

          {/* Stats */}
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              {
                icon: FolderOpen,
                label: "Categories",
                value: overviewLoading ? null : String(overview?.totalCategories ?? 0),
              },
              {
                icon: Library,
                label: "Total resources",
                value: overviewLoading ? null : String(overview?.totalResources ?? 0),
              },
              {
                icon: Clock,
                label: "Latest update",
                value: overview?.recent?.[0] ? timeAgo(overview.recent[0].createdAt) : "—",
              },
              {
                icon: Sparkles,
                label: "Your access",
                value: "Full",
              },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border bg-background/70 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <stat.icon className="h-3.5 w-3.5 text-primary" />
                  {stat.label}
                </div>
                {stat.value === null ? (
                  <Skeleton className="mt-2 h-7 w-16" />
                ) : (
                  <p className="mt-1.5 truncate text-2xl font-semibold tracking-tight">{stat.value}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Search */}
      <section className="mt-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Search resources</h2>
            <p className="text-sm text-muted-foreground">Find anything by title, description or category.</p>
          </div>
          <SearchBar
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Try “DBMS notes” or “question paper”…"
            className="sm:max-w-md"
          />
        </div>

        {searchQuery ? (
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {searchFetching ? "Searching…" : `${searchResults.length} result${searchResults.length === 1 ? "" : "s"} for “${search}”`}
              </p>
              <Button variant="link" size="sm" onClick={() => navigate(`/resources?search=${encodeURIComponent(search)}`)}>
                See all results
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
            {searchResults.length > 0 ? (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {searchResults.map((resource, index) => (
                  <ResourceCard
                    key={resource._id}
                    resource={resource}
                    index={index}
                    onView={setDetailResource}
                  />
                ))}
              </div>
            ) : !searchFetching ? (
              <EmptyState
                icon={FileSearch}
                className="mt-4"
                title="Nothing found"
                description={`No resources match “${search}”. Try different keywords.`}
                action={
                  <Button variant="outline" onClick={() => setSearchInput("")}>
                    Clear search
                  </Button>
                }
              />
            ) : null}
          </div>
        ) : null}
      </section>

      {/* Category explorer */}
      <section className="mt-12">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Explore categories</h2>
            <p className="text-sm text-muted-foreground">Browse the collections your class relies on.</p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link to="/resources">
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {categoriesLoading ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl border bg-card p-5">
                <Skeleton className="h-11 w-11 rounded-xl" />
                <Skeleton className="mt-4 h-5 w-2/3" />
                <Skeleton className="mt-2 h-4 w-full" />
                <Skeleton className="mt-5 h-4 w-16" />
              </div>
            ))}
          </div>
        ) : categories.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category, index) => (
              <CategoryCard
                key={category._id}
                category={category}
                to={`/categories/${category.slug}`}
                index={index}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FolderOpen}
            className="mt-6"
            title="No categories yet"
            description="Once categories are created by the administrator, they'll show up here."
          />
        )}
      </section>

      {/* Recently added */}
      <section className="mt-12">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Recently added</h2>
          <p className="text-sm text-muted-foreground">The latest material shared with your class.</p>
        </div>

        {overviewLoading ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-5">
                  <Skeleton className="h-6 w-24 rounded-full" />
                  <Skeleton className="mt-4 h-5 w-3/4" />
                  <Skeleton className="mt-2 h-4 w-full" />
                  <Skeleton className="mt-6 h-8 w-28 rounded-lg" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : overview?.recent && overview.recent.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {overview.recent.map((resource, index) => (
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
            icon={Clock}
            className="mt-6"
            title="Nothing here yet"
            description="New resources will appear here the moment they're added to the hub."
          />
        )}
      </section>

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
