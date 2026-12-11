import * as React from "react";
import { Link, Outlet, useLocation, useSearchParams } from "react-router-dom";
import { ArrowLeft, Briefcase, LogOut, Menu, X } from "lucide-react";
import type {
  CompanyIdentitySettings,
  ConsultancyConfigSettings,
  NavigationItemDto,
} from "@devashish/shared";
import {
  Alert,
  Button,
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui";
import { DEFAULT_CONSULTANCY_NAV, fetchCmsShellWithRetry } from "@/api/cms";
import { authClient, isAdminRole, type SessionUser } from "@/lib/auth";

export function ConsultancyLayout() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: session } = authClient.useSession();
  const sessionUser = session?.user as SessionUser | undefined;
  const isAdmin = isAdminRole(sessionUser?.role);
  const [identity, setIdentity] = React.useState<CompanyIdentitySettings>({});
  const [config, setConfig] = React.useState<ConsultancyConfigSettings>({});
  const [navItems, setNavItems] = React.useState<NavigationItemDto[]>(
    DEFAULT_CONSULTANCY_NAV,
  );
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [welcomeDismissed, setWelcomeDismissed] = React.useState(false);
  const showWelcome =
    !welcomeDismissed &&
    searchParams.get("welcome") === "1" &&
    Boolean(sessionUser);

  React.useEffect(() => {
    let active = true;
    fetchCmsShellWithRetry()
      .then((data) => {
        if (!active) return;
        setIdentity(data.identity);
        setConfig(data.consultancyConfig ?? {});
        setNavItems(
          data.consultancyNav?.length
            ? data.consultancyNav
            : DEFAULT_CONSULTANCY_NAV,
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const brandName = identity.business_name ?? "Devashish Perfumery House";
  const portalTitle = config.brandTitle ?? "Vendor Directory";
  const backLabel = config.backToStoreLabel?.trim() || "Main Site";
  const loginLabel = config.headerLoginLabel ?? "Login";
  const plansLabel = config.headerPlansLabel ?? "Plans";
  const footerTitle = config.footerTitle ?? "Vendor Directory & Consultancy";
  const portalHref = isAdmin ? "/admin" : "/consultancy/dashboard";
  const portalLabel = isAdmin ? "Admin Panel" : "Partner Portal";

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal overflow-x-clip">
      <header className="sticky top-0 z-40 h-18 border-b border-indigo/15 bg-surface/95 backdrop-blur-md">
        <div className="section-container flex h-full items-center justify-between gap-3">
          <Link
            to="/consultancy"
            className="group flex items-center gap-2.5 text-charcoal min-w-0"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo to-indigo-deep text-surface shadow-md shadow-indigo/25 transition-transform duration-200 group-hover:scale-105">
              <Briefcase className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-none min-w-0">
              <span className="text-base sm:text-lg font-semibold truncate transition-colors group-hover:text-indigo">
                {portalTitle}
              </span>
              <span className="hidden sm:block text-xs uppercase tracking-wide text-indigo truncate">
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

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-champagne/50 bg-champagne-soft/60 text-charcoal hover:bg-champagne hover:text-surface hover:border-champagne h-10 w-10 px-0 sm:h-9 sm:w-auto sm:px-3.5"
            >
              <Link to="/" aria-label={`Back to ${backLabel}`}>
                <ArrowLeft
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">{backLabel}</span>
              </Link>
            </Button>
            {sessionUser ? (
              <>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="hidden sm:inline-flex max-w-[12rem]"
                  title={`Signed in as ${sessionUser.email ?? sessionUser.name ?? ""}`}
                >
                  <Link to={portalHref} className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-success"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {sessionUser.name || sessionUser.email}
                    </span>
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="hidden md:inline-flex"
                  onClick={() => authClient.signOut()}
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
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
            <Button
              asChild
              variant="consultancy"
              size="sm"
              className="h-10 sm:h-9"
            >
              <Link to="/consultancy/packages">{plansLabel}</Link>
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setMobileOpen(true)}
              aria-label="Open directory menu"
              className="h-10 w-10 sm:h-9 sm:w-9 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side="right"
            className="w-[min(20rem,88vw)] max-w-full p-5 sm:p-6 lg:hidden"
            aria-describedby={undefined}
          >
            <div className="flex items-center justify-between border-b border-border-subtle pb-4">
              <SheetTitle className="text-lg">Vendor Directory</SheetTitle>
              <SheetClose asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Close menu"
                  className="h-10 w-10 text-muted"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </Button>
              </SheetClose>
            </div>
            <div className="mt-4 flex-1 overflow-y-auto space-y-2">
              {navItems.map((item) => (
                <Link
                  key={item.id}
                  to={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center rounded-md px-3 py-2.5 text-[15px] font-medium text-charcoal hover:bg-champagne-soft"
                >
                  {item.label}
                </Link>
              ))}
              {sessionUser ? (
                <>
                  <div className="flex items-center gap-2 rounded-md border border-border-subtle bg-champagne-soft/40 px-3 py-2 text-xs">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-success"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-charcoal truncate">
                        {sessionUser.name || "Signed in"}
                      </p>
                      {sessionUser.email ? (
                        <p className="text-muted truncate">
                          {sessionUser.email}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <Link
                    to={portalHref}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-md px-3 py-2 text-sm font-medium text-indigo hover:bg-champagne-soft"
                  >
                    Open {portalLabel}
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
            <div className="border-t border-border-subtle pt-4 space-y-2">
              <Button asChild variant="primary" className="w-full">
                <Link to="/" onClick={() => setMobileOpen(false)}>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back to {backLabel}
                </Link>
              </Button>
              <Button asChild variant="consultancy" className="w-full">
                <Link
                  to="/consultancy/packages"
                  onClick={() => setMobileOpen(false)}
                >
                  {plansLabel}
                </Link>
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </header>

      <div className="flex-1 min-w-0">
        {showWelcome && sessionUser ? (
          <div className="section-container pt-4">
            <Alert variant="success">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2">
                  <span>
                    Login successful! Signed in as{" "}
                    <strong>{sessionUser.name || sessionUser.email}</strong>
                    {sessionUser.email ? ` (${sessionUser.email})` : ""}.
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setWelcomeDismissed(true);
                    const next = new URLSearchParams(searchParams);
                    next.delete("welcome");
                    setSearchParams(next, { replace: true });
                  }}
                  className="text-xs font-semibold underline cursor-pointer shrink-0"
                >
                  Dismiss
                </button>
              </div>
            </Alert>
          </div>
        ) : null}
        <React.Suspense
          fallback={
            <div
              className="section-container min-h-screen py-12"
              aria-busy="true"
            />
          }
        >
          <Outlet context={{ consultancyConfig: config, identity }} />
        </React.Suspense>
      </div>

      <footer className="hero-indigo text-surface">
        <div className="section-container grid grid-cols-1 gap-8 py-12 md:grid-cols-12">
          <div className="space-y-3 md:col-span-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-surface">
                <Briefcase className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-xl font-semibold text-surface">
                {footerTitle}
              </p>
            </div>
            <p className="max-w-md text-sm text-surface/65 leading-relaxed">
              Verified suppliers, expert consultancy and everything you need to
              launch or scale your fragrance business — by {brandName}.
            </p>
          </div>
          <div className="space-y-3 md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-surface/45">
              Explore
            </p>
            <ul className="space-y-2 text-sm">
              {navItems.map((item) => (
                <li key={item.id}>
                  <Link
                    to={item.href}
                    className="text-surface/75 transition-colors hover:text-surface"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3 md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-surface/45">
              Account
            </p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  to="/consultancy/packages"
                  className="text-surface/75 transition-colors hover:text-surface"
                >
                  {plansLabel}
                </Link>
              </li>
              <li>
                <Link
                  to={sessionUser ? portalHref : "/consultancy/login"}
                  className="text-surface/75 transition-colors hover:text-surface"
                >
                  {sessionUser ? portalLabel : loginLabel}
                </Link>
              </li>
              <li>
                <Link
                  to="/"
                  className="inline-flex items-center gap-1 text-surface/75 transition-colors hover:text-surface"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  {backLabel}
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="section-container py-5 text-xs text-surface/50">
            © {new Date().getFullYear()} {brandName}. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
