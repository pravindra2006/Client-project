import * as React from "react";
import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  ArrowLeft,
  BookmarkCheck,
  BookOpen,
  CalendarClock,
  Compass,
  CreditCard,
  Download,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  ShieldCheck,
  Truck,
  Video,
  X,
} from "lucide-react";
import type { StudentMeData } from "@devashish/shared";
import {
  Badge,
  Button,
  CardSkeletonGrid,
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui";
import { fetchStudentMe } from "@/api/student";
import { authClient } from "@/lib/auth";
import {
  useConsultancyOutletContext,
  type StudentPortalContextValue,
} from "@/lib/state";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  {
    href: "/consultancy/dashboard",
    label: "Overview",
    icon: LayoutDashboard,
  },
  {
    href: "/consultancy/dashboard/roadmap",
    label: "My Business Roadmap",
    icon: Compass,
  },
  {
    href: "/consultancy/dashboard/suppliers",
    label: "Suppliers",
    icon: Truck,
  },
  {
    href: "/consultancy/dashboard/shortlist",
    label: "My Shortlist",
    icon: BookmarkCheck,
  },
  {
    href: "/consultancy/dashboard/learning",
    label: "Learning Academy",
    icon: BookOpen,
  },
  {
    href: "/consultancy/dashboard/classes",
    label: "Live Sessions",
    icon: Video,
  },
  {
    href: "/consultancy/dashboard/bookings",
    label: "Advisory Bookings",
    icon: CalendarClock,
  },
  {
    href: "/consultancy/dashboard/downloads",
    label: "Downloads",
    icon: Download,
  },
  {
    href: "/consultancy/dashboard/enquiries",
    label: "My Enquiries",
    icon: Inbox,
  },
  {
    href: "/consultancy/dashboard/payments",
    label: "Payments & Plans",
    icon: CreditCard,
  },
];

export function StudentDashboardLayout() {
  const parentCtx = useConsultancyOutletContext();
  const location = useLocation();
  const navigate = useNavigate();
  const [me, setMe] = React.useState<StudentMeData | null>(null);
  const [status, setStatus] = React.useState<"loading" | "authed" | "unauthed">(
    "loading",
  );
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const loadMe = React.useCallback(async () => {
    try {
      const data = await fetchStudentMe();
      setMe(data);
      setStatus("authed");
    } catch {
      setStatus("unauthed");
    }
  }, []);

  React.useEffect(() => {
    void loadMe();
  }, [loadMe]);

  if (status === "loading") {
    return (
      <div className="section-container min-h-screen py-12" aria-busy="true">
        <CardSkeletonGrid count={3} />
      </div>
    );
  }

  if (status === "unauthed" || !me) {
    return (
      <Navigate
        to={`/consultancy/login?next=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  }

  const currentUser = me;
  const backLabel =
    parentCtx?.consultancyConfig?.backToStoreLabel?.trim() || "Main Site";

  async function handleLogout() {
    await authClient.signOut();
    navigate("/consultancy/login");
  }

  function renderSidebarBody(onNavigate?: () => void) {
    return (
      <div className="flex flex-col h-full space-y-6">
        <div className="space-y-2 border-b border-border-subtle pb-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              B2B Partner Portal
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
              <span
                className="h-1.5 w-1.5 rounded-full bg-success"
                aria-hidden="true"
              />
              Logged in
            </span>
          </div>
          <p className="text-lg font-semibold truncate">
            {currentUser.user.name || currentUser.user.email}
          </p>
          <p className="text-xs text-muted truncate">
            {currentUser.user.email}
          </p>
          {currentUser.unlocked ? (
            <Badge variant="indigo">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {currentUser.activeEnrollments[0]?.package.name ??
                "Active Membership"}
            </Badge>
          ) : (
            <Badge variant="locked">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Payment Locked
            </Badge>
          )}
        </div>

        <nav
          className="flex-1 space-y-1"
          aria-label="Partner portal navigation"
        >
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/consultancy/dashboard"
                ? location.pathname === item.href
                : location.pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-indigo text-surface"
                    : "text-charcoal hover:bg-champagne-soft",
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </span>
                {!currentUser.unlocked &&
                item.href !== "/consultancy/dashboard/payments" ? (
                  <Lock className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-border-subtle pt-4">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="w-full border-champagne/50 bg-champagne-soft/60 text-charcoal hover:bg-champagne hover:text-surface hover:border-champagne"
          >
            <Link to="/" onClick={onNavigate}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {backLabel}
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={handleLogout}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </Button>
        </div>
      </div>
    );
  }

  const outletContext: StudentPortalContextValue = {
    me: currentUser,
    reloadMe: loadMe,
    consultancyConfig: parentCtx?.consultancyConfig ?? {},
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col lg:flex-row">
      <div className="flex items-center justify-between border-b border-border-subtle bg-surface px-4 py-3 lg:hidden">
        <span className="text-base font-semibold">B2B Partner Portal</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setMobileMenuOpen(true)}
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          Portal Menu
        </Button>
      </div>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent
          side="left"
          className="p-5 lg:hidden"
          aria-describedby={undefined}
        >
          <div className="flex items-center justify-between pb-3">
            <SheetTitle className="text-lg">Navigation</SheetTitle>
            <SheetClose asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close portal menu"
                className="h-8 w-8"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </SheetClose>
          </div>
          {renderSidebarBody(() => setMobileMenuOpen(false))}
        </SheetContent>
      </Sheet>

      <aside className="hidden lg:block lg:w-64 shrink-0 border-r border-border-subtle bg-surface p-5">
        {renderSidebarBody()}
      </aside>

      <div className="flex-1 p-6 sm:p-8 min-w-0">
        <React.Suspense
          fallback={
            <div
              className="section-container min-h-screen py-12"
              aria-busy="true"
            />
          }
        >
          <Outlet context={outletContext} />
        </React.Suspense>
      </div>
    </div>
  );
}
