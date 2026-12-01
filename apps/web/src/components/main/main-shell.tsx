import * as React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  Briefcase,
  ChevronDown,
  Clock,
  FileText,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  PackageCheck,
  Phone,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import {
  buildWhatsAppLink,
  type CategoryDto,
  type CompanyIdentitySettings,
  type NavigationItemDto,
} from "@devashish/shared";
import { Badge, Button, EmptyState, Input } from "@/components/ui";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { useQuoteBasket } from "@/lib/quote-basket";

interface ShellData {
  configured: boolean;
  identity: CompanyIdentitySettings;
  mainNav: NavigationItemDto[];
  footerNav: NavigationItemDto[];
  categories: CategoryDto[];
}

export function MainB2BLayout() {
  const [shell, setShell] = React.useState<ShellData>({
    configured: false,
    identity: {},
    mainNav: [],
    footerNav: [],
    categories: [],
  });

  React.useEffect(() => {
    let active = true;
    apiFetch<ShellData>("/api/cms/shell")
      .then((res) => {
        if (active) setShell(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const footerLinks =
    shell.footerNav.length > 0 ? shell.footerNav : shell.mainNav;

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal overflow-x-clip">
      <MainHeader
        identity={shell.identity}
        navItems={shell.mainNav}
        categories={shell.categories}
      />
      <div className="flex-1">
        <Outlet context={shell} />
      </div>
      <MainFooter identity={shell.identity} navItems={footerLinks} />
      <QuoteDrawer whatsappNumber={shell.identity.whatsapp} />
    </div>
  );
}

function HouseCrest() {
  return (
    <svg viewBox="0 0 44 44" className="h-10 w-10 shrink-0" aria-hidden="true">
      <circle
        cx="22"
        cy="22"
        r="20"
        fill="#fdfcf9"
        stroke="#1e3a5f"
        strokeWidth="1.5"
      />
      <circle
        cx="22"
        cy="22"
        r="16.5"
        fill="none"
        stroke="#8c6d3f"
        strokeWidth="0.75"
        strokeDasharray="2 2"
      />
      <text
        x="22"
        y="16"
        textAnchor="middle"
        fontFamily="Georgia, serif"
        fontSize="7"
        fontWeight="700"
        fill="#991b1b"
      >
        Dev
      </text>
      <text
        x="22"
        y="27"
        textAnchor="middle"
        fontFamily="Georgia, serif"
        fontSize="8.5"
        fontWeight="700"
        letterSpacing="0.5"
        fill="#1e293b"
      >
        ASHISH
      </text>
      <line
        x1="10"
        y1="30"
        x2="34"
        y2="30"
        stroke="#991b1b"
        strokeWidth="1.2"
      />
    </svg>
  );
}

function MainHeader({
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
  const sessionUser = session?.user as
    | { name?: string | null; email?: string | null; role?: string | null }
    | undefined;
  const isAdminUser =
    sessionUser?.role === "admin" || sessionUser?.role === "super_admin";
  const [megaOpen, setMegaOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const brandName = identity.business_name ?? "Devashish Perfumery House";
  const topCategories = categories.filter((c) => !c.parentId);

  return (
    <>
      <div className="hidden sm:block border-b border-border-subtle bg-charcoal text-surface/85 text-[11px]">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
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
                to={isAdminUser ? "/admin" : "/consultancy/dashboard"}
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

      <header className="sticky top-0 z-40 h-[72px] border-b border-border-subtle bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="group flex items-center gap-2.5 text-charcoal shrink-0"
          >
            <HouseCrest />
            <span className="flex flex-col leading-none">
              <span className="font-serif text-base sm:text-[17px] xl:text-[19px] font-semibold tracking-tight text-charcoal transition-colors group-hover:text-champagne">
                {brandName}
              </span>
              {identity.established_year ? (
                <span className="hidden xl:block mt-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-champagne">
                  Est. {identity.established_year} &bull; Indore
                </span>
              ) : null}
            </span>
          </Link>

          <nav
            aria-label="Main B2B navigation"
            className="hidden lg:flex items-center gap-3.5 xl:gap-5"
          >
            {navItems.map((item) => {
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
                      <div className="mega-dropdown-enter absolute left-0 top-full w-[480px] rounded-lg border border-border-subtle bg-surface p-5 shadow-xl">
                        <div className="mb-3 flex items-center justify-between border-b border-border-subtle pb-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-champagne">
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
                  className="nav-link-animated whitespace-nowrap text-[13px] xl:text-sm font-medium text-charcoal hover:text-champagne data-[active=true]:text-champagne"
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              asChild
              variant="consultancy"
              size="sm"
              className="hidden sm:inline-flex"
            >
              <Link to="/consultancy">
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                <span className="hidden md:inline">Consultancy</span>
              </Link>
            </Button>

            {sessionUser ? (
              <>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="hidden sm:inline-flex"
                >
                  <Link to={isAdminUser ? "/admin" : "/consultancy/dashboard"}>
                    <ShieldCheck className="h-4 w-4 text-champagne" />
                    <span className="hidden md:inline">
                      {isAdminUser ? "Admin Panel" : "Partner Portal"}
                    </span>
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="hidden xl:inline-flex text-xs"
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
                  <Link to="/login">
                    <LogIn className="h-4 w-4 text-champagne" />
                    <span>Login</span>
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="primary"
                  size="sm"
                  className="hidden md:inline-flex"
                >
                  <Link to="/register">
                    <UserPlus className="h-4 w-4" />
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
            >
              <PackageCheck
                className="h-4 w-4 text-champagne"
                aria-hidden="true"
              />
              <span className="hidden xl:inline">Quote Basket</span>
              <span className="hidden sm:inline xl:hidden">Quote</span>
              <Badge variant="champagne">{quoteItems.length}</Badge>
            </Button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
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
            <div className="relative z-10 flex h-full w-80 max-w-full flex-col bg-surface p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-border-subtle pb-4">
                <span className="font-serif text-lg font-semibold">
                  {brandName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1 text-muted cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-4 flex-1 overflow-y-auto space-y-2">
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
              </div>
              <div className="border-t border-border-subtle pt-4 space-y-2">
                {sessionUser ? (
                  <>
                    <Button asChild variant="outline" className="w-full">
                      <Link
                        to={isAdminUser ? "/admin" : "/consultancy/dashboard"}
                        onClick={() => setMobileOpen(false)}
                      >
                        {isAdminUser
                          ? "Open Admin Panel"
                          : "Open Partner Portal"}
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
            </div>
          </div>
        ) : null}
      </header>
    </>
  );
}

function MainFooter({
  identity,
  navItems,
}: {
  identity: CompanyIdentitySettings;
  navItems: NavigationItemDto[];
}) {
  const brandName = identity.business_name ?? "Devashish Perfumery House";
  const whatsappHref = buildWhatsAppLink(identity.whatsapp);

  return (
    <>
      <footer className="border-t border-border-subtle bg-charcoal text-surface">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <h2 className="font-serif text-xl font-semibold text-surface">
                {brandName}
              </h2>
              {identity.founder ? (
                <p className="text-xs uppercase tracking-wider text-champagne-soft/80">
                  Est. {identity.established_year ?? ""} &middot;{" "}
                  {identity.founder}
                </p>
              ) : null}
              <p className="text-sm text-surface/75 leading-relaxed">
                Industrial fragrance manufacturing &amp; bulk aromatic compound
                supply.
              </p>
              <div className="pt-2 flex flex-wrap gap-3 text-xs">
                <Link
                  to="/consultancy"
                  className="font-semibold text-champagne-soft underline underline-offset-4 hover:text-surface"
                >
                  Vendor Directory &amp; Consultancy
                </Link>
                <Link
                  to="/login"
                  className="text-surface/75 hover:text-surface"
                >
                  Partner Login
                </Link>
                <Link
                  to="/admin"
                  className="text-surface/65 hover:text-surface"
                >
                  Admin CMS
                </Link>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-champagne-soft">
                Navigation
              </h3>
              <ul className="space-y-2 text-sm text-surface/80">
                {navItems.map((item) => (
                  <li key={item.id}>
                    <Link to={item.href} className="hover:text-champagne-soft">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-champagne-soft">
                Facilities (Indore, M.P.)
              </h3>
              <div className="space-y-2 text-xs text-surface/80">
                {identity.palda_address ? (
                  <p className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-champagne-soft mt-0.5" />
                    <span>
                      <strong className="text-surface">Palda:</strong>{" "}
                      {identity.palda_address}
                    </span>
                  </p>
                ) : null}
                {identity.machal_address ? (
                  <p className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-champagne-soft mt-0.5" />
                    <span>
                      <strong className="text-surface">Machal:</strong>{" "}
                      {identity.machal_address}
                    </span>
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-champagne-soft">
                Contact &amp; Hours
              </h3>
              <div className="space-y-2 text-xs text-surface/80">
                {identity.phone ? (
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-champagne-soft" />
                    {identity.phone}
                  </p>
                ) : null}
                {identity.primary_email ? (
                  <p className="flex items-center gap-2 break-all">
                    <Mail className="h-4 w-4 text-champagne-soft" />
                    {identity.primary_email}
                  </p>
                ) : null}
                {identity.working_hours ? (
                  <p className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-champagne-soft" />
                    {identity.working_hours}
                  </p>
                ) : null}
                {identity.bank_account_number ? (
                  <div className="mt-3 rounded border border-surface/15 bg-surface/5 p-3 space-y-1">
                    <p className="font-semibold text-champagne-soft">
                      {identity.bank_name}
                    </p>
                    <p className="font-mono">
                      A/C: {identity.bank_account_number} &bull; IFSC:{" "}
                      {identity.bank_ifsc}
                    </p>
                    {identity.upi_number ? (
                      <p className="text-surface/75">
                        Paytm / GPay / PhonePe: {identity.upi_number}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
          <div className="mt-10 border-t border-surface/15 pt-6 flex flex-col gap-2 text-xs text-surface/65 sm:flex-row sm:justify-between">
            <p>
              &copy; {new Date().getFullYear()} {brandName}, Indore (M.P.). All
              rights reserved.
            </p>
            <p>Industrial Fragrance Manufacturing Since 2002</p>
          </div>
        </div>
      </footer>

      {whatsappHref ? (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-champagne px-4 py-3 text-xs font-semibold text-surface shadow-lg hover:bg-champagne-hover transition-colors"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">WhatsApp B2B Desk</span>
        </a>
      ) : null}
    </>
  );
}

function QuoteDrawer({ whatsappNumber }: { whatsappNumber?: string | null }) {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    removeItem,
    updateItemQuantity,
    clearBasket,
  } = useQuoteBasket();

  if (!isDrawerOpen) return null;

  const whatsappUrl = buildWhatsAppLink(whatsappNumber, {
    items: items.map((i) => ({
      name: i.name,
      sku: i.sku,
      moq: i.moq,
      quantity: i.quantity,
    })),
  });

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
    >
      <div className="fixed inset-0 bg-charcoal/50" onClick={closeDrawer} />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border-subtle bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-5 w-5 text-champagne" />
            <h2 className="font-serif text-xl font-semibold">
              B2B Quote Basket
            </h2>
            <Badge variant="champagne">{items.length}</Badge>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close drawer"
            className="p-1 text-muted cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <EmptyState
              title="Your Quote Basket is empty"
              description="Add industrial fragrance formulations from the catalogue to request a consolidated B2B quotation."
              action={
                <Button
                  asChild
                  variant="primary"
                  size="sm"
                  onClick={closeDrawer}
                >
                  <Link to="/products">Browse Catalogue</Link>
                </Button>
              }
            />
          ) : (
            items.map((item) => (
              <div
                key={item.productId}
                className="rounded-lg border border-border-subtle bg-ivory p-4 space-y-2"
              >
                <div className="flex justify-between gap-2">
                  <div>
                    <p className="font-serif font-semibold">{item.name}</p>
                    <p className="font-mono text-xs text-muted">
                      SKU: {item.sku} {item.moq ? `| MOQ: ${item.moq}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="text-muted hover:text-locked cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <Input
                  value={item.quantity}
                  onChange={(e) =>
                    updateItemQuantity(item.productId, e.target.value)
                  }
                  className="h-8 text-xs"
                />
              </div>
            ))
          )}
        </div>

        {items.length > 0 ? (
          <div className="border-t border-border-subtle bg-champagne-soft/40 p-6 space-y-3">
            <Button
              asChild
              variant="primary"
              className="w-full"
              onClick={closeDrawer}
            >
              <Link to="/enquiry">
                <FileText className="h-4 w-4" />
                Request Formal Bulk Quotation
              </Link>
            </Button>
            {whatsappUrl ? (
              <Button asChild variant="outline" className="w-full">
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" />
                  Send Basket on WhatsApp
                </a>
              </Button>
            ) : null}
            <button
              type="button"
              onClick={clearBasket}
              className="w-full text-xs text-muted hover:text-locked cursor-pointer"
            >
              Clear Quote Basket
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
