import * as React from "react";
import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  BookOpenCheck,
  ChevronRight,
  CreditCard,
  ExternalLink,
  FileEdit,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Sparkles,
  Users,
  X,
  TicketPercent,
} from "lucide-react";
import {
  Button,
  CardSkeletonGrid,
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui";
import { fetchAdminOverview } from "@/api/admin";
import { ApiClientError } from "@/lib/api";
import { authClient } from "@/lib/auth";
import { cn } from "@/lib/utils";

type AdminNavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

const ADMIN_NAV_GROUPS: { title: string; items: AdminNavItem[] }[] = [
  {
    title: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Website & Sales",
    items: [
      { href: "/admin/cms", label: "Website Content", icon: FileEdit },
      {
        href: "/admin/products",
        label: "Products & Rate Sheet",
        icon: Package,
      },
      { href: "/admin/enquiries", label: "Customer Enquiries", icon: Inbox },
    ],
  },
  {
    title: "Consultancy",
    items: [
      {
        href: "/admin/consultancy",
        label: "Consultancy & Vendors",
        icon: BookOpenCheck,
      },
      {
        href: "/admin/students",
        label: "Members & Access",
        icon: GraduationCap,
      },
      {
        href: "/admin/payments",
        label: "Payments & Refunds",
        icon: CreditCard,
      },
      {
        href: "/admin/coupons",
        label: "Coupons & Reminders",
        icon: TicketPercent,
      },
    ],
  },
  {
    title: "Settings",
    items: [{ href: "/admin/users", label: "Users & Logins", icon: Users }],
  },
];

const ADMIN_NAV = ADMIN_NAV_GROUPS.flatMap((g) => g.items);

function isNavActive(href: string, pathname: string): boolean {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

function getInitials(value: string): string {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  return ((parts[0]?.[0] ?? "A") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const [guard, setGuard] = React.useState<
    "loading" | "ok" | "unauth" | "forbidden"
  >("loading");
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetchAdminOverview()
      .then(() => {
        if (active) setGuard("ok");
      })
      .catch((err: unknown) => {
        if (!active) return;
        const status = err instanceof ApiClientError ? err.status : 401;
        setGuard(status === 403 ? "forbidden" : "unauth");
      });
    return () => {
      active = false;
    };
  }, []);

  if (guard === "loading") {
    return (
      <div className="p-10">
        <CardSkeletonGrid count={4} />
      </div>
    );
  }
  if (guard === "unauth") return <Navigate to="/admin/login" replace />;
  if (guard === "forbidden") return <Navigate to="/" replace />;

  const userName = session?.user?.name || session?.user?.email || "Admin";
  const userEmail = session?.user?.email ?? "";
  const currentItem =
    ADMIN_NAV.find((item) => isNavActive(item.href, location.pathname)) ??
    ADMIN_NAV[0];

  async function handleSignOut() {
    await authClient.signOut();
    navigate("/admin/login");
  }

  function renderNavBody(onNavigate?: () => void) {
    return (
      <div className="flex h-full flex-col">
        <Link
          to="/admin"
          onClick={onNavigate}
          className="flex items-center gap-3 px-2 pb-6"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-champagne to-[#b08a52] text-surface shadow-lg shadow-black/20">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block text-lg font-semibold text-surface">
              Devashish Admin
            </span>
            <span className="block text-xs text-surface/50">
              Central Operations
            </span>
          </span>
        </Link>

        <nav
          className="flex-1 space-y-6 overflow-y-auto pr-1"
          aria-label="Admin navigation"
        >
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-surface/40">
                {group.title}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href, location.pathname);
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                      active
                        ? "bg-white/10 text-surface shadow-inner shadow-white/5"
                        : "text-surface/65 hover:bg-white/5 hover:text-surface",
                    )}
                  >
                    {active ? (
                      <span
                        className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-champagne"
                        aria-hidden="true"
                      />
                    ) : null}
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        active
                          ? "text-champagne"
                          : "text-surface/50 group-hover:text-surface/80",
                      )}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-surface/65 transition-colors hover:bg-white/5 hover:text-surface"
          >
            <ExternalLink
              className="h-4 w-4 text-surface/50"
              aria-hidden="true"
            />
            View live website
          </a>
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-champagne/90 text-xs font-bold text-surface">
              {getInitials(userName)}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-medium text-surface">
                {userName}
              </span>
              {userEmail ? (
                <span className="block truncate text-xs text-surface/50">
                  {userEmail}
                </span>
              ) : null}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-surface/60 transition-colors hover:bg-white/10 hover:text-surface cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f7f5f0] text-charcoal">
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-72 border-white/10 bg-indigo-deep p-4 text-surface lg:hidden"
          aria-describedby={undefined}
        >
          <div className="flex items-center justify-between pb-2">
            <SheetTitle className="sr-only">Admin Menu</SheetTitle>
            <span />
            <SheetClose asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close admin menu"
                className="h-8 w-8 text-surface hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </SheetClose>
          </div>
          {renderNavBody(() => setMobileOpen(false))}
        </SheetContent>
      </Sheet>

      <aside className="sticky top-0 hidden h-screen w-68 shrink-0 bg-gradient-to-b from-indigo to-indigo-deep p-4 text-surface lg:block">
        {renderNavBody()}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border-subtle bg-surface/85 px-4 backdrop-blur-md sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </Button>
            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1.5 text-sm"
            >
              <Link
                to="/admin"
                className="hidden text-muted hover:text-charcoal sm:inline"
              >
                Admin
              </Link>
              <ChevronRight
                className="hidden h-3.5 w-3.5 text-muted/60 sm:inline"
                aria-hidden="true"
              />
              <span className="truncate font-semibold text-charcoal">
                {currentItem?.label ?? "Dashboard"}
              </span>
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex"
            >
              <a href="/consultancy" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Consultancy site
              </a>
            </Button>
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo text-xs font-bold text-surface"
              title={userEmail || userName}
            >
              {getInitials(userName)}
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 overflow-x-hidden p-4 sm:p-8">
          <div className="fade-up">
            <React.Suspense
              fallback={
                <div
                  className="section-container min-h-screen py-12"
                  aria-busy="true"
                />
              }
            >
              <Outlet />
            </React.Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
