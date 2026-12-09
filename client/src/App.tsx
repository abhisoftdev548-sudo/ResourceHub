import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/hooks/useTheme";
import { MarketingShell } from "@/components/layout/marketing-shell";
import { AuthGuard, DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminShell } from "@/components/layout/admin-shell";
import { PageLoader } from "@/components/ui/spinner";
import { ResourceActionsProvider } from "@/components/resource/resource-actions";
import { ScrollToTop } from "@/components/layout/scroll-to-top";
import { LandingPage } from "@/pages/LandingPage";
import { ResourcesPage } from "@/pages/ResourcesPage";
import { AboutPage } from "@/pages/AboutPage";
import { ContactPage } from "@/pages/ContactPage";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { StudentDashboardPage } from "@/pages/student/StudentDashboardPage";
import { CategoryViewPage } from "@/pages/student/CategoryViewPage";

// Admin screens are lazy-loaded — they're only needed for administrators.
const AdminOverviewPage = lazy(() =>
  import("@/pages/admin/AdminOverviewPage").then((m) => ({ default: m.AdminOverviewPage })),
);
const AdminResourcesPage = lazy(() =>
  import("@/pages/admin/AdminResourcesPage").then((m) => ({ default: m.AdminResourcesPage })),
);
const AdminCategoriesPage = lazy(() =>
  import("@/pages/admin/AdminCategoriesPage").then((m) => ({ default: m.AdminCategoriesPage })),
);
const AdminSettingsPage = lazy(() =>
  import("@/pages/admin/AdminSettingsPage").then((m) => ({ default: m.AdminSettingsPage })),
);
const AdminClicksPage = lazy(() =>
  import("@/pages/admin/AdminClicksPage").then((m) => ({ default: m.AdminClicksPage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollToTop />
            <ResourceActionsProvider>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Public site */}
                <Route element={<MarketingShell />}>
                  <Route index element={<LandingPage />} />
                  <Route path="resources" element={<ResourcesPage />} />
                  <Route path="about" element={<AboutPage />} />
                  <Route path="contact" element={<ContactPage />} />
                </Route>

                {/* Auth */}
                <Route path="login" element={<LoginPage />} />
                <Route path="register" element={<RegisterPage />} />

                {/* Student area */}
                <Route element={<DashboardShell />}>
                  <Route path="dashboard" element={<StudentDashboardPage />} />
                  <Route path="categories/:slug" element={<CategoryViewPage />} />
                </Route>

                {/* Admin area — protected + lazy-loaded */}
                <Route element={<AuthGuard requireAdmin />}>
                  <Route path="admin" element={<AdminShell />}>
                    <Route index element={<AdminOverviewPage />} />
                    <Route path="resources" element={<AdminResourcesPage />} />
                    <Route path="categories" element={<AdminCategoriesPage />} />
                    <Route path="clicks" element={<AdminClicksPage />} />
                    <Route path="settings" element={<AdminSettingsPage />} />
                  </Route>
                </Route>

                {/* Fallbacks */}
                <Route path="home" element={<Navigate to="/" replace />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
            </ResourceActionsProvider>
          </BrowserRouter>
          <Toaster position="top-center" closeButton />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
