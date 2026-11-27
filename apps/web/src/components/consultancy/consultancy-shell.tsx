import * as React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowLeft, GraduationCap } from "lucide-react";
import type {
  CompanyIdentitySettings,
  NavigationItemDto,
} from "@devashish/shared";
import { Button } from "@/components/ui";
import { apiFetch } from "@/lib/api";

export function ConsultancyLayout() {
  const location = useLocation();
  const [identity, setIdentity] = React.useState<CompanyIdentitySettings>({});
  const [navItems, setNavItems] = React.useState<NavigationItemDto[]>([]);

  React.useEffect(() => {
    apiFetch<{
      identity: CompanyIdentitySettings;
      consultancyNav: NavigationItemDto[];
    }>("/api/cms/shell")
      .then((res) => {
        setIdentity(res.data.identity);
        setNavItems(res.data.consultancyNav);
      })
      .catch(() => {});
  }, []);

  const brandName = identity.business_name ?? "Devashish Perfumery House";

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal">
      <header className="sticky top-0 z-40 h-[72px] border-b border-indigo/15 bg-surface/95 backdrop-blur-md shadow-2xs">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/consultancy"
            className="group flex items-center gap-2.5 text-charcoal shrink-0"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-indigo text-surface transition-transform duration-200 group-hover:scale-105">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-serif text-lg font-semibold transition-colors group-hover:text-indigo">
                Vendor Directory
              </span>
              <span className="text-[11px] uppercase tracking-wider text-indigo">
                {brandName}
              </span>
            </span>
          </Link>

          <nav
            aria-label="Consultancy navigation"
            className="hidden lg:flex items-center gap-6"
          >
            {navItems.map((item) => {
              const isActive =
                item.href === "/consultancy"
                  ? location.pathname === "/consultancy"
                  : item.href === "/"
                    ? false
                    : location.pathname.startsWith(item.href);
              return (
                <Link
                  key={item.id}
                  to={item.href}
                  data-active={isActive}
                  className="nav-link-animated whitespace-nowrap text-sm font-medium text-charcoal hover:text-indigo data-[active=true]:text-indigo"
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/"
              className="nav-link-animated hidden md:inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-charcoal"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              B2B Site
            </Link>
            <Button asChild variant="outline" size="sm">
              <Link to="/consultancy/login">Student Login</Link>
            </Button>
            <Button asChild variant="consultancy" size="sm">
              <Link to="/consultancy/packages">Packages</Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1">
        <Outlet />
      </div>

      <footer className="border-t border-indigo/15 bg-indigo text-surface">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-surface/80">
          <p className="font-serif text-base font-semibold text-surface">
            Agarbatti Business Consultancy — {brandName}
          </p>
          <div className="flex flex-wrap gap-4">
            <Link to="/consultancy/packages" className="hover:text-surface">
              Packages
            </Link>
            <Link to="/consultancy/dashboard" className="hover:text-surface">
              Student Portal
            </Link>
            <Link to="/" className="hover:text-surface">
              B2B Website
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
