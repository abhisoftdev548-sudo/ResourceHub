import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { FolderOpen, Library, Users, Plus, ArrowRight, Clock, TrendingUp, MousePointerClick } from "lucide-react";
import { api } from "@/lib/api";
import type { AdminStats, Resource } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { categoryIcon } from "@/components/category/category-icons";
import { timeAgo } from "@/lib/utils";
import { isDriveResource, openResource } from "@/lib/resource-access";
import { toast } from "sonner";
import { ResourcePreviewModal } from "@/components/resource/resource-preview-modal";

export function AdminOverviewPage() {
  const [previewResource, setPreviewResource] = useState<Resource | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => api<{ success: true; data: AdminStats }>("/admin/stats"),
  });

  const stats = data?.data;

  const cards = [
    { icon: Library, label: "Total resources", value: stats?.totalResources, href: "/admin/resources" },
    { icon: FolderOpen, label: "Categories", value: stats?.totalCategories, href: "/admin/categories" },
    { icon: Users, label: "Registered students", value: stats?.totalStudents, href: undefined },
    { icon: MousePointerClick, label: "Resource clicks", value: stats?.totalClicks, href: undefined },
    {
      icon: TrendingUp,
      label: "Top category",
      value: stats?.byCategory?.[0]?.category?.name ?? "—",
      href: "/admin/categories",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Overview</h1>
          <p className="mt-1 text-muted-foreground">A quick pulse of your resource hub.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/admin/categories">
              <Plus className="h-4 w-4" />
              New category
            </Link>
          </Button>
          <Button asChild>
            <Link to="/admin/resources?add=1">
              <Plus className="h-4 w-4" />
              Add resource
            </Link>
          </Button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card, index) => {
          const body = (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: index * 0.07 }}
              className="group rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <card.icon className="h-5 w-5" strokeWidth={1.8} />
                </div>
                {card.href ? (
                  <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                ) : null}
              </div>
              {isLoading || card.value === undefined ? (
                <Skeleton className="mt-4 h-8 w-20" />
              ) : (
                <p className="mt-3 truncate text-2xl font-semibold tracking-tight">{String(card.value)}</p>
              )}
              <p className="mt-1 text-sm text-muted-foreground">{card.label}</p>
            </motion.div>
          );
          return card.href ? (
            <Link key={card.label} to={card.href} className="block">
              {body}
            </Link>
          ) : (
            body
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <MousePointerClick className="h-4 w-4 text-primary" />
              Recent resource clicks
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/clicks">
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          <CardDescription>
            Signed-in visitors include their account details. Anonymous visitors are recorded without IP or device data.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stats?.recentClicks?.length ? (
            <ul className="divide-y">
              {stats.recentClicks.map((click) => (
                <li key={click._id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{click.resourceTitle}</p>
                    <p className="text-xs text-muted-foreground">
                      {click.userEmail
                        ? `${click.userName ?? "Account"} (${click.userEmail}) · ${click.userRole ?? "user"}`
                        : "Anonymous visitor"}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(click.clickedAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No resource clicks recorded yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Most-clicked resources</CardTitle>
          <CardDescription>Click totals for the top 20 resources.</CardDescription>
        </CardHeader>
        <CardContent>
          {stats?.clicksByResource?.length ? (
            <ul className="divide-y">
              {stats.clicksByResource.map((entry) => (
                <li key={entry.resourceId} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <span className="truncate text-sm">{entry.title}</span>
                  <Badge variant="secondary">{entry.clickCount}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No resources have been added yet.</p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recently added */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  Recently added
                </CardTitle>
                <CardDescription>The latest resources published to the hub</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/admin/resources">
                  View all
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-lg" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="mt-1.5 h-3 w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : stats?.recent && stats.recent.length > 0 ? (
              <ul className="space-y-3">
                {stats.recent.map((resource) => (
                  <li key={resource._id} className="flex items-center gap-3 rounded-xl border p-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Library className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{resource.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {resource.category?.name ?? "Uncategorized"} · {timeAgo(resource.createdAt)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (isDriveResource(resource)) {
                          setPreviewResource(resource);
                        } else {
                          void openResource(resource).catch((error: unknown) => {
                            toast.error("Could not open resource", {
                              description: error instanceof Error ? error.message : "Please try again.",
                            });
                          });
                        }
                      }}
                    >
                      {isDriveResource(resource) ? "Preview" : "Open link"}
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Library}
                title="No resources yet"
                description="Resources you add will appear here."
                action={
                  <Button asChild>
                    <Link to="/admin/resources?add=1">
                      <Plus className="h-4 w-4" />
                      Add your first resource
                    </Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>

        {/* Resources by category */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Resources by category
            </CardTitle>
            <CardDescription>Where most of your material lives</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-4 w-10" />
                  </div>
                ))}
              </div>
            ) : stats?.byCategory && stats.byCategory.length > 0 ? (
              <ul className="space-y-4">
                {stats.byCategory.map((entry) => {
                  const Icon = categoryIcon(entry.category?.icon);
                  const max = stats.byCategory[0]?.count || 1;
                  return (
                    <li key={entry.category?._id ?? Math.random()}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 font-medium">
                          <Icon className="h-4 w-4 text-primary" />
                          {entry.category?.name ?? "Deleted category"}
                        </span>
                        <Badge variant="secondary">{entry.count}</Badge>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary/70 transition-all"
                          style={{ width: `${Math.max(8, (entry.count / max) * 100)}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                icon={FolderOpen}
                title="Nothing to show"
                description="Category analytics appear once resources are added."
              />
            )}
          </CardContent>
        </Card>
      </div>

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
