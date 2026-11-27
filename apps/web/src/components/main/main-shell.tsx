import * as React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  ChevronDown,
  Clock,
  FileText,
  FlaskConical,
  GraduationCap,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  PackageCheck,
  Phone,
  Trash2,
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
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal">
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
  const [megaOpen, setMegaOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const brandName = identity.business_name ?? "Devashish Perfumery House";
  const topCategories = categories.filter((c) => !c.parentId);

  return (
    <header className="sticky top-0 z-40 h-[72px] border-b border-border-subtle bg-surface/95 backdrop-blur-md shadow-2xs">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group flex items-center gap-2.5 text-charcoal shrink-0"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-champagne text-surface transition-transform duration-200 group-hover:scale-105">
            <FlaskConical className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-serif text-lg font-semibold tracking-tight text-charcoal transition-colors group-hover:text-champagne">
              {brandName}
            </span>
            {identity.established_year ? (
              <span className="text-[11px] uppercase tracking-widest text-champagne">
                Est. {identity.established_year}
              </span>
            ) : null}
          </span>
        </Link>

        <nav
          aria-label="Main B2B navigation"
          className="hidden lg:flex items-center gap-4 xl:gap-6"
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
                className="nav-link-animated whitespace-nowrap text-sm font-medium text-charcoal hover:text-champagne data-[active=true]:text-champagne"
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            asChild
            variant="consultancy"
            size="sm"
            className="hidden sm:inline-flex"
          >
            <Link to="/consultancy">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              Consultancy
            </Link>
          </Button>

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
            <span className="hidden sm:inline">Quote Basket</span>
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
              <Button asChild variant="consultancy" className="w-full">
                <Link to="/consultancy" onClick={() => setMobileOpen(false)}>
                  Agarbatti Consultancy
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
                  Agarbatti Consultancy Portal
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
          <div className="mt-10 border-t border-surface/15 pt-6 flex flex-col gap-2 text-xs text-surface/60 sm:flex-row sm:justify-between">
            <p>
              &copy; {new Date().getFullYear()} {brandName}.
            </p>
            <p>Cloudflare Pages + Workers + Neon + Prisma</p>
          </div>
        </div>
      </footer>

      {whatsappHref ? (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-champagne px-4 py-3 text-xs font-semibold text-surface shadow-lg hover:bg-champagne-hover"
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
