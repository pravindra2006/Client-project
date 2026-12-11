import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Briefcase,
  ChevronDown,
  LogIn,
  LogOut,
  Menu,
  PackageCheck,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import type {
  CategoryDto,
  CompanyIdentitySettings,
  NavigationItemDto,
} from "@devashish/shared";
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui";
import { authClient, isAdminRole, type SessionUser } from "@/lib/auth";
import { useQuoteBasket } from "@/lib/state";
import { HouseCrest } from "./HouseCrest";

export function MainHeader({
  identity,
  navItems,
  categories,
}: {
  identity: CompanyIdentitySettings;
  navItems: NavigationItemDto[];
  categories: CategoryDto[];
}) {
  const location = useLocation();
  const { items: quoteItems, openDrawer } = useQuoteBasket();
  const { data: session } = authClient.useSession();
  const sessionUser = session?.user as SessionUser | undefined;
  const isAdminUser = isAdminRole(sessionUser?.role);
  const [megaOpen, setMegaOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    if (!megaOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMegaOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [megaOpen]);

  // "Industries" is intentionally kept out of the navbar.
  const headerNavItems = navItems.filter(
    (item) => item.href.replace(/\/+$/, "") !== "/industries",
  );
  const brandName = identity.business_name ?? "Devashish Perfumery House";
  const topCategories = categories.filter((c) => !c.parentId);
  const portalHref = isAdminUser ? "/admin" : "/consultancy/dashboard";
  const portalLabel = isAdminUser ? "Admin Panel" : "Partner Portal";

  return (
    <>
      <div className="hidden sm:block border-b border-border-subtle bg-charcoal text-surface/85 text-xs">
        <div className="section-container flex h-8 items-center justify-between">
          <p className="tracking-wide truncate">
            Palda &amp; Machal Units, Indore (M.P.) &nbsp;&bull;&nbsp; MOQ 5 Kg
            (Advance Billing) &nbsp;&bull;&nbsp; Desk:{" "}
            <span className="text-surface font-medium">
              {identity.phone ?? "+91 75668 06680"}
            </span>
          </p>
          <div className="flex items-center gap-4 shrink-0">
            <Link
              to="/products?view=ratelist"
              className="hover:text-surface transition-colors"
            >
              107-SKU Rate List
            </Link>
            <span aria-hidden="true" className="text-surface/30">
              |
            </span>
            <Link
              to="/contact#bank-details"
              className="hover:text-surface transition-colors"
            >
              HDFC Bank Details
            </Link>
            <span aria-hidden="true" className="text-surface/30">
              |
            </span>
            {sessionUser ? (
              <Link
                to={portalHref}
                className="font-semibold text-champagne-soft hover:text-surface transition-colors"
              >
                {sessionUser.name || sessionUser.email}
              </Link>
            ) : (
              <Link
                to="/login"
                className="hover:text-surface transition-colors"
              >
                Partner Login
              </Link>
            )}
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 h-18 border-b border-border-subtle bg-surface/95 backdrop-blur-md">
        <div className="section-container flex h-full items-center justify-between gap-3">
          <Link
            to="/"
            className="group flex min-w-0 items-center gap-2.5 text-charcoal"
          >
            <HouseCrest />
            <span className="flex min-w-0 flex-col leading-none">
              <span className="truncate text-base sm:text-lg font-bold whitespace-nowrap tracking-tight text-charcoal transition-colors group-hover:text-champagne">
                {brandName}
              </span>
              {identity.established_year ? (
                <span className="hidden 2xl:block mt-0.5 text-xs font-medium uppercase tracking-wide text-champagne">
                  Est. {identity.established_year} &bull; Indore
                </span>
              ) : null}
            </span>
          </Link>

          <nav
            aria-label="Main B2B navigation"
            className="hidden lg:flex items-center gap-3 xl:gap-4 2xl:gap-5"
          >
            {headerNavItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(item.href);

              if (item.href === "/products" && topCategories.length > 0) {
                return (
                  <div
                    key={item.id}
                    className="relative"
                    onMouseEnter={() => setMegaOpen(true)}
                    onMouseLeave={() => setMegaOpen(false)}
                  >
                    <button
                      type="button"
                      aria-expanded={megaOpen}
                      aria-controls="products-mega-menu"
                      data-active={isActive}
                      onClick={() => setMegaOpen((p) => !p)}
                      className="nav-link-animated whitespace-nowrap text-sm font-medium text-charcoal hover:text-champagne data-[active=true]:text-champagne cursor-pointer"
                    >
                      {item.label}
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${megaOpen ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </button>
                    {megaOpen ? (
                      <div
                        id="products-mega-menu"
                        className="mega-dropdown-enter absolute left-0 top-full w-[480px] rounded-lg border border-border-subtle bg-surface p-5 shadow-xl"
                      >
                        <div className="mb-3 flex items-center justify-between border-b border-border-subtle pb-2">
                          <span className="text-xs font-semibold uppercase tracking-wide text-champagne">
                            Industrial Fragrance Categories
                          </span>
                          <Link
                            to="/products"
                            onClick={() => setMegaOpen(false)}
                            className="text-xs font-semibold text-charcoal hover:text-champagne transition-colors"
                          >
                            Full Rate List &rarr;
                          </Link>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          {topCategories.map((cat) => (
                            <Link
                              key={cat.id}
                              to={`/products?category=${encodeURIComponent(cat.slug)}`}
                              onClick={() => setMegaOpen(false)}
                              className="rounded-md border border-transparent p-2.5 transition-all duration-150 hover:border-border-subtle hover:bg-champagne-soft hover:translate-x-0.5"
                            >
                              <p className="text-sm font-semibold text-charcoal">
                                {cat.name}
                              </p>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              }

              return (
                <Link
                  key={item.id}
                  to={item.href}
                  data-active={isActive}
                  className="nav-link-animated whitespace-nowrap text-sm font-medium text-charcoal hover:text-champagne data-[active=true]:text-champagne"
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Button
              asChild
              variant="consultancy"
              size="sm"
              className="hidden sm:inline-flex"
            >
              <Link to="/consultancy">
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                <span className="hidden xl:inline">Consultancy</span>
              </Link>
            </Button>

            {sessionUser ? (
              <>
                <Link
                  to={portalHref}
                  className="inline-flex sm:hidden items-center gap-1.5 rounded-full border border-border-subtle bg-champagne-soft/60 px-2.5 py-1 text-xs font-semibold text-charcoal max-w-[8.5rem]"
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-success"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {sessionUser.name || sessionUser.email}
                  </span>
                </Link>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="hidden sm:inline-flex max-w-[13rem]"
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full bg-success"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {sessionUser.name || sessionUser.email}
                      </span>
                      <ChevronDown
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel className="space-y-0.5">
                      <p className="font-semibold">
                        {sessionUser.name || "Signed in"}
                      </p>
                      {sessionUser.email ? (
                        <p className="text-xs font-normal text-muted">
                          {sessionUser.email}
                        </p>
                      ) : null}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link to={portalHref}>
                        <ShieldCheck
                          className="h-4 w-4 text-champagne"
                          aria-hidden="true"
                        />
                        {portalLabel}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => void authClient.signOut()}
                    >
                      <LogOut
                        className="h-4 w-4 text-muted"
                        aria-hidden="true"
                      />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="hidden sm:inline-flex lg:hidden 2xl:inline-flex"
                >
                  <Link to="/login">
                    <LogIn
                      className="h-4 w-4 text-champagne"
                      aria-hidden="true"
                    />
                    <span>Login</span>
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="primary"
                  size="sm"
                  className="hidden xl:inline-flex"
                >
                  <Link to="/register">
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Sign Up</span>
                  </Link>
                </Button>
              </>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={openDrawer}
              aria-label={`Open Quote Basket (${quoteItems.length} items)`}
              className="h-10 sm:h-9"
            >
              <PackageCheck
                className="h-4 w-4 text-champagne"
                aria-hidden="true"
              />
              <span className="hidden 2xl:inline">Quote Basket</span>
              <span className="hidden sm:inline lg:hidden">Quote</span>
              <Badge variant="champagne">{quoteItems.length}</Badge>
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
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
              <SheetTitle className="text-lg">{brandName}</SheetTitle>
              <SheetClose asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Close navigation menu"
                  className="h-10 w-10 text-muted"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </Button>
              </SheetClose>
            </div>
            <div className="mt-4 flex-1 overflow-y-auto space-y-1">
              {headerNavItems.map((item) => (
                <Link
                  key={item.id}
                  to={item.href}
                  onClick={() => setMobileOpen(false)}
                  data-active={
                    item.href === "/"
                      ? location.pathname === "/"
                      : location.pathname.startsWith(item.href)
                  }
                  className="flex min-h-11 items-center rounded-md px-3 py-2.5 text-[15px] font-medium text-charcoal hover:bg-champagne-soft data-[active=true]:bg-champagne-soft data-[active=true]:text-champagne"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="border-t border-border-subtle pt-4 space-y-2">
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
                  <Button asChild variant="outline" className="w-full">
                    <Link to={portalHref} onClick={() => setMobileOpen(false)}>
                      Open {portalLabel}
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full"
                    onClick={() => {
                      setMobileOpen(false);
                      void authClient.signOut();
                    }}
                  >
                    Sign Out
                  </Button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button asChild variant="outline" className="w-full">
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      Login
                    </Link>
                  </Button>
                  <Button asChild variant="primary" className="w-full">
                    <Link to="/register" onClick={() => setMobileOpen(false)}>
                      Sign Up
                    </Link>
                  </Button>
                </div>
              )}
              <Button asChild variant="consultancy" className="w-full">
                <Link to="/consultancy" onClick={() => setMobileOpen(false)}>
                  Vendor Directory &amp; Consultancy
                </Link>
              </Button>
              <Button asChild variant="primary" className="w-full">
                <Link to="/enquiry" onClick={() => setMobileOpen(false)}>
                  Request Bulk Quote
                </Link>
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </header>
    </>
  );
}
