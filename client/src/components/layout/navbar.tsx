import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X, LayoutDashboard, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { useAuth } from "@/hooks/useAuth";
import { cn, initials } from "@/lib/utils";

const links = [
  { to: "/", label: "Home" },
  { to: "/resources", label: "Resources" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const dashboardHref = isAdmin ? "/admin" : "/dashboard";

  return (
    <header className="sticky top-0 z-40 border-b glass">
      <nav className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        <Logo />

        {/* Desktop links */}
        <div className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) =>
                cn(
                  "relative px-4 py-2 text-sm font-medium transition-colors after:absolute after:inset-x-4 after:-bottom-[15px] after:h-0.5 after:rounded-full after:transition-colors",
                  isActive
                    ? "text-foreground after:bg-highlight"
                    : "text-muted-foreground after:bg-transparent hover:text-foreground",
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          {isAuthenticated ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="outline" size="sm" asChild>
                <Link to={dashboardHref}>
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              </Button>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {initials(user?.name ?? "U")}
              </div>
              <Button variant="ghost" size="icon" onClick={() => void logout()} aria-label="Log out">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
                <Link to="/login">Log in</Link>
              </Button>
              {/* Sign up stays visible on phones: it is the main conversion path. */}
              <Button size="sm" asChild className="h-9 px-4 text-sm">
                <Link to="/register">Sign up</Link>
              </Button>
            </>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </nav>

      {/* Mobile menu: CSS transform/opacity only, no height animation. */}
      {mobileOpen ? (
        <>
          <div className="fixed inset-0 top-14 z-30 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden />
          <div
            id="mobile-menu"
            className="absolute inset-x-0 top-full z-40 animate-menu-in border-b bg-background shadow-lg lg:hidden"
          >
            <div className="mx-auto max-w-7xl space-y-1 px-4 py-3">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === "/"}
                  className={({ isActive }) =>
                    cn(
                      "flex h-12 items-center rounded-lg px-3 text-base font-medium",
                      isActive ? "bg-accent text-foreground shadow-[inset_3px_0_0_hsl(var(--highlight))]" : "text-foreground active:bg-accent",
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <div className="flex items-center justify-between gap-3 border-t pt-3">
                <ThemeToggle />
                {isAuthenticated ? (
                  <div className="flex flex-1 gap-2">
                    <Button className="flex-1" asChild>
                      <Link to={dashboardHref}>
                        <LayoutDashboard className="h-4 w-4" />
                        Dashboard
                      </Link>
                    </Button>
                    <Button variant="outline" onClick={() => void logout()}>
                      <LogOut className="h-4 w-4" />
                      Log out
                    </Button>
                  </div>
                ) : (
                  <Button variant="outline" className="flex-1" asChild>
                    <Link to="/login">Log in</Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </header>
  );
}
