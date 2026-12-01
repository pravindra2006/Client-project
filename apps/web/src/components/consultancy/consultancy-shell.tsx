import * as React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowLeft, Briefcase, LogOut, Menu, X } from "lucide-react";
import type {
  CompanyIdentitySettings,
  ConsultancyConfigSettings,
  NavigationItemDto,
} from "@devashish/shared";
import { Button } from "@/components/ui";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

export function ConsultancyLayout() {
  const location = useLocation();
  const { data: session } = authClient.useSession();
  const sessionUser = session?.user as
    | { name?: string | null; email?: string | null; role?: string | null }
    | undefined;
  const isAdmin =
    sessionUser?.role === "admin" || sessionUser?.role === "super_admin";
  const [identity, setIdentity] = React.useState<CompanyIdentitySettings>({});
  const [config, setConfig] = React.useState<ConsultancyConfigSettings>({});
  const [navItems, setNavItems] = React.useState<NavigationItemDto[]>([]);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    apiFetch<{
      identity: CompanyIdentitySettings;
      consultancyConfig?: ConsultancyConfigSettings;
      consultancyNav: NavigationItemDto[];
    }>("/api/cms/shell")
      .then((res) => {
        setIdentity(res.data.identity);
        setConfig(res.data.consultancyConfig ?? {});
        setNavItems(res.data.consultancyNav);
      })
      .catch(() => {});
  }, []);

  const brandName = identity.business_name ?? "Devashish Perfumery House";
  const portalTitle = config.brandTitle ?? "Vendor Directory";
  const backLabel = config.backToStoreLabel ?? "B2B Site";
  const loginLabel = config.headerLoginLabel ?? "Login";
  const plansLabel = config.headerPlansLabel ?? "Plans";
  const footerTitle = config.footerTitle ?? "Vendor Directory & Consultancy";

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal overflow-x-clip">
      <header className="sticky top-0 z-40 h-[72px] border-b border-indigo/15 bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            to="/consultancy"
            className="group flex items-center gap-2.5 text-charcoal min-w-0"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-indigo text-surface transition-transform duration-200 group-hover:scale-105">
              <Briefcase className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-none min-w-0">
              <span className="font-serif text-base sm:text-lg font-semibold truncate transition-colors group-hover:text-indigo">
                {portalTitle}
              </span>
              <span className="hidden sm:block text-[11px] uppercase tracking-wider text-indigo truncate">
                {config.brandSubtitle || brandName}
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

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/"
              className="nav-link-animated hidden md:inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-charcoal"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {backLabel}
            </Link>
            {sessionUser ? (
              <>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="hidden sm:inline-flex"
                >
                  <Link to={isAdmin ? "/admin" : "/consultancy/dashboard"}>
                    {isAdmin ? "Admin Panel" : "Partner Portal"}
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="hidden md:inline-flex"
                  onClick={() => authClient.signOut()}
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="hidden sm:inline-flex"
                >
                  <Link to="/consultancy/login">{loginLabel}</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="hidden md:inline-flex"
                >
                  <Link to="/consultancy/register">Sign Up</Link>
                </Button>
              </>
            )}
            <Button asChild variant="consultancy" size="sm">
              <Link to="/consultancy/packages">{plansLabel}</Link>
            </Button>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open directory menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border-strong text-charcoal lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <div
            className="fixed inset-0 z-50 flex justify-end lg:hidden"
            role="dialog"
            aria-modal="true"
          >
            <div
              className="fixed inset-0 bg-charcoal/50"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 flex h-full w-72 max-w-full flex-col bg-surface p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-border-subtle pb-4">
                <span className="font-serif text-lg font-semibold">
                  Vendor Directory
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="p-1 text-muted cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 flex-1 space-y-2">
                {navItems.map((item) => (
                  <Link
                    key={item.id}
                    to={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-md px-3 py-2 text-sm font-medium text-charcoal hover:bg-champagne-soft"
                  >
                    {item.label}
                  </Link>
                ))}
                {sessionUser ? (
                  <>
                    <Link
                      to={isAdmin ? "/admin" : "/consultancy/dashboard"}
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-md px-3 py-2 text-sm font-medium text-indigo hover:bg-champagne-soft"
                    >
                      {isAdmin ? "Open Admin Panel" : "Open Partner Portal"}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        void authClient.signOut();
                      }}
                      className="block w-full text-left rounded-md px-3 py-2 text-sm font-medium text-charcoal hover:bg-champagne-soft cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/consultancy/login"
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-md px-3 py-2 text-sm font-medium text-indigo hover:bg-champagne-soft"
                    >
                      Partner Login
                    </Link>
                    <Link
                      to="/consultancy/register"
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-md px-3 py-2 text-sm font-medium text-indigo hover:bg-champagne-soft"
                    >
                      Create Business Account (Sign Up)
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </header>

      <div className="flex-1 min-w-0">
        <Outlet context={{ consultancyConfig: config, identity }} />
      </div>

      <footer className="border-t border-indigo/15 bg-indigo text-surface">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-surface/80">
          <p className="font-serif text-base font-semibold text-surface">
            {footerTitle} — {brandName}
          </p>
          <div className="flex flex-wrap gap-4">
            {navItems.map((item) => (
              <Link key={item.id} to={item.href} className="hover:text-surface">
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
